import fs from "node:fs";
const files = fs.readdirSync("data/sumber/js").filter((f) => f.endsWith(".js"));
for (const file of files) {
  const s = fs.readFileSync(`data/sumber/js/${file}`, "utf8");
  for (const needle of ["penjelasan_pasal", "mode:\"penjelasan\"", "penjelasanPasal", "penjelasanByNumber", "penjelasanByPasal"]) {
    let at = -1;
    while ((at = s.indexOf(needle, at + 1)) !== -1) {
      console.log("\n", file, needle, at);
      console.log(s.slice(Math.max(0, at - 900), at + 1300));
    }
  }
}
