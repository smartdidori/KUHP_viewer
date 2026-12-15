const urls = [
  "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023/penjelasan",
  "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023/penjelasan-pasal",
  "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023/pasal-1/penjelasan",
  "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023?view=penjelasan",
];
for (const u of urls) {
  const res = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "manual" });
  const text = await res.text();
  console.log(res.status, u, text.length, res.headers.get("location") || "");
}
