import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
const h = fs.readFileSync("data/sumber/pasalid-penjelasan.html", "utf8");
console.log("title", h.match(/<title>([^<]*)<\/title>/)?.[1]);
const f = extractFlight(h);
console.log("flight", f.length);
for (const p of ["penjelasan", "Penjelasan", "I. UMUM", "II. PASAL DEMI PASAL", "root-penjelasan"]) console.log(p, f.indexOf(p), f.split(p).length - 1);
