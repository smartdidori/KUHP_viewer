import fs from "node:fs";
import { extractFlight } from "./lib/rsc.mjs";
const f = extractFlight(fs.readFileSync("data/sumber/pasalid-full.html", "utf8"));
for (const k of ['"babs":', '"pasals":', '"babNodes":', '"bagianNodes":', '"paragrafNodes":', '"appendices":']) {
  console.log(k, f.indexOf(k));
}
