export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function escapeFtsQuery(input: string): string {
  // Trim and normalize whitespace
  let q = input.trim().replace(/\s+/g, " ");
  if (!q) return "";

  // Quoted phrase: keep as phrase
  if (q.startsWith('"') && q.endsWith('"') && q.length > 2) {
    const inner = q.slice(1, -1).replace(/"/g, "").trim();
    if (!inner) return "";
    return `"${inner}"`;
  }

  // Remove characters that break FTS5 syntax, keep letters/numbers/spaces/hyphen
  // Unicode letters allowed (for Indonesian). Keep digits.
  q = q.replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
  if (!q) return "";

  const tokens = q.split(" ").filter(Boolean);
  if (tokens.length === 0) return "";

  // Prefix-match the last token for type-ahead feel, others exact.
  return tokens
    .map((t, i) => {
      const safe = t.replace(/"/g, "");
      if (!safe) return "";
      if (i === tokens.length - 1) return `"${safe}"*`;
      return `"${safe}"`;
    })
    .filter(Boolean)
    .join(" AND ");
}

export function parseArticleQuery(input: string): {
  article?: number;
  ayat?: number;
  range?: [number, number];
} | null {
  const q = input.trim().toLowerCase();
  // "pasal 362 ayat (1)" / "pasal 362 ayat 1" / "pasal 362 (1)"
  const m1 = q.match(/^pasal\s+(\d+)\s*(?:ayat\s*\(?\s*(\d+)\s*\)?|\(\s*(\d+)\s*\))$/i);
  if (m1) return { article: +m1[1], ayat: +(m1[2] || m1[3]) };

  // "pasal 362" / "ps 362"
  const m2 = q.match(/^(?:pasal|ps\.?|p)\s+(\d+)$/i);
  if (m2) return { article: +m2[1] };

  // "pasal 300-350" / range
  const m3 = q.match(/^(?:pasal\s+)?(\d+)\s*[-–]\s*(\d+)$/i);
  if (m3) {
    const a = +m3[1], b = +m3[2];
    if (b >= a && b - a <= 200) return { range: [a, b] };
  }

  // plain number
  const m4 = q.match(/^(\d{1,4})$/);
  if (m4) return { article: +m4[1] };

  return null;
}

export function highlightSnippet(snippet: string): string {
  // FTS5 snippet() gives us <b>..</b> markers; escape everything else.
  return snippet
    .split(/(<b>|<\/b>)/g)
    .map((part) => {
      if (part === "<b>" || part === "</b>") return part === "<b>" ? "<mark>" : "</mark>";
      return escapeHtml(part);
    })
    .join("");
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatArticleLabel(nomor: number | string) {
  return `Pasal ${nomor}`;
}
