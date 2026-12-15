// Build a portable, ready-to-run Windows package:
//   dist/KUHP-Viewer-<version>-win-x64/   (folder)
//   dist/KUHP-Viewer-<version>-win-x64.zip
//
// Contents: bundled Node runtime, Next.js standalone server, a clean seeded
// database (no bookmarks/history), the official PDF, launcher and readme.
// Usage: npm run package
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const NAME = `KUHP-Viewer-${pkg.version}-win-x64`;
const DIST = path.join(ROOT, "dist");
const STAGE = path.join(DIST, NAME);
const APP = path.join(STAGE, "app");
const BUILD_DIR = path.join(ROOT, ".next-standalone");
const PDF = path.join(ROOT, "data", "sumber", "UU-1-2023-KUHP.pdf");
const JSON_DATA = path.join(ROOT, "data", "kuhp.json");
const isWin = process.platform === "win32";

const step = (msg) => console.log(`\n== ${msg}`);
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: "inherit", ...opts });
// Use Windows' own bsdtar (zip support); Git Bash's GNU tar would silently write a tar file.
const WIN_TAR = path.join(process.env.SystemRoot ?? "C:/Windows", "System32", "tar.exe");

if (!isWin) throw new Error("Paket ini untuk Windows; jalankan di Windows (node.exe ikut dibundel).");
if (!fs.existsSync(PDF)) throw new Error(`PDF resmi tidak ada: ${PDF}\nUnduh dari https://peraturan.bpk.go.id/Download/287456/UU%20Nomor%201%20Tahun%202023.pdf`);
if (!fs.existsSync(JSON_DATA)) throw new Error(`${JSON_DATA} tidak ada. Jalankan "npm run ingest".`);
const [maj, min] = process.versions.node.split(".").map(Number);
if (maj < 22 || (maj === 22 && min < 13)) throw new Error(`Node ${process.version} terlalu lama untuk dibundel (perlu 22.13+).`);

step("1/6 Build standalone Next.js");
fs.rmSync(BUILD_DIR, { recursive: true, force: true });
run(process.execPath, [path.join(ROOT, "node_modules", "next", "dist", "bin", "next"), "build"], { env: { ...process.env, KUHP_STANDALONE: "1", NEXT_TELEMETRY_DISABLED: "1" } });

step("2/6 Menyalin server");
fs.rmSync(STAGE, { recursive: true, force: true });
fs.rmSync(`${STAGE}.zip`, { force: true });
fs.mkdirSync(STAGE, { recursive: true });
fs.cpSync(path.join(BUILD_DIR, "standalone"), APP, { recursive: true });
// Standalone output omits static assets; they must sit next to the server's build dir.
fs.cpSync(path.join(BUILD_DIR, "static"), path.join(APP, ".next-standalone", "static"), { recursive: true });
// Drop anything the tracer copied from the dev data folder; the clean DB is added below.
fs.rmSync(path.join(APP, "data"), { recursive: true, force: true });
fs.rmSync(path.join(APP, "dist"), { recursive: true, force: true });
// Image optimisation (sharp/libvips, ~20 MB) is never used by this app.
for (const m of ["sharp", "@img"]) fs.rmSync(path.join(APP, "node_modules", m), { recursive: true, force: true });
fs.mkdirSync(path.join(APP, "public"), { recursive: true });
fs.copyFileSync(PDF, path.join(APP, "public", "UU-1-2023-KUHP.pdf"));

step("3/6 Membangun database bersih");
const tmp = fs.mkdtempSync(path.join(DIST, "seed-"));
fs.mkdirSync(path.join(tmp, "data"));
fs.copyFileSync(JSON_DATA, path.join(tmp, "data", "kuhp.json"));
const tsx = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
execFileSync(process.execPath, [tsx, path.join(ROOT, "scripts", "seed.ts")], { cwd: tmp, stdio: "inherit" });
execFileSync(process.execPath, [tsx, path.join(ROOT, "scripts", "validate.ts")], { cwd: tmp, stdio: "inherit" });
fs.mkdirSync(path.join(APP, "data"));
fs.copyFileSync(path.join(tmp, "data", "kuhp.db"), path.join(APP, "data", "kuhp.db"));
fs.rmSync(tmp, { recursive: true, force: true });

step("4/6 Menyertakan runtime Node " + process.version);
fs.mkdirSync(path.join(STAGE, "node"));
fs.copyFileSync(process.execPath, path.join(STAGE, "node", "node.exe"));
const nodeDir = path.dirname(process.execPath);
if (fs.existsSync(path.join(nodeDir, "LICENSE"))) fs.copyFileSync(path.join(nodeDir, "LICENSE"), path.join(STAGE, "node", "LICENSE"));

step("5/6 Peluncur & petunjuk");
const crlf = (s) => s.replace(/\r?\n/g, "\r\n");
fs.writeFileSync(path.join(STAGE, "KUHP-Viewer.bat"), crlf(fs.readFileSync(path.join(ROOT, "scripts", "dist", "KUHP-Viewer.bat"), "utf8")), "ascii");
const readme = fs.readFileSync(path.join(ROOT, "scripts", "dist", "BACA-SAYA.txt"), "utf8")
  .replaceAll("{{VERSION}}", pkg.version)
  .replaceAll("{{NODE}}", process.version)
  .replaceAll("{{DATE}}", new Date().toISOString().slice(0, 10));
fs.writeFileSync(path.join(STAGE, "BACA-SAYA.txt"), String.fromCharCode(0xfeff) /* BOM so Notepad shows Korean correctly */ + crlf(readme), "utf8");

step("6/6 Membuat ZIP");
// Windows 10+ ships bsdtar, which writes zip archives with -a.
if (!fs.existsSync(WIN_TAR)) throw new Error(`${WIN_TAR} tidak ada (perlu Windows 10 1803+).`);
run(WIN_TAR, ["-a", "-c", "-f", `${NAME}.zip`, NAME], { cwd: DIST });

const size = (p) => {
  let total = 0;
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else total += fs.statSync(f).size; } };
  fs.statSync(p).isDirectory() ? walk(p) : (total = fs.statSync(p).size);
  return `${(total / 1024 / 1024).toFixed(1)} MB`;
};
console.log(`\nSelesai:\n  folder ${STAGE} (${size(STAGE)})\n  zip    ${STAGE}.zip (${size(`${STAGE}.zip`)})`);
