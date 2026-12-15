import fs from "node:fs";
for (const file of ["0qzeuodr44w71.js", "0l1skq1amkgsl.js"]) {
  const s = fs.readFileSync(`data/sumber/js/${file}`, "utf8");
  console.log("===", file, "===");
  for (const needle of ["/api/laws/", "mode:\"full\"", "include=penjelasan", "penjelasan_pasal"]) {
    let at = -1, n = 0;
    while ((at = s.indexOf(needle, at + 1)) !== -1 && n < 12) {
      n++;
      console.log("\n--", needle, at, "--");
      console.log(s.slice(Math.max(0, at - 1400), at + 2000));
    }
  }
}
