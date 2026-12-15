import fs from "node:fs";
for (const n of [1, 5, 156, 362]) {
  const h = fs.readFileSync(`data/sumber/pasal-${n}.html`, "utf8");
  const a = h.indexOf(`<article id="pasal-${n}"`);
  const b = h.indexOf("</article>", a);
  let s = h.slice(a, b).replace(/<button[\s\S]*?<\/button>/g, "");
  console.log("=== pasal", n, "===");
  const re = /<div[^>]*class="[^"]*whitespace-pre-wrap[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let m, k = 0;
  while ((m = re.exec(s))) console.log("block", ++k, JSON.stringify(m[1].slice(0, 600)));
  console.log("full stripped:", s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 300));
}
