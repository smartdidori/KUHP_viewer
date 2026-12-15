export type ParsedQuery =
  | { kind: "article"; nomor: number; ayat?: number }
  | { kind: "range"; from: number; to: number }
  | { kind: "text"; raw: string; fts: string }
  | { kind: "empty" };

export function parseQuery(input: string): ParsedQuery {
  const raw = input.trim();
  if (!raw) return { kind: "empty" };

  const q = raw.toLowerCase().replace(/\s+/g, " ").trim();

  // "pasal 362 ayat (1)" / "pasal 362 ayat 1" / "pasal 362 (1)"
  const m1 = q.match(/^(?:pasal\s+|ps\.?\s*)?(\d+)\s*(?:ayat\s*\(?\s*(\d+)\s*\)?|\(\s*(\d+)\s*\))$/i);
  if (m1) return { kind: "article", nomor: +m1[1], ayat: +(m1[2] || m1[3]) };

  // "pasal 362" / "ps 362" / "p 362"
  const m2 = q.match(/^(?:pasal|ps\.?|p)\s+(\d+)$/i);
  if (m2) return { kind: "article", nomor: +m2[1] };

  // "pasal 300-350" / range
  const m3 = q.match(/^(?:pasal\s+)?(\d+)\s*[-–]\s*(\d+)$/);
  if (m3) {
    const a = +m3[1], b = +m3[2];
    if (b >= a && b - a <= 300) return { kind: "range", from: a, to: b };
  }

  // plain number
  const m4 = q.match(/^(\d{1,4})$/);
  if (m4) return { kind: "article", nomor: +m4[1] };

  const fts = toFtsQuery(raw);
  if (!fts) return { kind: "empty" };
  return { kind: "text", raw, fts };
}

function toFtsQuery(input: string): string {
  let q = input.trim().replace(/\s+/g, " ");
  if (!q) return "";

  // Quoted phrase
  if (q.startsWith('"') && q.endsWith('"') && q.length > 2) {
    const inner = q.slice(1, -1).replace(/"/g, "").trim();
    if (!inner) return "";
    return `"${inner}"`;
  }

  // Strip FTS-dangerous chars, keep letters/numbers/spaces/hyphen
  q = q.replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
  if (!q) return "";

  const tokens = q.split(" ").filter(Boolean);
  if (tokens.length === 0) return "";

  // Prefix match the last token for a type-ahead feel.
  return tokens
    .map((t, i) => {
      const safe = t.replace(/"/g, "");
      if (!safe) return "";
      if (i === tokens.length - 1 && tokens.length > 0) return `"${safe}"*`;
      return `"${safe}"`;
    })
    .filter(Boolean)
    .join(" AND ");
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Convert FTS5 snippet() <b> markers into <mark>, escaping the rest.
export function renderSnippet(snippet: string): string {
  return snippet
    .split(/(<b>|<\/b>)/g)
    .map((part) => {
      if (part === "<b>") return "<mark>";
      if (part === "</b>") return "</mark>";
      return escapeHtml(part);
    })
    .join("");
}
