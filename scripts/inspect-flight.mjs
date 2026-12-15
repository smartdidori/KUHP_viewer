import fs from "node:fs";
const file = process.argv[2] || "data/sumber/pasal-362.html";
const h = fs.readFileSync(file, "utf8");
let pos = 0;
const chunks = [];
while (true) {
  const start = h.indexOf("self.__next_f.push(", pos);
  if (start === -1) break;
  const open = start + "self.__next_f.push(".length;
  let i = open, inStr = false, escaped = false, depth = 0;
  for (; i < h.length; i++) {
    const c = h[i];
    if (inStr) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "[") depth++;
    else if (c === "]") depth--;
    else if (c === ")" && depth === 0) break;
  }
  try { chunks.push(JSON.parse(h.slice(open, i))[1]); } catch {}
  pos = i + 1;
}
const f = chunks.join("");
console.log("file", file, "chunks", chunks.length, "flight len", f.length);
for (const p of ['"penjelasan":{', '"content_text":', '"nomor"', '"number":"362"', 'Setiap Orang']) console.log(p, f.indexOf(p), f.split(p).length - 1);
const i = f.indexOf('"penjelasan":{');
console.log("--- penjelasan ---");
console.log(f.slice(Math.max(0, i - 1500), i + 2000));
const j = f.indexOf('"content_text":"Setiap Orang');
console.log("--- content ---");
console.log(f.slice(Math.max(0, j - 1200), j + 1500));
