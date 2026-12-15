/**
 * Integrity checks for data/kuhp.db (plan §12). Exit code 1 on any error.
 * Usage: npx tsx scripts/validate.ts
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const ROOT = process.cwd();
const DB_PATH = path.join(ROOT, "data", "kuhp.db");
const REPORT_PATH = path.join(ROOT, "data", "validation-report.json");
const EXPECTED = 624;

const errors: string[] = [];
const warnings: string[] = [];

if (!fs.existsSync(DB_PATH)) {
  console.error(`${DB_PATH} tidak ada. Jalankan "npm run seed".`);
  process.exit(1);
}
const conn = new DatabaseSync(DB_PATH, { readOnly: true });
const one = <T>(sql: string, ...p: (string | number)[]) => conn.prepare(sql).get(...p) as T;
const all = <T>(sql: string, ...p: (string | number)[]) => conn.prepare(sql).all(...p) as T[];

// 1. Numbering: 1..N without gaps or duplicates.
const { n, mx, uniq } = one<{ n: number; mx: number; uniq: number }>(
  `SELECT COUNT(*) n, MAX(nomor) mx, COUNT(DISTINCT nomor) uniq FROM articles`,
);
if (n !== EXPECTED) errors.push(`Jumlah pasal ${n}, diharapkan ${EXPECTED}`);
if (mx !== n) errors.push(`max(nomor)=${mx} tidak sama dengan jumlah baris ${n}`);
if (uniq !== n) errors.push(`Ada nomor pasal ganda (${n - uniq})`);
const present = new Set(all<{ nomor: number }>(`SELECT nomor FROM articles`).map((r) => r.nomor));
const missing = Array.from({ length: EXPECTED }, (_, i) => i + 1).filter((x) => !present.has(x));
if (missing.length) errors.push(`Pasal hilang: ${missing.join(", ")}`);

// 2. Every article has text, at least one segment and a hierarchy position.
for (const r of all<{ nomor: number; teks: string; segmen: string; book_id: number | null; chapter_id: number | null; jumlah_ayat: number }>(
  `SELECT nomor, teks, segmen, book_id, chapter_id, jumlah_ayat FROM articles ORDER BY nomor`,
)) {
  if (!r.teks.trim()) errors.push(`Pasal ${r.nomor}: teks kosong`);
  let seg: unknown[] = [];
  try { seg = JSON.parse(r.segmen); } catch { errors.push(`Pasal ${r.nomor}: segmen bukan JSON`); }
  if (!seg.length) errors.push(`Pasal ${r.nomor}: tidak ada segmen`);
  if (r.jumlah_ayat < 1) errors.push(`Pasal ${r.nomor}: jumlah_ayat < 1`);
  if (!r.book_id || !r.chapter_id) errors.push(`Pasal ${r.nomor}: tidak punya Buku/BAB`);
  if (/�|\?\?/.test(r.teks)) warnings.push(`Pasal ${r.nomor}: karakter rusak di teks`);
}

// 3. Penjelasan coverage.
const noPen = all<{ nomor: number }>(`SELECT nomor FROM articles WHERE penjelasan IS NULL OR trim(penjelasan) = '' ORDER BY nomor`);
if (noPen.length) warnings.push(`${noPen.length} pasal tanpa penjelasan: ${noPen.map((r) => r.nomor).slice(0, 30).join(", ")}`);

// 4. Chapters are contiguous article ranges (sanity check of the hierarchy).
const chapterRanges = all<{ judul: string; lo: number; hi: number; cnt: number }>(
  `SELECT c.judul, MIN(a.nomor) lo, MAX(a.nomor) hi, COUNT(*) cnt FROM chapters c JOIN articles a ON a.chapter_id = c.id GROUP BY c.id`,
);
for (const c of chapterRanges) {
  if (c.hi - c.lo + 1 !== c.cnt) warnings.push(`${c.judul}: pasal ${c.lo}-${c.hi} tidak berurutan (${c.cnt} pasal)`);
}

// 5. References point at existing articles.
const orphan = all<{ from_nomor: number; to_nomor: number; konteks: string }>(
  `SELECT a.nomor from_nomor, r.to_nomor, r.konteks FROM article_refs r JOIN articles a ON a.id = r.from_article_id
   WHERE r.to_nomor NOT IN (SELECT nomor FROM articles)`,
);
for (const o of orphan) warnings.push(`Rujukan yatim: Pasal ${o.from_nomor} → ${o.konteks}`);
const refCount = one<{ n: number }>(`SELECT COUNT(*) n FROM article_refs`).n;

// 6. FTS index in sync.
const ftsCount = one<{ n: number }>(`SELECT COUNT(*) n FROM articles_fts`).n;
if (ftsCount !== n) errors.push(`Indeks FTS memuat ${ftsCount} baris, artikel ${n}`);
const smoke = one<{ n: number }>(`SELECT COUNT(*) n FROM articles_fts WHERE articles_fts MATCH 'pidana'`).n;
if (smoke < 50) errors.push(`Uji asap FTS 'pidana' hanya ${smoke} hasil`);

// 7. Total text size within ±5% of the previous run.
const totalChars = one<{ n: number }>(`SELECT SUM(length(teks)) + SUM(length(coalesce(penjelasan,''))) n FROM articles`).n;
let previousChars: number | null = null;
if (fs.existsSync(REPORT_PATH)) {
  try { previousChars = JSON.parse(fs.readFileSync(REPORT_PATH, "utf8")).totalChars ?? null; } catch { /* ignore */ }
}
if (previousChars && Math.abs(totalChars - previousChars) / previousChars > 0.05) {
  errors.push(`Total karakter berubah >5% (${previousChars} → ${totalChars})`);
}

const report = {
  checkedAt: new Date().toISOString(),
  articles: n, totalChars, refs: refCount, orphanRefs: orphan.length,
  withPenjelasan: n - noPen.length, errors, warnings,
};
if (!errors.length) fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), "utf8");

console.log(`Pasal: ${n} · rujukan: ${refCount} (${orphan.length} yatim) · penjelasan: ${n - noPen.length} · karakter: ${totalChars}`);
for (const w of warnings.slice(0, 20)) console.log(`  PERINGATAN ${w}`);
if (warnings.length > 20) console.log(`  … ${warnings.length - 20} peringatan lain`);
for (const e of errors) console.error(`  GALAT ${e}`);
console.log(errors.length ? `Validasi GAGAL (${errors.length} galat)` : "Validasi lulus");
process.exit(errors.length ? 1 : 0);
