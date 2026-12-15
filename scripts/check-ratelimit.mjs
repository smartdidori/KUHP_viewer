const res = await fetch("https://pasal.id/peraturan/uu/uu-no-1-tahun-2023/pasal-49", {
  headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "id-ID,id;q=0.9" },
});
console.log("status", res.status);
for (const [k, v] of res.headers) if (/rate|retry/i.test(k)) console.log(k, v);
console.log("len", (await res.text()).length);
