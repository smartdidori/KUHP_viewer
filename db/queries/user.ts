import { db } from "../client";
import type { Article, Book, Chapter, Section } from "../schema";

export type BookmarkRow = {
  id: number;
  nomor: number;
  nomor_label: string;
  teks: string;
  catatan: string | null;
  created_at: string;
};

export function getBookmarks(): BookmarkRow[] {
  return db()
    .prepare(
      `SELECT bm.id, a.nomor, a.nomor_label, a.teks, bm.catatan, bm.created_at
       FROM bookmarks bm JOIN articles a ON a.id = bm.article_id
       ORDER BY bm.created_at DESC, a.nomor`,
    )
    .all() as BookmarkRow[];
}

export function getBookmark(nomor: number): { id: number; catatan: string | null } | null {
  return (db()
    .prepare(
      `SELECT bm.id, bm.catatan FROM bookmarks bm
       JOIN articles a ON a.id = bm.article_id WHERE a.nomor = ?`,
    )
    .get(nomor) as { id: number; catatan: string | null } | undefined) ?? null;
}

export function addBookmark(nomor: number): void {
  const conn = db();
  const article = conn.prepare(`SELECT id FROM articles WHERE nomor = ?`).get(nomor) as { id: number } | undefined;
  if (!article) return;
  conn
    .prepare(`INSERT INTO bookmarks (article_id) VALUES (?) ON CONFLICT(article_id) DO NOTHING`)
    .run(article.id);
}

export function removeBookmark(nomor: number): void {
  const conn = db();
  const article = conn.prepare(`SELECT id FROM articles WHERE nomor = ?`).get(nomor) as { id: number } | undefined;
  if (!article) return;
  conn.prepare(`DELETE FROM bookmarks WHERE article_id = ?`).run(article.id);
}

export function setNote(nomor: number, catatan: string): void {
  const conn = db();
  const article = conn.prepare(`SELECT id FROM articles WHERE nomor = ?`).get(nomor) as { id: number } | undefined;
  if (!article) return;
  const note = catatan.trim() || null;
  conn
    .prepare(`INSERT INTO bookmarks (article_id, catatan) VALUES (?, ?)
              ON CONFLICT(article_id) DO UPDATE SET catatan = excluded.catatan`)
    .run(article.id, note);
}

export function recordSearch(kueri: string, jumlahHasil: number): void {
  const q = kueri.trim();
  if (!q) return;
  db()
    .prepare(`INSERT INTO search_history (kueri, jumlah_hasil) VALUES (?, ?)`)
    .run(q, jumlahHasil);
}

export function getRecentHistory(limit = 8): { kueri: string; jumlah_hasil: number; created_at: string }[] {
  return db()
    .prepare(
      `SELECT kueri, jumlah_hasil, created_at FROM (
         SELECT kueri, jumlah_hasil, created_at, MAX(id) AS mid
         FROM search_history GROUP BY kueri
       ) ORDER BY mid DESC LIMIT ?`,
    )
    .all(limit) as { kueri: string; jumlah_hasil: number; created_at: string }[];
}

export type TocArticle = Pick<Article, "id" | "nomor" | "nomor_label" | "judul">;
export type TocSection = Pick<Section, "id" | "urutan" | "judul"> & { articles: TocArticle[] };
export type TocChapter = Pick<Chapter, "id" | "urutan" | "judul"> & {
  articles: TocArticle[]; sections: TocSection[];
};
export type TocBook = Pick<Book, "id" | "urutan" | "judul"> & {
  articles: TocArticle[]; chapters: TocChapter[];
};

export function getToc(): TocBook[] {
  const conn = db();
  const books = conn.prepare(`SELECT * FROM books ORDER BY urutan`).all() as Book[];
  const chapters = conn.prepare(`SELECT * FROM chapters ORDER BY urutan`).all() as Chapter[];
  const sections = conn.prepare(`SELECT * FROM sections ORDER BY urutan`).all() as Section[];
  const articles = conn
    .prepare(`SELECT id, nomor, nomor_label, judul, book_id, chapter_id, section_id FROM articles ORDER BY nomor`)
    .all() as Array<TocArticle & { book_id: number | null; chapter_id: number | null; section_id: number | null }>;

  return books.map((b) => {
    const bchapters = chapters.filter((c) => c.book_id === b.id);
    return {
      ...b,
      articles: articles.filter((a) => a.book_id === b.id && !a.chapter_id),
      chapters: bchapters.map((c) => {
        const csections = sections.filter((s) => s.chapter_id === c.id);
        return {
          ...c,
          articles: articles.filter((a) => a.chapter_id === c.id && !a.section_id),
          sections: csections.map((s) => ({
            ...s,
            articles: articles.filter((a) => a.section_id === s.id),
          })),
        };
      }),
    };
  });
}
