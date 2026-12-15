import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
import { parseHierarchy } from "./lib/pasalid.mjs";

const full = fs.readFileSync("data/sumber/pasalid-full.html", "utf8");
const { pasals, nodes, flight } = parseHierarchy(full);
const uniqueParents = [...new Set(pasals.map((p) => p.parent_id))];
console.log("pasals", pasals.length, "unique parents", uniqueParents.length);
console.log("first 10 pasal", pasals.slice(0, 10));
console.log("sample ids", pasals.filter((p) => ["1", "5", "156", "362", "624"].includes(p.number)));

const v = "62dee6211609a0d7:2026-12-04T06:44:33.696278+00:00";
const url = `https://pasal.id/api/laws/776/nodes?limit=100&offset=0&parent_ids=${uniqueParents.join(",")}&v=${encodeURIComponent(v)}`;
const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json", Referer: "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023" } });
console.log("status", res.status, "url length", url.length);
const j = await res.json();
console.log("total", j.total, "nodes", j.nodes?.length, "supplementary", j.supplementary?.length);
const types = {};
for (const n of j.supplementary || []) types[n.node_type] = (types[n.node_type] || 0) + 1;
console.log("types", types);
for (const num of ["1", "5", "156", "362", "624"]) {
  const n = j.nodes?.find((x) => x.number === num);
  console.log("pasal", num, n ? JSON.stringify(n).slice(0, 1600) : "NOT FOUND");
}

for (const num of [1, 5, 156]) {
  const h = fs.readFileSync(`data/sumber/pasal-${num}.html`, "utf8");
  const f = extractFlight(h);
  console.log("\nARTICLE", num, "flight", f.length);
  for (const needle of ['"node_type":"penjelasan_pasal"', '"penjelasan":', '"content_text"', "Cukup jelas"]) {
    console.log(needle, f.indexOf(needle), f.split(needle).length - 1);
  }
  const at = f.indexOf('"node_type":"penjelasan_pasal"');
  if (at >= 0) console.log("pen node", f.slice(at - 300, at + 900));
}
