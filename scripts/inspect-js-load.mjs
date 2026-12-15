import fs from "node:fs";
for (const file of fs.readdirSync("data/sumber/js").filter((f) => f.endsWith(".js"))) {
  const s = fs.readFileSync(`data/sumber/js/${file}`, "utf8");
  for (const needle of ["loadFullText", "fullText", "URLSearchParams"]) {
    let at = -1;
    let count = 0;
    while ((at = s.indexOf(needle, at + 1)) !== -1 && count < 8) {
      count++;
      const seg = s.slice(Math.max(0, at - 1200), at + 1800);
      if (/fetch\(|URLSearchParams|\/api\//.test(seg)) {
        console.log("\n", file, needle, at);
        console.log(seg);
      }
    }
  }
}
