import { describe, expect, it } from "vitest";
import { segmentArticle } from "../scripts/lib/pasalid.mjs";

describe("segmentArticle", () => {
  it("splits ayat, huruf and angka", () => {
    const teks = "(1) Setiap Orang yang:\na. mengambil barang;\nb. menjual barang.\n\n(2) Pidana dengan:\n1. penjara; atau\n2. denda.";
    const { segmen, jumlahAyat } = segmentArticle(teks);
    expect(jumlahAyat).toBe(2);
    expect(segmen.map((s: { jenis: string; nomor: string }) => `${s.jenis}:${s.nomor}`)).toEqual([
      "ayat:1", "huruf:a", "huruf:b", "ayat:2", "angka:1", "angka:2",
    ]);
  });

  it("treats an article without numbered ayat as one ayat", () => {
    const { segmen, jumlahAyat } = segmentArticle("Setiap Orang yang melakukan Tindak Pidana dipidana.");
    expect(jumlahAyat).toBe(1);
    expect(segmen).toHaveLength(1);
  });

  it("keeps continuation lines with the previous segment", () => {
    const { segmen } = segmentArticle("(1) baris satu\nlanjutan");
    expect(segmen[0].teks).toBe("baris satu\nlanjutan");
  });
});
