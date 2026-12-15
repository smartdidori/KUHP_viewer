// Sample check (plan §12 step 7): how much of each sampled article's text is found in the
// official BPK PDF. The PDF's OCR layer is noisy, so this measures word-trigram coverage
// rather than exact equality; low scores are listed for manual review.
// Usage: node scripts/compare-pdf.mjs [seed]
import fs from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
const require = createRequire(import.meta.url);
const pdf = require("pdf-parse/lib/pdf-parse.js");

const seed = Number(process.argv[2] ?? 2023);
let x = seed;
const rand = () => ((x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
const { text } = await pdf(fs.readFileSync("data/sumber/UU-1-2023-KUHP.pdf"));
const pdfNorm = norm(text);
const trigrams = new Set();
const w = pdfNorm.split(" ");
for (let i = 0; i + 2 < w.length; i++) trigrams.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);

const db = new DatabaseSync("data/kuhp.db", { readOnly: true });
const rows = db.prepare("SELECT nomor, teks FROM articles").all();
const longest = [...rows].sort((a, b) => b.teks.length - a.teks.length).slice(0, 5).map((r) => r.nomor);
const sample = new Set(longest);
while (sample.size < 25) sample.add(1 + Math.floor(rand() * rows.length));

const results = [];
for (const nomor of [...sample].sort((a, b) => a - b)) {
  const ws = norm(rows.find((r) => r.nomor === nomor).teks).split(" ");
  let hit = 0, tot = 0;
  for (let i = 0; i + 2 < ws.length; i++, tot++) if (trigrams.has(`${ws[i]} ${ws[i + 1]} ${ws[i + 2]}`)) hit++;
  results.push({ nomor, kata: ws.length, cakupan: tot ? hit / tot : 1, panjang: longest.includes(nomor) });
}
for (const r of results) console.log(`Pasal ${String(r.nomor).padStart(3)}${r.panjang ? " (panjang)" : "          "} ${String(r.kata).padStart(4)} kata  cakupan ${(r.cakupan * 100).toFixed(1)}%`);
const avg = results.reduce((s, r) => s + r.cakupan, 0) / results.length;
console.log(`\nRata-rata cakupan: ${(avg * 100).toFixed(1)}%  ·  < 85%: ${results.filter((r) => r.cakupan < 0.85).map((r) => r.nomor).join(", ") || "tidak ada"}`);
