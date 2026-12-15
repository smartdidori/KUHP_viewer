// Search latency benchmark (plan §6: p95 < 200 ms). Usage: npx tsx scripts/bench.ts
import { searchArticles } from "../db/queries/search";
const queries = ["pencurian", "pencemaran", "penipuan", '"tanpa hak"', "pidana denda", "korupsi", "anak", "kekerasan seksual", "makar", "pembunuhan berencana", "362", "300-310", "harta kekayaan", "penghinaan presiden", "narkotika", "pencuri", "tindak pidana", "setiap orang"];
const times: number[] = [];
for (let r = 0; r < 10; r++) for (const q of queries) {
  const t = performance.now();
  searchArticles(q, { limit: 20 });
  searchArticles(q, { limit: 20, bodyOnly: true });
  times.push((performance.now() - t) / 2);
}
times.sort((a, b) => a - b);
const p = (x: number) => times[Math.floor(times.length * x)].toFixed(2);
console.log(`n=${times.length} p50=${p(0.5)}ms p95=${p(0.95)}ms max=${times.at(-1)!.toFixed(2)}ms`);
for (const q of ["pencurian", '"tanpa hak"', "pencemaran", "penghinaan presiden"]) {
  const r = searchArticles(q, { limit: 5 });
  console.log(`\n${q}: ${r.total} hasil`, r.hits.map((h) => `${h.nomor}${h.in_body ? "" : "(pen)"}`).join(", "));
}
const ph = searchArticles('"tanpa hak"', { limit: 100 });
const bad = ph.hits.filter((h) => !/tanpa\s+hak/i.test(h.teks + " " + (h.penjelasan ?? "")));
console.log(`\nfrasa "tanpa hak": ${ph.total} hasil, ${bad.length} tidak memuat frasa utuh`);
