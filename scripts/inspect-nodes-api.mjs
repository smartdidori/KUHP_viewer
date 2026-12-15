import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
const f = extractFlight(fs.readFileSync("data/sumber/pasalid-full.html", "utf8"));
for (const m of f.matchAll(/"totalPasals":(\d+)/g)) console.log(m[0], m.index);
for (const m of f.matchAll(/"workId":(\d+)/g)) console.log("workId", m[1], m.index);
const i = f.indexOf('"totalPasals":81');
console.log(f.slice(i - 1500, i + 200));
