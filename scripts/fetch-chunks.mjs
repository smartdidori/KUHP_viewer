import fs from "node:fs";
import path from "node:path";
const html = fs.readFileSync("data/sumber/pasalid-full.html", "utf8");
const urls = [...new Set([...html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)].map((m) => m[1]))];
fs.mkdirSync("data/sumber/js", { recursive: true });
console.log("chunks", urls.length);
for (const u of urls) {
  const file = path.join("data/sumber/js", path.basename(u));
  if (!fs.existsSync(file)) {
    const res = await fetch(`https://pasal.id${u}`, { headers: { "User-Agent": "Mozilla/5.0" } });
    fs.writeFileSync(file, await res.text());
  }
}
console.log("done");
