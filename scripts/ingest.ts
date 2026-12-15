/**
 * Ingest UU 1/2023 KUHP from the pasal.id original-2023 reader into data/kuhp.json.
 * Usage: npx tsx scripts/ingest.ts
 *
 * Text of record: https://pasal.id/peraturan/uu/uu-no-1-tahun-2023 (+ /pasal-N pages)
 * The official BPK PDF is kept only as a reference/checksum. Never normalise
 * or "fix" the wording of an article: text is copied exactly from the source.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  parseHierarchy,
  parseArticleBody,
  parsePenjelasan,
  segmentArticle,
} from "./lib/pasalid.mjs";

const ROOT = process.cwd();
const FULL_PAGE_PATH = path.join(ROOT, "data", "sumber", "pasalid-full.html");
const FULL_PAGE_URL = "https://pasal.id/peraturan/uu/uu-no-1-tahun-2023";
const PDF_PATH = path.join(ROOT, "data", "sumber", "UU-1-2023-KUHP.pdf");
const CACHE_PATH = path.join(ROOT, "data", "sumber", "pasalid-cache.json");
const OUT_PATH = path.join(ROOT, "data", "kuhp.json");
const TOTAL = 624;
const CONCURRENCY = 1;
const REQUEST_DELAY_MS = 1200;

type NodeType = "buku" | "bab" | "bagian" | "paragraf";
type HierarchyNode = {
  id: number; node_type: NodeType; number: string; heading: string;
  parent_id: number | null; sort_order: number;
};
type TocPasal = { number: string; parent_id: number; sort_order: number };
type Segment = { jenis: "ayat" | "huruf" | "angka"; nomor?: string; teks: string };
type Article = {
  nomor: number; nomorLabel: string; judul: string | null; teks: string;
  segmen: Segment[]; penjelasan: string | null; jumlahAyat: number;
};
type Section = { urutan: number; judul: string; articles: Article[] };
type Chapter = { urutan: number; judul: string; sections: Section[]; articles: Article[] };
type Book = { urutan: number; judul: string; chapters: Chapter[]; articles: Article[] };
type Cached = Record<string, { teks: string; penjelasan: string | null; fetchedAt: string }>;

const ROMAN: Record<string, number> = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18,
  XIX: 19, XX: 20, XXI: 21, XXII: 22, XXIII: 23, XXIV: 24, XXV: 25,
  XXVI: 26, XXVII: 27, XXVIII: 28, XXIX: 29, XXX: 30, XXXI: 31, XXXII: 32,
  XXXIII: 33, XXXIV: 34, XXXV: 35, XXXVI: 36, XXXVII: 37,
};
const romanToInt = (s: string) => ROMAN[s.toUpperCase()] ?? 0;

function sha256(file: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

async function getHtml(url: string, label: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 6; attempt++) {
    await new Promise((r) => setTimeout(r, REQUEST_DELAY_MS));
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; KUHP-Search/1.0; local research)",
          "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
        },
        signal: AbortSignal.timeout(45_000),
      });
      if (res.status === 429) {
        const retry = Number(res.headers.get("retry-after") ?? "0");
        const wait = Math.max(1000, retry * 1000, 1000 * 2 ** (attempt - 1));
        console.warn(`  429 untuk ${label}, menunggu ${wait} ms (percobaan ${attempt})`);
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      lastError = e;
      if (attempt < 6) await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw new Error(`Gagal mengunduh ${label}: ${String(lastError)}`);
}

function loadCache(): Cached {
  if (!fs.existsSync(CACHE_PATH)) return {};
  try { return JSON.parse(fs.readFileSync(CACHE_PATH, "utf8")) as Cached; }
  catch { return {}; }
}

function saveCache(cache: Cached) {
  fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), "utf8");
}

async function main() {
  if (!fs.existsSync(FULL_PAGE_PATH)) {
    console.log("Mengunduh daftar isi lengkap dari pasal.id ...");
    fs.mkdirSync(path.dirname(FULL_PAGE_PATH), { recursive: true });
    fs.writeFileSync(FULL_PAGE_PATH, await getHtml(FULL_PAGE_URL, "halaman utama"));
  }
  const fullHtml = fs.readFileSync(FULL_PAGE_PATH, "utf8");
  const { babs, pasals, nodes } = parseHierarchy(fullHtml) as {
    babs: HierarchyNode[]; pasals: TocPasal[]; nodes: Map<number, HierarchyNode>;
  };
  if (pasals.length !== TOTAL) throw new Error(`Daftar isi pasal.id memuat ${pasals.length} pasal, diharapkan ${TOTAL}`);
  console.log(`Daftar isi: ${pasals.length} pasal, ${babs.length} buku, ${nodes.size} node hierarki`);

  const cache = loadCache();
  const numbers = Array.from({ length: TOTAL }, (_, i) => i + 1);
  let done = 0;
  let cursor = 0;
  async function worker() {
    while (true) {
      const n = numbers[cursor++];
      if (n === undefined) return;
      if (!cache[String(n)]) {
        const local = path.join(ROOT, "data", "sumber", `pasal-${n}.html`);
        const html = fs.existsSync(local)
          ? fs.readFileSync(local, "utf8")
          : await getHtml(`${FULL_PAGE_URL}/pasal-${n}`, `Pasal ${n}`);
        const teks = parseArticleBody(html, n);
        const penjelasan = parsePenjelasan(html, n);
        if (!teks.trim()) throw new Error(`Pasal ${n}: teks kosong`);
        cache[String(n)] = { teks, penjelasan, fetchedAt: new Date().toISOString() };
        saveCache(cache);
      }
      done++;
      if (done % 100 === 0) console.log(`  ${done}/${TOTAL} pasal`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  saveCache(cache);

  // Build the hierarchy from the pasal.id node tree. Bagian and Paragraf are
  // combined into one "section" label because the app schema has one level.
  const byNodeKey = new Map<string, Section>();
  const byChapterKey = new Map<string, Chapter>();
  const byBookKey = new Map<string, Book>();
  const books: Book[] = [];
  const warnings: string[] = [];

  function chainFor(parentId: number): HierarchyNode[] {
    const chain: HierarchyNode[] = [];
    let node = nodes.get(parentId);
    const seen = new Set<number>();
    while (node && !seen.has(node.id)) {
      seen.add(node.id);
      chain.unshift(node);
      node = node.parent_id == null ? undefined : nodes.get(node.parent_id);
    }
    return chain;
  }
  const nodeLabel = (n: HierarchyNode) =>
    `${n.node_type === "buku" ? "Buku" : n.node_type === "bab" ? "BAB" : n.node_type === "bagian" ? "Bagian" : "Paragraf"} ${n.number}${n.heading ? ` — ${n.heading}` : ""}`;

  for (const p of [...pasals].sort((a, b) => Number(a.number) - Number(b.number))) {
    const nomor = Number(p.number);
    const cached = cache[String(nomor)];
    const { segmen, jumlahAyat } = segmentArticle(cached.teks) as { segmen: Segment[]; jumlahAyat: number };
    const article: Article = {
      nomor,
      nomorLabel: `Pasal ${nomor}`,
      judul: null,
      teks: cached.teks,
      segmen,
      penjelasan: cached.penjelasan,
      jumlahAyat,
    };

    const chain = chainFor(p.parent_id);
    const buku = chain.find((n) => n.node_type === "buku");
    const bab = chain.find((n) => n.node_type === "bab");
    const sectionNodes = chain.filter((n) => n.node_type === "bagian" || n.node_type === "paragraf");
    if (!buku || !bab) warnings.push(`Pasal ${nomor}: hierarki tidak lengkap (${chain.map(nodeLabel).join(" > ")})`);

    const bookKey = String(buku?.id ?? "unknown");
    const chapterKey = String(bab?.id ?? "unknown");
    const sectionKey = `${chapterKey}:${sectionNodes.map((n) => n.id).join("-") || "none"}`;
    let book = byBookKey.get(bookKey);
    if (!book) {
      book = {
        urutan: buku ? (buku.number === "KESATU" ? 1 : buku.number === "KEDUA" ? 2 : buku.sort_order) : 99,
        judul: buku ? nodeLabel(buku) : "Buku (tidak diketahui)",
        chapters: [], articles: [],
      };
      byBookKey.set(bookKey, book);
      books.push(book);
    }
    let chapter = byChapterKey.get(chapterKey);
    if (!chapter) {
      chapter = {
        urutan: bab ? romanToInt(bab.number) || bab.sort_order : 99,
        judul: bab ? nodeLabel(bab) : "BAB (tidak diketahui)",
        sections: [], articles: [],
      };
      byChapterKey.set(chapterKey, chapter);
      book.chapters.push(chapter);
    }
    let section = byNodeKey.get(sectionKey);
    if (!section) {
      section = {
        urutan: sectionNodes.at(-1)?.sort_order ?? 0,
        judul: sectionNodes.map(nodeLabel).join(" › "),
        articles: [],
      };
      byNodeKey.set(sectionKey, section);
      chapter.sections.push(section);
    }
    section.articles.push(article);
  }

  books.sort((a, b) => a.urutan - b.urutan);
  for (const b of books) {
    b.chapters.sort((a, c) => a.urutan - c.urutan);
    for (const ch of b.chapters) {
      ch.sections.sort((a, c) => a.urutan - c.urutan);
      for (const s of ch.sections) s.articles.sort((a, c) => a.nomor - c.nomor);
    }
  }

  // Quality gate — fail loudly instead of shipping a partial/garbled database.
  const all: Article[] = [];
  for (const b of books) for (const ch of b.chapters) for (const s of ch.sections) all.push(...s.articles);
  const nums = all.map((a) => a.nomor);
  const uniq = new Set(nums);
  const missing = Array.from({ length: TOTAL }, (_, i) => i + 1).filter((n) => !uniq.has(n));
  if (all.length !== TOTAL || uniq.size !== TOTAL || missing.length) {
    throw new Error(`Quality gate gagal: ${all.length} artikel, ${uniq.size} unik, hilang: ${missing.join(", ")}`);
  }
  const emptyText = all.filter((a) => !a.teks.trim());
  const emptyPen = all.filter((a) => !a.penjelasan?.trim());
  if (emptyText.length) throw new Error(`Quality gate gagal: ${emptyText.length} pasal tanpa teks`);
  if (emptyPen.length) throw new Error(`Quality gate gagal: ${emptyPen.length} pasal tanpa penjelasan`);
  const garbled = all.filter((a) => /[\uFFFD]|\?\?/.test(a.teks));
  if (garbled.length) warnings.push(`Teks mengandung karakter rusak pada ${garbled.length} pasal`);

  const out = {
    meta: {
      kode: "uu-1-2023",
      judul: "Kitab Undang-Undang Hukum Pidana",
      nomor: "1",
      tahun: 2023,
      tanggalDiundangkan: "2023-01-02",
      tanggalBerlaku: "2026-01-02",
      status: "naskah-asli-2023",
      sumberUrl: FULL_PAGE_URL,
      sumberTeks: "pasal.id (naskah asli UU 1/2023)",
      sumberResmiUrl: "https://peraturan.bpk.go.id/Download/287456/UU%20Nomor%201%20Tahun%202023.pdf",
      // The official PDF is optional (not in git); download it from sumberResmiUrl to record its checksum.
      checksum: fs.existsSync(PDF_PATH) ? sha256(PDF_PATH) : null,
      checksumSumberTeks: sha256(FULL_PAGE_PATH),
      extractedAt: new Date().toISOString(),
    },
    stats: {
      articles: all.length,
      uniqueNomor: uniq.size,
      books: books.length,
      chapters: books.reduce((n, b) => n + b.chapters.length, 0),
      sections: books.reduce((n, b) => n + b.chapters.reduce((m, c) => m + c.sections.length, 0), 0),
      withPenjelasan: all.filter((a) => a.penjelasan?.trim()).length,
    },
    warnings,
    books,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(out, null, 2), "utf8");
  console.log(`Wrote ${OUT_PATH}`);
  console.log("Stats:", out.stats);
  console.log(`Warnings: ${warnings.length}`);
  if (warnings.length) console.log(warnings.slice(0, 10).join("\n"));
}

main().catch((e) => { console.error(e); process.exit(1); });
