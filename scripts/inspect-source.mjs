import fs from "node:fs";
const h = fs.readFileSync("data/sumber/pasalid-full.html", "utf8");
const pats = [
  'id="pasal-1"',
  'id="pasal-624"',
  'id="pasal-362"',
  "Muat 8 pasal lagi",
  "Penjelasan Umum",
  "BUKU KESATU",
  "BAB XXXVII",
];
for (const p of pats) console.log(JSON.stringify(p), "->", h.indexOf(p));
const ids = h.match(/id="pasal-\d+"/g) || [];
console.log("total pasal ids", ids.length, "first", ids.slice(0, 3), "last", ids.slice(-3));
const nums = ids.map((s) => parseInt(s.match(/\d+/)[0], 10));
const missing = [];
for (let i = 1; i <= 624; i++) if (!nums.includes(i)) missing.push(i);
console.log("missing", missing.length, missing.slice(0, 30).join(","));
// show a slice around pasal 1
const i = h.indexOf('id="pasal-1"');
console.log("--- slice around pasal-1 ---");
console.log(h.slice(i - 200, i + 1800));
