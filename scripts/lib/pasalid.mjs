// Extraction helpers for the pasal.id "UU Nomor 1 Tahun 2023" reader.
import { extractFlight } from "./rsc.mjs";

const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  hellip: "…", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};

export function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);
}

/** Escape literal control chars inside JSON strings (RSC emits raw newlines). */
export function sanitizeJson(value) {
  let out = "", inStr = false, escaped = false;
  for (const c of value) {
    if (inStr) {
      if (escaped) { out += c; escaped = false; continue; }
      if (c === "\\") { out += c; escaped = true; continue; }
      if (c === '"') { out += c; inStr = false; continue; }
      if (c === "\n") { out += "\\n"; continue; }
      if (c === "\r") { out += "\\r"; continue; }
      if (c === "\t") { out += "\\t"; continue; }
      out += c; continue;
    }
    out += c;
    if (c === '"') inStr = true;
  }
  return out;
}

/** Extract a JSON array that follows `key` in a flight stream. */
export function extractArray(text, key) {
  const at = text.indexOf(key);
  if (at === -1) return [];
  const open = text.indexOf("[", at + key.length);
  if (open === -1) return [];
  let depth = 0, inStr = false, escaped = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "[") depth++;
    else if (c === "]") {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(sanitizeJson(text.slice(open, i + 1))); }
        catch { return []; }
      }
    }
  }
  return [];
}

/** Hierarchy nodes embedded in the full regulation reader page. */
export function parseHierarchy(html) {
  const flight = extractFlight(html);
  const babs = extractArray(flight, '"babs":');
  const pasals = extractArray(flight, '"pasals":');
  const nodeRe = /\{"id":(\d+),"node_type":"(buku|bab|bagian|paragraf)","number":"([^"]*)","heading":"([^"]*)","parent_id":(null|\d+),"sort_order":(\d+)\}/g;
  const nodes = new Map();
  let m;
  while ((m = nodeRe.exec(flight))) {
    nodes.set(Number(m[1]), {
      id: Number(m[1]), node_type: m[2],
      number: decodeEntities(m[3]), heading: decodeEntities(m[4]),
      parent_id: m[5] === "null" ? null : Number(m[5]), sort_order: Number(m[6]),
    });
  }
  return { babs, pasals, nodes, flight };
}

/** Article body, taken verbatim from the rendered reader blocks. */
export function parseArticleBody(html, nomor) {
  const a = html.indexOf(`<article id="pasal-${nomor}"`);
  if (a === -1) throw new Error(`Artikel pasal-${nomor} tidak ditemukan di HTML`);
  const b = html.indexOf("</article>", a);
  const article = html.slice(a, b === -1 ? undefined : b)
    .replace(/<button[\s\S]*?<\/button>/g, "")
    .replace(/<svg[\s\S]*?<\/svg>/g, "");
  const re = /<div[^>]*class="[^"]*whitespace-pre-wrap[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  const blocks = [];
  let m;
  while ((m = re.exec(article))) {
    const raw = m[1]
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(?:p|li|div)>/gi, "\n")
      .replace(/<[^>]+>/g, "");
    const text = decodeEntities(raw).replace(/\u00ad/g, "").replace(/\r/g, "").trim();
    if (text) blocks.push(text);
  }
  if (!blocks.length) throw new Error(`Teks pasal ${nomor} kosong`);
  return blocks.join("\n\n");
}

/** Penjelasan per pasal from the RSC flight payload. */
export function parsePenjelasan(html, nomor) {
  const flight = extractFlight(html);
  const at = flight.indexOf('"penjelasan":{');
  if (at === -1) return null;
  const window = flight.slice(at, at + 20000);
  const ref = window.match(/"content_text":"\$([0-9a-f]+)"/);
  if (ref) {
    const textRe = new RegExp(`(?:^|\\n)${ref[1]}:T\\d+,([\\s\\S]*?)(?=\\n[0-9a-f]+:|[0-9a-f]+:\\[)`);
    const found = flight.match(textRe);
    if (found) return decodeEntities(found[1].replace(/\u00ad/g, "").replace(/\r/g, "").trim());
  }
  const direct = window.match(/"content_text":"([\s\S]*?)","human_verified"/);
  if (direct) {
    try { return JSON.parse(sanitizeJson(`"${direct[1]}"`)); }
    catch { return direct[1]; }
  }
  console.warn(`WARN: penjelasan pasal ${nomor} tidak ditemukan`);
  return null;
}

/** Split article text into ayat/huruf/angka segments. */
export function segmentArticle(teks) {
  const segmen = [];
  let ayat = "1";
  for (const rawLine of teks.split("\n")) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;
    const mAyat = line.match(/^\((\d+[a-z]?)\)\s*(.*)$/);
    if (mAyat) {
      ayat = mAyat[1];
      segmen.push({ jenis: "ayat", nomor: ayat, teks: mAyat[2].trim() });
      continue;
    }
    const mHuruf = line.match(/^([a-z])\.\s+(.*)$/);
    if (mHuruf) {
      segmen.push({ jenis: "huruf", nomor: mHuruf[1], teks: mHuruf[2].trim() });
      continue;
    }
    const mAngka = line.match(/^(\d+)\.\s+(.*)$/);
    if (mAngka) {
      segmen.push({ jenis: "angka", nomor: mAngka[1], teks: mAngka[2].trim() });
      continue;
    }
    const last = segmen[segmen.length - 1];
    if (last) last.teks += `\n${line}`;
    else segmen.push({ jenis: "ayat", nomor: ayat, teks: line.trim() });
  }
  return { segmen, jumlahAyat: new Set(segmen.filter((s) => s.jenis === "ayat").map((s) => s.nomor)).size || 1 };
}
