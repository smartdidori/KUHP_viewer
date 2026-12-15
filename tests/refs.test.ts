import { describe, expect, it } from "vitest";
import { findRefs, linkifyRefs } from "@/lib/refs";

describe("findRefs", () => {
  it("finds plain and ayat references", () => {
    const refs = findRefs("sebagaimana dimaksud dalam Pasal 12 ayat (2) dan Pasal 476");
    expect(refs.map((r) => [r.nomor, r.ayat, r.external])).toEqual([[12, "2", false], [476, null, false]]);
  });

  it("marks references to other laws as external", () => {
    const refs = findRefs("Pasal 5 Undang-Undang Nomor 8 Tahun 1981 dan Pasal 6 huruf a Undang-Undang tentang X");
    expect(refs.every((r) => r.external)).toBe(true);
  });

  it("marks lettered article numbers as external", () => {
    expect(findRefs("Pasal 12A")[0].external).toBe(true);
  });
});

describe("linkifyRefs", () => {
  it("links internal refs and escapes the rest", () => {
    const html = linkifyRefs("<b> Pasal 12 ayat (2)");
    expect(html).toBe('&lt;b&gt; <a href="/pasal/12?ayat=2#ayat-2" class="ref-link">Pasal 12 ayat (2)</a>');
  });

  it("does not link numbers outside the KUHP", () => {
    expect(linkifyRefs("Pasal 999")).toBe("Pasal 999");
  });
});
