/**
 * Build data/kuhp.db from data/kuhp.json.
 * Usage: npx tsx scripts/seed.ts
 *
 * Idempotent: the database is rebuilt into a temporary file and swapped in.
 * Bookmarks, notes and search history from an existing kuhp.db are carried
 * over (bookmarks are matched by article number).
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DDL, FTS_DDL, FTS_TRIGGERS } from "../db/schema";
import { findRefs } from "../lib/refs";

type Segment = { jenis: string; nomor?: string; teks: string };
type Article = {
  nomor: number; nomorLabel: string; judul: string | null; teks: string;
  segmen: Segment[]; penjelasan: string | null; jumlahAyat: number;
};
type Section = { urutan: number; judul: string; articles: Article[] };
type Chapter = { urutan: number; judul: string; sections: Section[]; articles: Article[] };
type Book = { urutan: number; judul: string; chapters: Chapter[]; articles: Article[] };
type KuhpJson = {
  meta: {
    kode: string; judul: string; nomor: string; tahun: number;
    tanggalDiundangkan: string; tanggalBerlaku: string; status: string;
    sumberUrl: string; checksum: string;
  };
  books: Book[];
};

const ROOT = process.cwd();
const JSON_PATH = path.join(ROOT, "data", "kuhp.json");
const DB_PATH = path.join(ROOT, "data", "kuhp.db");
const TMP_PATH = path.join(ROOT, "data", "kuhp.db.tmp");

type SavedBookmark = { nomor: number; catatan: string | null; created_at: string };
type SavedHistory = { kueri: string; jumlah_hasil: number; created_at: string };

function readUserData(): { bookmarks: SavedBookmark[]; history: SavedHistory[] } {
  if (!fs.existsSync(DB_PATH)) return { bookmarks: [], history: [] };
  const old = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    const bookmarks = old.prepare(
      `SELECT a.nomor, bm.catatan, bm.created_at FROM bookmarks bm JOIN articles a ON a.id = bm.article_id`,
    ).all() as SavedBookmark[];
    const history = old.prepare(
      `SELECT kueri, jumlah_hasil, created_at FROM search_history ORDER BY id`,
    ).all() as SavedHistory[];
    return { bookmarks, history };
  } catch {
    return { bookmarks: [], history: [] };
  } finally {
    old.close();
  }
}

function removeDbFiles(base: string) {
  for (const suffix of ["", "-wal", "-shm"]) {
    const f = base + suffix;
    if (fs.existsSync(f)) fs.rmSync(f);
  }
}

function main() {
  if (!fs.existsSync(JSON_PATH)) throw new Error(`${JSON_PATH} tidak ada. Jalankan "npm run ingest" dulu.`);
  const data = JSON.parse(fs.readFileSync(JSON_PATH, "utf8")) as KuhpJson;
  const userData = readUserData();

  removeDbFiles(TMP_PATH);
  const conn = new DatabaseSync(TMP_PATH);
  conn.exec(DDL.replace("PRAGMA journal_mode = WAL;", ""));
  conn.exec(FTS_DDL);
  conn.exec(FTS_TRIGGERS);

  const m = data.meta;
  conn.exec("BEGIN");
  const regId = Number(
    conn.prepare(
      `INSERT INTO regulations (kode, judul, nomor, tahun, tanggal_diundangkan, tanggal_berlaku, status, sumber_url, checksum)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(m.kode, m.judul, m.nomor, m.tahun, m.tanggalDiundangkan, m.tanggalBerlaku, m.status, m.sumberUrl, m.checksum)
      .lastInsertRowid,
  );

  const insBook = conn.prepare(`INSERT INTO books (regulation_id, urutan, judul) VALUES (?, ?, ?)`);
  const insChapter = conn.prepare(`INSERT INTO chapters (book_id, urutan, judul) VALUES (?, ?, ?)`);
  const insSection = conn.prepare(`INSERT INTO sections (chapter_id, urutan, judul) VALUES (?, ?, ?)`);
  const insArticle = conn.prepare(
    `INSERT INTO articles (regulation_id, book_id, chapter_id, section_id, nomor, nomor_label, judul, teks, segmen, penjelasan, jumlah_ayat, rezim, konteks)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'baru', ?)`,
  );
  const insRef = conn.prepare(
    `INSERT INTO article_refs (from_article_id, to_nomor, to_ayat, konteks) VALUES (?, ?, ?, ?)`,
  );

  let nArticles = 0, nRefs = 0, sectionOrder = 0;
  function addArticle(a: Article, bookId: number, chapterId: number | null, sectionId: number | null, konteks: string) {
    const id = Number(
      insArticle.run(
        regId, bookId, chapterId, sectionId, a.nomor, String(a.nomor), a.judul,
        a.teks, JSON.stringify(a.segmen), a.penjelasan, a.jumlahAyat, konteks,
      ).lastInsertRowid,
    );
    nArticles++;
    // Only references in the article body become graph edges; penjelasan is linkified on render.
    const seen = new Set<string>();
    for (const r of findRefs(a.teks)) {
      if (r.external || r.nomor === a.nomor) continue;
      const ayat = r.ayat ? parseInt(r.ayat, 10) : null;
      const key = `${r.nomor}:${ayat}`;
      if (seen.has(key)) continue;
      seen.add(key);
      insRef.run(id, r.nomor, ayat, r.text);
      nRefs++;
    }
  }

  for (const b of data.books) {
    const bookId = Number(insBook.run(regId, b.urutan, b.judul).lastInsertRowid);
    for (const a of b.articles ?? []) addArticle(a, bookId, null, null, b.judul);
    for (const c of b.chapters) {
      const chapterId = Number(insChapter.run(bookId, c.urutan, c.judul).lastInsertRowid);
      for (const a of c.articles ?? []) addArticle(a, bookId, chapterId, null, c.judul);
      for (const s of c.sections) {
        let sectionId: number | null = null;
        if (s.judul.trim()) sectionId = Number(insSection.run(chapterId, ++sectionOrder, s.judul).lastInsertRowid);
        for (const a of s.articles) addArticle(a, bookId, chapterId, sectionId, [c.judul, s.judul].filter(Boolean).join(" · "));
      }
    }
  }

  const byNomor = conn.prepare(`SELECT id FROM articles WHERE nomor = ?`);
  const insBookmark = conn.prepare(`INSERT OR IGNORE INTO bookmarks (article_id, catatan, created_at) VALUES (?, ?, ?)`);
  let restored = 0;
  for (const bm of userData.bookmarks) {
    const row = byNomor.get(bm.nomor) as { id: number } | undefined;
    if (row) { insBookmark.run(row.id, bm.catatan, bm.created_at); restored++; }
  }
  const insHistory = conn.prepare(`INSERT INTO search_history (kueri, jumlah_hasil, created_at) VALUES (?, ?, ?)`);
  for (const h of userData.history) insHistory.run(h.kueri, h.jumlah_hasil, h.created_at);
  conn.exec("COMMIT");

  conn.exec(`INSERT INTO articles_fts(articles_fts) VALUES ('optimize')`);
  conn.exec("VACUUM");
  conn.close();

  try {
    removeDbFiles(DB_PATH);
  } catch (e) {
    throw new Error(`Tidak bisa mengganti ${DB_PATH} (apakah server dev masih berjalan?). ${String(e)}`);
  }
  fs.renameSync(TMP_PATH, DB_PATH);
  console.log(`Seed selesai: ${nArticles} pasal, ${nRefs} rujukan, ${restored}/${userData.bookmarks.length} bookmark dipulihkan, ${userData.history.length} riwayat.`);
}

main();
