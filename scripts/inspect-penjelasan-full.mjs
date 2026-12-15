import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
const f = extractFlight(fs.readFileSync("data/sumber/pasalid-full.html", "utf8"));
for (const p of ['"node_type":"penjelasan_pasal"', "Penjelasan Pasal", "Cukup jelas", '"penjelasanByNumber"', 'root-penjelasan']) {
  console.log(p, f.indexOf(p), f.split(p).length - 1);
}
