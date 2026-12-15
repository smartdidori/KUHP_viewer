import fs from "node:fs";
import { parseHierarchy, parseArticleBody, parsePenjelasan, segmentArticle } from "./lib/pasalid.mjs";
const h = parseHierarchy(fs.readFileSync("data/sumber/pasalid-full.html", "utf8"));
console.log("babs", h.babs.length, "pasals", h.pasals.length, "nodes", h.nodes.size);
console.log("first pasal", h.pasals[0], "last", h.pasals.at(-1));
for (const n of [1, 5, 156, 362, 624]) {
  const html = fs.readFileSync(`data/sumber/pasal-${n}.html`, "utf8");
  const teks = parseArticleBody(html, n);
  const pen = parsePenjelasan(html, n);
  const seg = segmentArticle(teks);
  const toc = h.pasals.find((p) => p.number === String(n));
  console.log(`pasal ${n}: teks=${teks.length} penjelasan=${pen?.length ?? 0} ayat=${seg.jumlahAyat} parent=${toc?.parent_id}`);
  console.log("  body:", JSON.stringify(teks.slice(0, 120)));
  console.log("  pen :", JSON.stringify(pen?.slice(0, 120)));
}
