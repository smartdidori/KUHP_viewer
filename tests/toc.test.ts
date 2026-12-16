import { describe, expect, it } from "vitest";
import { bookSubtitle, groupSections, pasalRange, prettyHeading, splitChapter, titleCase } from "@/lib/toc";

describe("toc helpers", () => {
  it("groups Bagian › Paragraf sections in order", () => {
    const g = groupSections([
      { judul: "Bagian Kesatu — Menurut Waktu", articles: [{ nomor: 1 }, { nomor: 3 }] },
      { judul: "Bagian Kedua — Menurut Tempat › Paragraf 1 — Asas Wilayah", articles: [{ nomor: 4 }] },
      { judul: "Bagian Kedua — Menurut Tempat › Paragraf 2 — Asas Pelindungan", articles: [{ nomor: 5 }] },
    ]);
    expect(g).toHaveLength(2);
    expect(g[0]).toEqual({ bagian: "Bagian Kesatu — Menurut Waktu", children: [{ label: null, articles: [{ nomor: 1 }, { nomor: 3 }] }] });
    expect(g[1].bagian).toBe("Bagian Kedua — Menurut Tempat");
    expect(g[1].children.map((c) => c.label)).toEqual(["Paragraf 1 — Asas Wilayah", "Paragraf 2 — Asas Pelindungan"]);
  });

  it("formats ranges", () => {
    expect(pasalRange([])).toBe("");
    expect(pasalRange([{ nomor: 5 }])).toBe("Pasal 5");
    expect(pasalRange([{ nomor: 11 }, { nomor: 4 }])).toBe("Pasal 4 – 11");
  });

  it("shortens titles without inventing text", () => {
    expect(bookSubtitle("Buku KESATU — ATURAN UMUM")).toBe("Aturan Umum");
    expect(splitChapter("BAB II — TINDAK PIDANA DAN PERTANGGUNGJAWABAN PIDANA")).toEqual({
      num: "Bab II", title: "Tindak Pidana dan Pertanggungjawaban Pidana",
    });
    expect(titleCase("RUANG LINGKUP BERLAKUNYA KETENTUAN PERATURAN PERUNDANG-UNDANGAN PIDANA"))
      .toBe("Ruang Lingkup Berlakunya Ketentuan Peraturan Perundang-Undangan Pidana");
    expect(titleCase("Mixed Case")).toBe("Mixed Case");
    expect(prettyHeading("Buku KEDUA — TINDAK PIDANA")).toBe("Buku Kedua — Tindak Pidana");
    expect(prettyHeading("BAB XXIV — TINDAK PIDANA PENCURIAN")).toBe("Bab XXIV — Tindak Pidana Pencurian");
    expect(prettyHeading("Bagian Kesatu — Menurut Waktu")).toBe("Bagian Kesatu — Menurut Waktu");
  });
});
