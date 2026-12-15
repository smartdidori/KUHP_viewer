const v = encodeURIComponent("62dee6211609a0d7:2026-12-04T06:44:33.696278+00:00");
for (const parentIds of ["24412980", "24412980,24412981,24412982", "24443774,24443775"]) {
  const url = `https://pasal.id/api/laws/776/nodes?limit=50&offset=0&parent_ids=${parentIds}&v=${v}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json", Referer: "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023" } });
  const j = await res.json();
  const types = {};
  for (const n of j.supplementary || []) types[n.node_type] = (types[n.node_type] || 0) + 1;
  console.log(parentIds, res.status, "nodes", j.nodes?.length, "types", types);
  if (j.nodes?.[0]) console.log("node keys", Object.keys(j.nodes[0]));
}
