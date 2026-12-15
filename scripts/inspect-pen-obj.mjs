import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
for (const n of [1, 5, 156]) {
  const f = extractFlight(fs.readFileSync(`data/sumber/pasal-${n}.html`, "utf8"));
  const at = f.indexOf('"penjelasan":');
  console.log("\n=== pasal", n, "at", at, "===");
  console.log(f.slice(at, at + 2200));
}
