import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
const f = extractFlight(fs.readFileSync("data/sumber/pasal-5.html", "utf8"));
for (const m of f.matchAll(/(?:^|\n)(6a|6b|61|62):/g)) console.log(m[1], m.index, JSON.stringify(f.slice(m.index, m.index + 120)));
const i = f.indexOf("6b:");
console.log("6b idx", i, JSON.stringify(f.slice(i, i + 200)));
