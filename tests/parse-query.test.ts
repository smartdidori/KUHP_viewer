import { describe, expect, it } from "vitest";
import { parseQuery, renderSnippet } from "@/lib/parse-query";

describe("parseQuery", () => {
  it.each([
    ["362", { kind: "article", nomor: 362 }],
    ["pasal 362", { kind: "article", nomor: 362 }],
    ["  Pasal   362 ", { kind: "article", nomor: 362 }],
    ["Pasal 362 ayat (1)", { kind: "article", nomor: 362, ayat: 1 }],
    ["pasal 476 ayat 1", { kind: "article", nomor: 476, ayat: 1 }],
    ["362 ayat 2", { kind: "article", nomor: 362, ayat: 2 }],
    ["pasal 300-350", { kind: "range", from: 300, to: 350 }],
    ["300 – 310", { kind: "range", from: 300, to: 310 }],
  ])("%s", (q, expected) => {
    expect(parseQuery(q)).toEqual(expected);
  });

  it("returns empty for blank input", () => {
    expect(parseQuery("   ")).toEqual({ kind: "empty" });
  });

  it("keeps quoted phrases exact", () => {
    expect(parseQuery('"tanpa hak"')).toMatchObject({ kind: "text", fts: '"tanpa hak"' });
  });

  it("prefix-matches the last token only", () => {
    expect(parseQuery("pencemaran nama")).toMatchObject({ fts: '"pencemaran" AND "nama"*' });
  });

  it("strips FTS operators so queries cannot error", () => {
    const p = parseQuery('a*(b) OR "c');
    expect(p.kind).toBe("text");
    if (p.kind === "text") expect(p.fts).not.toMatch(/[()]/);
  });

  it("rejects reversed ranges as text", () => {
    expect(parseQuery("350-300").kind).toBe("text");
  });
});

describe("renderSnippet", () => {
  it("escapes HTML and converts markers", () => {
    expect(renderSnippet("a <b>x</b> <script>")).toBe("a <mark>x</mark> &lt;script&gt;");
  });
});
