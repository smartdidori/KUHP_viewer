import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
const h = fs.readFileSync("data/sumber/pasalid-full.html", "utf8");
const f = extractFlight(h);
for (const needle of ["root-penjelasan", '"penjelasan":', '"penjelasanByNumber":', "Penjelasan Pasal", "Cukup jelas"]) {
  console.log("\n###", needle, "count", f.split(needle).length - 1);
  let from = 0;
  for (let i = 0; i < 3; i++) {
    const at = f.indexOf(needle, from);
    if (at === -1) break;
    console.log("---", at, JSON.stringify(f.slice(Math.max(0, at - 500), at + 900)));
    from = at + needle.length;
  }
}
