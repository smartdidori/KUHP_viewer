import fs from "node:fs";
const h = fs.readFileSync("data/sumber/pasal-362.html", "utf8");
const a = h.indexOf("<article");
const b = h.indexOf("</article>", a);
console.log("article range", a, b, "len", b - a);
console.log(h.slice(a, Math.min(b, a + 7000)));
console.log("\n=== search penjelasan text in whole html ===");
for (const p of ["Cukup jelas", "Penjelasan Pasal 362", "penjelasan", "_R_goulubsnpfiuknl9fivb_"]) {
  let i = -1, n = 0;
  while ((i = h.indexOf(p, i + 1)) !== -1 && n < 5) { console.log(p, i, JSON.stringify(h.slice(i - 120, i + 250))); n++; }
}
