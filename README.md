# kuhp-search

Aplikasi web lokal untuk mencari, membaca, dan menelusuri pasal-pasal
**UU No. 1 Tahun 2023 tentang KUHP**. Berjalan sepenuhnya offline setelah data diimpor.

> Alat bantu baca, **bukan** nasihat hukum. Teks resmi tetap merujuk pada Lembaran Negara.

## Kebutuhan

- Node.js **22.5+** (memakai modul bawaan `node:sqlite`; diuji dengan Node 24)
- npm

## Menjalankan

```bash
npm install
npm run pipeline   # ingest → seed → validate (hanya perlu sekali)
npm run dev        # http://localhost:3000
```

Untuk pemakaian harian: `npm run build && npm start`.

## Pipeline data

| Langkah | Perintah | Keluaran |
|---|---|---|
| Ingest | `npm run ingest` | `data/kuhp.json` — teks pasal + penjelasan + hierarki |
| Seed | `npm run seed` | `data/kuhp.db` — SQLite + indeks FTS5 + rujukan antar-pasal |
| Validasi | `npm run validate` | `data/validation-report.json`; exit 1 bila gagal |

- **Sumber teks:** [pasal.id](https://pasal.id/peraturan/uu/uu-no-1-tahun-2023) (naskah asli 2023).
  PDF resmi BPK disimpan di `data/sumber/` hanya sebagai acuan & checksum — lapisan OCR-nya
  terlalu rusak untuk dijadikan teks.
- Ingest menyimpan setiap pasal ke `data/sumber/pasalid-cache.json`, jadi bisa dihentikan dan
  dilanjutkan; impor ulang tanpa jaringan memakai cache. Hapus cache untuk mengunduh ulang.
- Teks **tidak pernah** diubah redaksinya. Selisih dengan sumber = bug data.
- `seed` membangun ulang database dari JSON dan **mempertahankan** bookmark, catatan, dan
  riwayat pencarian (dicocokkan berdasarkan nomor pasal). Hentikan server dev sebelum menjalankan seed.

## Fitur

- Pencarian: nomor (`362`, `pasal 476 ayat 1`), rentang (`300-310`), kata kunci (prefix),
  frasa persis (`"tanpa hak"`); filter Buku/Bab, termasuk/tanpa penjelasan, urut relevansi/nomor.
- Peringkat BM25: nomor pasal 6.0 · judul 2.5 · judul bab/bagian 3.0 · teks 1.0 · penjelasan 0.7.
- Halaman pasal: ayat/huruf/angka, penjelasan, breadcrumb, rujukan antar-pasal yang dapat diklik
  (keluar & masuk), sorotan ayat (`?ayat=2`), salin kutipan, bookmark + catatan.
- Daftar isi dengan saringan; mode gelap/terang/sistem.
- Pintasan: `/` atau `Ctrl+K` cari · `j`/`k` pindah hasil · `Enter` buka · `s` simpan · `c` salin kutipan · `Esc`.

## Uji

```bash
npm test                     # Vitest: parser kueri, deteksi rujukan, segmentasi ayat
npm run test:e2e             # Playwright: skenario S1–S7 (menyalakan server dev sendiri)
npx tsx scripts/bench.ts     # latensi pencarian (p95)
node scripts/compare-pdf.mjs # uji petik 25 pasal terhadap PDF resmi
npx tsc --noEmit
```

## Struktur

```
app/            halaman (/, /cari, /pasal/[nomor], /daftar-isi, /tersimpan, /api/health)
app/components/ komponen klien (filter, tema, kutipan, pintasan)
db/             skema SQL + kueri (node:sqlite, tanpa ORM)
lib/            parser kueri, deteksi rujukan
scripts/        ingest, seed, validate (+ skrip inspeksi lama di scripts/inspect-*, probe-*)
data/           kuhp.json (di-commit), kuhp.db (dibangun), sumber/ (tidak di-commit)
tests/          uji unit
```
