/**
 * Presentation helpers for the table of contents.
 *
 * Sections are stored flat; a Paragraf is encoded in the section title as
 * "Bagian Kedua — Menurut Tempat › Paragraf 1 — Asas Wilayah". These helpers
 * split that back into Bagian › Paragraf without changing the stored data.
 */

export type NumArticle = { nomor: number };

export type TocNode<A extends NumArticle> = {
  /** Paragraf (or Bagian without paragraf) label; null for loose articles. */
  label: string | null;
  articles: A[];
};

export type BagianGroup<A extends NumArticle> = {
  bagian: string | null;
  children: TocNode<A>[];
};

/** Groups sections into Bagian → Paragraf, keeping original order. */
export function groupSections<A extends NumArticle>(
  sections: { judul: string; articles: A[] }[],
): BagianGroup<A>[] {
  const out: BagianGroup<A>[] = [];
  for (const s of sections) {
    const [bagian, ...rest] = s.judul.split(" › ");
    const paragraf = rest.join(" › ") || null;
    const last = out[out.length - 1];
    if (paragraf && last && last.bagian === bagian) {
      last.children.push({ label: paragraf, articles: s.articles });
    } else if (paragraf) {
      out.push({ bagian, children: [{ label: paragraf, articles: s.articles }] });
    } else {
      out.push({ bagian: bagian || null, children: [{ label: null, articles: s.articles }] });
    }
  }
  return out;
}

/** "Pasal 4" or "Pasal 4 – 11"; empty string when there are no articles. */
export function pasalRange(articles: NumArticle[]): string {
  if (!articles.length) return "";
  let lo = Infinity, hi = -Infinity;
  for (const a of articles) { lo = Math.min(lo, a.nomor); hi = Math.max(hi, a.nomor); }
  return lo === hi ? `Pasal ${lo}` : `Pasal ${lo} – ${hi}`;
}

/** "Buku KESATU — ATURAN UMUM" → "Aturan Umum"; falls back to the input. */
export function bookSubtitle(judul: string): string {
  const s = judul.split(" — ")[1] ?? judul.replace(/^Buku\s+\S+\s*/i, "");
  return titleCase(s || judul);
}

/** "BAB I — RUANG LINGKUP ..." → { num: "Bab I", title: "Ruang Lingkup ..." } */
export function splitChapter(judul: string): { num: string; title: string } {
  const [head, ...rest] = judul.split(" — ");
  const num = head.replace(/^BAB\b/i, "Bab");
  return { num, title: rest.length ? titleCase(rest.join(" — ")) : "" };
}

const LOWER = new Set(["dan", "atau", "di", "ke", "dari", "yang", "untuk", "dalam", "terhadap", "oleh", "serta", "dengan", "pada", "bagi", "tentang"]);

/** Title-cases ALL-CAPS headings; leaves mixed-case strings untouched. */
export function titleCase(s: string): string {
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .split(/(\s+|-)/)
    .map((w, i) => (i > 0 && LOWER.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join("");
}

/**
 * Display form of a stored heading, e.g. "Buku KEDUA — TINDAK PIDANA" →
 * "Buku Kedua — Tindak Pidana", "BAB XXIV — TINDAK PIDANA PENCURIAN" →
 * "Bab XXIV — Tindak Pidana Pencurian". Only letter case changes.
 */
export function prettyHeading(judul: string): string {
  const [head, ...rest] = judul.split(" — ");
  const h = head
    .replace(/^BAB\b/i, "Bab")
    .replace(/^Buku\s+(\S+)/i, (_, w: string) => `Buku ${titleCase(w.toUpperCase())}`);
  return [h, ...rest.map(titleCase)].join(" — ");
}
