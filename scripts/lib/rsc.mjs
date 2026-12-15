// Minimal parser for Next.js React Server Component flight payloads.
// Extracts `self.__next_f.push([1,"..."])` chunks, then parses rows with
// numeric/hex ids and resolves `$id` references into plain JS values.

/** Return concatenated flight text from a Next.js RSC HTML response. */
export function extractFlight(html) {
  const chunks = [];
  let pos = 0;
  while (true) {
    const start = html.indexOf("self.__next_f.push(", pos);
    if (start === -1) break;
    const open = start + "self.__next_f.push(".length;
    let i = open, inStr = false, escaped = false, depth = 0;
    for (; i < html.length; i++) {
      const c = html[i];
      if (inStr) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') inStr = true;
      else if (c === "[" || c === "{") depth++;
      else if (c === "]" || c === "}") depth--;
      else if (c === ")" && depth === 0) break;
    }
    try {
      const arr = JSON.parse(html.slice(open, i));
      if (Array.isArray(arr) && typeof arr[1] === "string") chunks.push(arr[1]);
    } catch {
      // Ignore non-string pushes.
    }
    pos = i + 1;
  }
  return chunks.join("");
}

/** Escape literal control characters that appear inside JSON strings. */
function sanitizeJsonString(value) {
  let out = "", inStr = false, escaped = false;
  for (const c of value) {
    if (inStr) {
      if (escaped) { out += c; escaped = false; continue; }
      if (c === "\\") { out += c; escaped = true; continue; }
      if (c === '"') { out += c; inStr = false; continue; }
      if (c === "\n") { out += "\\n"; continue; }
      if (c === "\r") { out += "\\r"; continue; }
      if (c === "\t") { out += "\\t"; continue; }
      out += c;
      continue;
    }
    out += c;
    if (c === '"') inStr = true;
  }
  return out;
}

/** Parse flight rows into a Map of id -> raw JSON value. */
export function parseRows(flight) {
  const rows = new Map();
  const starts = [];
  const re = /(?:^|\n)([0-9a-f]+):/g;
  let m;
  while ((m = re.exec(flight))) {
    starts.push({ id: m[1], markerAt: m.index, start: m.index + m[0].length });
  }
  for (let i = 0; i < starts.length; i++) {
    const raw = flight.slice(starts[i].start, i + 1 < starts.length ? starts[i + 1].markerAt : flight.length);
    if (!/^[\[\{"]/.test(raw)) continue;
    try { rows.set(starts[i].id, JSON.parse(sanitizeJsonString(raw))); } catch {}
  }
  return rows;
}

const REF = /^\$([0-9a-f]+)$/;
const SPECIAL_REF = /^\$[^ ]*:[^ ]*$/;

/** Resolve `$id` references in a parsed RSC model. */
export function resolveRows(rows) {
  const cache = new Map();
  const resolving = new Set();
  function resolve(value, depth = 0) {
    if (depth > 100) return value;
    if (typeof value === "string") {
      const ref = value.match(REF);
      if (ref && rows.has(ref[1]) && !resolving.has(ref[1])) {
        if (cache.has(ref[1])) return cache.get(ref[1]);
        resolving.add(ref[1]);
        const resolved = resolve(rows.get(ref[1]), depth + 1);
        resolving.delete(ref[1]);
        cache.set(ref[1], resolved);
        return resolved;
      }
      if (SPECIAL_REF.test(value)) return undefined;
      return value;
    }
    if (Array.isArray(value)) return value.map((v) => resolve(v, depth + 1));
    if (value && typeof value === "object") {
      const out = {};
      for (const [k, v] of Object.entries(value)) out[k] = resolve(v, depth + 1);
      return out;
    }
    return value;
  }
  return resolve;
}

/** Walk a nested RSC model and yield objects matching a predicate. */
export function* walk(value, predicate) {
  if (predicate(value)) yield value;
  if (Array.isArray(value)) for (const v of value) yield* walk(v, predicate);
  else if (value && typeof value === "object")
    for (const v of Object.values(value)) yield* walk(v, predicate);
}

export function parseModel(html) {
  const flight = extractFlight(html);
  const rows = parseRows(flight);
  const resolve = resolveRows(rows);
  const model = [...rows.values()].map((v) => resolve(v));
  return { flight, rows, model, resolve };
}
