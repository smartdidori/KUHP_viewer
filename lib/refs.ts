// Detect cross-references such as "Pasal 12", "Pasal 12 ayat (2)" and
// "Pasal 2 sampai dengan Pasal 5" inside KUHP text.
//
// References followed by "Undang-Undang ..." point at another law and are
// marked external so they are not linked to a KUHP article.

export type Ref = {
  start: number;
  end: number;
  text: string;
  nomor: number;
  ayat: string | null;
  external: boolean;
};

const REF_RE = /Pasal\s+(\d+)([A-Z])?(?:\s+ayat\s+\((\d+[a-z]?)\))?/g;
const EXTERNAL_AFTER = /^(?:\s+(?:huruf\s+[a-z]\s+|angka\s+\d+\s+)?(?:Undang-Undang|UU\b|Peraturan|Kitab Undang-Undang Hukum Acara|KUHAP|Wetboek))/;

export function findRefs(text: string): Ref[] {
  const out: Ref[] = [];
  for (const m of text.matchAll(REF_RE)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    // "Pasal 12A" style numbers belong to amended laws, not UU 1/2023.
    const external = Boolean(m[2]) || EXTERNAL_AFTER.test(text.slice(end, end + 60));
    out.push({
      start,
      end,
      text: m[0],
      nomor: Number(m[1]),
      ayat: m[3] ?? null,
      external,
    });
  }
  return out;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Escape text and turn internal references into links. */
export function linkifyRefs(text: string, maxNomor = 624): string {
  let html = "";
  let last = 0;
  for (const r of findRefs(text)) {
    html += escapeHtml(text.slice(last, r.start));
    if (r.external || r.nomor < 1 || r.nomor > maxNomor) {
      html += escapeHtml(r.text);
    } else {
      const href = `/pasal/${r.nomor}${r.ayat ? `?ayat=${encodeURIComponent(r.ayat)}#ayat-${encodeURIComponent(r.ayat)}` : ""}`;
      html += `<a href="${href}" class="ref-link">${escapeHtml(r.text)}</a>`;
    }
    last = r.end;
  }
  return html + escapeHtml(text.slice(last));
}
