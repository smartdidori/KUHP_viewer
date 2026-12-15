const url = "https://pasal.id/api/laws/776/nodes?limit=50&offset=0&parent_ids=24412794,24412846,24413027,40565436,40565438,40565439,40565440,40565443,40565444,40565477,24443909,24443910,40565479,40565481,24443921,24443922,40565483,24443939&v=62dee6211609a0d7%3A2026-12-04T06%3A44%3A33.696278%2B00%3A00";
const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json", Referer: "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023" } });
const j = await res.json();
const counts = {};
for (const n of j.supplementary) counts[n.node_type] = (counts[n.node_type] || 0) + 1;
console.log("supplementary types", counts);
for (const t of Object.keys(counts)) {
  const n = j.supplementary.find((x) => x.node_type === t);
  console.log(t, JSON.stringify(n).slice(0, 700));
}
