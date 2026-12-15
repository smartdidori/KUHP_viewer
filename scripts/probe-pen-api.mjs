const v = encodeURIComponent("62dee6211609a0d7:2026-12-04T06:44:33.696278+00:00");
const headers = { "User-Agent": "Mozilla/5.0", Accept: "application/json", Referer: "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023" };
const tests = [
  { name: "parent 24412183", q: `limit=100&offset=0&parent_ids=24412183&v=${v}` },
  { name: "parent 24412184", q: `limit=100&offset=0&parent_ids=24412184&v=${v}` },
  { name: "parents 24412180-90", q: `limit=100&offset=0&parent_ids=${Array.from({length:11},(_,i)=>24412180+i).join(",")}&v=${v}` },
  { name: "ids penjelasan", q: `mode=decision&ids=24412185,24412189,24412334&v=${v}` },
  { name: "root_only", q: `limit=100&offset=0&root_only=1&v=${v}` },
  { name: "mode penjelasan", q: `limit=100&offset=0&mode=penjelasan&v=${v}` },
  { name: "parent_ids empty", q: `limit=100&offset=0&v=${v}` },
];
for (const t of tests) {
  try {
    const res = await fetch(`https://pasal.id/api/laws/776/nodes?${t.q}`, { headers });
    const text = await res.text();
    let info = text.slice(0, 140);
    try {
      const j = JSON.parse(text);
      const types = {};
      for (const n of j.supplementary || []) types[n.node_type] = (types[n.node_type] || 0) + 1;
      info = `total=${j.total} nodes=${j.nodes?.length} supp=${JSON.stringify(types)} first=${JSON.stringify(j.nodes?.[0] ?? j.supplementary?.[0] ?? null).slice(0,300)}`;
    } catch {}
    console.log(res.status, t.name, info);
  } catch (e) { console.log("ERR", t.name, String(e)); }
}
