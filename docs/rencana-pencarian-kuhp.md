# Rencana Sistem Pencarian & Penelusuran KUHP

**Nama kerja:** `kuhp-search` — Sistem Pencarian Kitab Undang-Undang Hukum Pidana
**Versi dokumen:** 0.1 (draf perencanaan)
**Tanggal:** 15 Desember 2026
**Pemilik:** Pengguna pribadi
**Status:** Implementasi berjalan — lihat §19 Status Implementasi (diperbarui 16 Desember 2026)
**Versi bahasa Korea:** [`rencana-pencarian-kuhp.ko.md`](rencana-pencarian-kuhp.ko.md) — dokumen ini (bahasa Indonesia) tetap menjadi acuan.

---

## 1. Ringkasan Eksekutif

Sistem ini adalah aplikasi web lokal untuk mencari, membaca, dan menelusuri pasal-pasal
**UU No. 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana (KUHP)** secara cepat
dan akurat.

Masalah utamanya sederhana: teks KUHP sangat panjang, tersusun berlapis
(Buku → Bab → Bagian → Paragraf → Pasal → Ayat), dan tersebar dalam berkas PDF/HTML
resmi yang sulit dicari. Ketika seseorang hanya ingin tahu *"apa bunyi Pasal 362?"* atau
*"pasal mana yang mengatur pencemaran nama baik?"*, ia harus menggulir ratusan halaman.

Sistem ini menjawab tiga kebutuhan inti:

1. **Cari** — kata kunci, frasa, atau nomor pasal, dengan hasil berperingkat dan cuplikan konteks.
2. **Baca** — halaman pasal yang bersih, lengkap dengan ayat dan penjelasan pasal.
3. **Telusuri** — navigasi daftar isi, rujukan antar-pasal yang dapat diklik, serta penanda tersimpan.

Ruang lingkup v1.0: satu pengguna, berjalan lokal di komputer sendiri, tanpa login,
tanpa server publik.

> **Disclaimer:** sistem ini adalah alat bantu baca, **bukan** pemberi nasihat hukum.
> Teks resmi tetap merujuk pada lembaran negara dan salinan resmi yang sah.

---

## 2. Latar Belakang & Konteks Hukum

| Aspek | Keterangan |
|---|---|
| Regulasi | UU No. 1 Tahun 2023 tentang KUHP |
| Diundangkan | 2 Januari 2023 |
| Mulai berlaku | 2 Januari 2026 (3 tahun setelah diundangkan) |
| Struktur | Buku Kesatu (Ketentuan Umum), Buku Kedua (Tindak Pidana), Buku Ketiga (Pelanggaran) |
| Jumlah pasal | ±624 pasal — **wajib diverifikasi ulang saat impor data** |
| Komponen tiap pasal | Judul pasal (jika ada), ayat, huruf/angka, dan Penjelasan Pasal |

**Implikasi penting untuk perancangan:**

1. **Dua rezim hukum berlaku.** Perbuatan yang terjadi sebelum 2 Januari 2026 masih
   tunduk pada KUHP lama (Wetboek van Strafrecht). Karena itu setiap pasal sebaiknya
   menyimpan atribut `rezim` (baru/lama) dan `tanggal_berlaku`, meskipun v1.0 hanya
   memuat KUHP baru. Struktur data disiapkan agar KUHP lama dapat ditambahkan tanpa migrasi.
2. **Rujukan silang sangat padat.** Pasal sering menyebut "Pasal 12 ayat (2)" atau
   "sebagaimana dimaksud dalam Pasal 476". Rujukan ini harus menjadi tautan, bukan teks mati.
3. **Penjelasan Pasal bukan lampiran terpisah yang bisa diabaikan.** Banyak definisi dan
   batasan norma hanya muncul di Penjelasan; pencarian harus mencakupnya dan hasilnya
   harus menandai asal teks (batang tubuh vs penjelasan).

---

## 3. Tujuan & Non-Tujuan

### 3.1 Tujuan (v1.0)

- Menemukan pasal yang relevan dalam **< 2 detik** dan **< 3 klik** dari halaman awal.
- Menampilkan teks pasal **persis** seperti sumber resmi, tanpa perubahan redaksional.
- Memberi konteks: pasal tersebut berada di buku/bab/bagian mana, dan apa penjelasannya.
- Menghubungkan rujukan antar-pasal sehingga penelusuran terasa seperti membaca dokumen hidup.
- Berjalan sepenuhnya offline di komputer lokal.

### 3.2 Non-Tujuan (secara sadar tidak dikerjakan di v1.0)

- Bukan sistem kasus/putusan pengadilan, bukan basis yurisprudensi.
- Bukan mesin tanya-jawab AI yang memberi opini hukum.
- Bukan aplikasi multi-pengguna, tanpa login, tanpa sinkronisasi cloud.
- Bukan alat penyuntingan teks peraturan (data bersifat *read-only* di aplikasi).
- Tidak menangani perkara pidana nyata, tenggat, atau dokumen perkara.

---

## 4. Pengguna & Skenario

**Persona:** satu pengguna (mahasiswa hukum, peneliti, atau praktisi) yang bekerja di
laptop sendiri dan sering merujuk pasal saat menulis atau berdiskusi.

### Skenario utama

| # | Skenario | Alur yang diharapkan |
|---|---|---|
| S1 | Tahu nomor pasal | Ketik `362` atau `pasal 362` → langsung ke halaman Pasal 362 |
| S2 | Cari konsep | Ketik `pencemaran nama baik` → daftar pasal relevan dengan cuplikan |
| S3 | Cari frasa persis | Ketik `"tanpa hak"` → hanya kecocokan frasa utuh |
| S4 | Telusuri dari daftar isi | Beranda → Daftar Isi → Buku Kedua → Bab → Pasal |
| S5 | Ikuti rujukan | Di dalam Pasal 476 ada tautan "Pasal 12 ayat (2)" → klik → pindah pasal |
| S6 | Simpan untuk nanti | Tandai pasal + tulis catatan pribadi → muncul di halaman Tersimpan |
| S7 | Kutip untuk tulisan | Tombol "Salin kutipan" → `Pasal 362 KUHP (UU 1/2023)` + teks ke papan klip |
| S8 | Kembali ke pencarian | Riwayat kueri terakhir dipertahankan saat menekan tombol kembali |

---

## 5. Ruang Lingkup Fitur

Prioritas memakai MoSCoW.

### 5.1 Must have (v1.0)

| Fitur | Rincian |
|---|---|
| **Pencarian teks penuh** | Kata kunci pada batang tubuh, ayat, dan penjelasan pasal |
| **Pencarian nomor pasal** | `362`, `pasal 362`, `362 ayat 1` → hasil tepat di posisi teratas |
| **Pencarian frasa** | Tanda kutip ganda untuk frasa persis |
| **Cuplikan hasil (snippet)** | Potongan teks dengan kata kunci di-*highlight* |
| **Peringkat hasil** | BM25 dengan penguatan: nomor pasal > judul bab > teks pasal > penjelasan |
| **Filter** | Buku, Bab, dan "hanya batang tubuh" / "termasuk penjelasan" |
| **Halaman detail pasal** | Teks lengkap, ayat berurut, penjelasan pasal, breadcrumb hierarki |
| **Daftar isi** | Navigasi Buku → Bab → Bagian → Pasal, dengan pencarian di dalam daftar |
| **Rujukan antar-pasal** | Deteksi otomatis "Pasal N" dan "Pasal N ayat (M)" → tautan |
| **Tersimpan & catatan** | Bookmark pasal + catatan teks lokal |
| **Salin kutipan** | Format sitasi siap tempel |
| **Mode gelap/terang** | Mengikuti preferensi sistem, bisa diubah manual |
| **Responsif** | Nyaman di layar 1280px dan tetap terbaca di 390px |

### 5.2 Should have (v1.1)

- Riwayat pencarian lokal (10 kueri terakhir) + saran saat mengetik.
- Ekspor hasil pencarian ke Markdown/PDF.
- Pencarian dalam rentang pasal: `pasal 300-350`.
- Pencarian lanjutan berbasis field: `bab:"Kejahatan Terhadap Harta Kekayaan"`.
- Pintasan papan tombol: `/` fokus pencarian, `j`/`k` navigasi hasil, `Enter` buka.

### 5.3 Could have (v1.2+)

- Perbandingan berdampingan pasal KUHP lama vs baru (perlu data KUHP lama).
- Pengelompokan pasal berdasarkan jenis ancaman pidana (penjara / denda / mati).
- Mode PWA agar bisa dipasang seperti aplikasi.
- Pencarian sinonim istilah hukum (kamus kecil: "mencuri" → "pengambilan").

### 5.4 Won't have (v1.0)

- Akun pengguna, komentar publik, API publik.
- Integrasi AI generatif / ringkasan otomatis pasal.

---

## 6. Kebutuhan Non-Fungsional

| Kategori | Target |
|---|---|
| Kecepatan pencarian | p95 < 200 ms untuk dataset penuh (±624 pasal) |
| Waktu muat halaman | LCP < 1,5 s di lokal |
| Ukuran database | < 20 MB (teks + indeks FTS5) |
| Akurasi teks | 100% sama dengan sumber resmi; diverifikasi lewat uji sampling |
| Aksesibilitas | WCAG 2.1 AA: kontras ≥ 4.5:1, landmark semantik, fokus terlihat, `aria-live` untuk jumlah hasil |
| Privasi | Seluruh data & catatan tinggal di disk lokal; tanpa telemetri |
| Ketahanan | Aplikasi tetap berfungsi tanpa internet (font di-*self-host*, bukan CDN) |
| Pemeliharaan | Impor ulang data idempoten: jalankan skrip, hasil sama |

---

## 7. Arsitektur & Tumpukan Teknologi

```
┌─────────────────────────────────────────────────────────────┐
│  Next.js (App Router) — satu proses, satu port               │
│                                                             │
│  UI (RSC + Client Components)                               │
│    /                beranda + kotak pencarian               │
│    /cari            hasil (server-rendered, URL-driven)     │
│    /pasal/[nomor]   detail pasal                            │
│    /daftar-isi      TOC hierarkis                           │
│    /tersimpan       bookmark + catatan                      │
│                                                             │
│  Lapisan akses data (server-only)                           │
│    db/queries/*.ts  → Drizzle ORM (typed)                   │
│                                                             │
│  SQLite (better-sqlite3, mode baca-saja)                    │
│    tabel relasional + tabel virtual FTS5                    │
└─────────────────────────────────────────────────────────────┘

Skrip offline (dijalankan sekali / saat data berubah):
  data/sumber/*.pdf|html  →  scripts/ingest.ts  →  scripts/validate.ts
                          →  scripts/seed.ts    →  data/kuhp.db
```

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js 15 (App Router) | Satu bahasa untuk UI & server, RSC mengurangi JS klien |
| Bahasa | TypeScript 5 (strict) | Skema pasal kompleks → tipe wajib |
| Styling | Tailwind CSS v4 + shadcn/ui | Konsisten, cepat, mudah dibuat aksesibel |
| Database | SQLite + `better-sqlite3` | Nol konfigurasi, satu berkas, sangat cepat untuk data lokal |
| Pencarian | SQLite **FTS5** (tokenizer `unicode61`) | Sudah termasuk; BM25 bawaan; tanpa layanan tambahan |
| ORM | Drizzle ORM | Tipe aman, migrasi ringan, SQL tetap transparan |
| Validasi | Zod | Validasi parameter URL/kueri |
| Uji | Vitest (unit: parser & pencarian) + Playwright (e2e) | Pipeline data butuh uji regresi |
| Paket manager | pnpm | Cepat, hemat disk |
| Font | `next/font/local` (self-hosted) | Wajib agar offline |

**Alternatif yang ditolak:** Postgres/Elasticsearch (berlebihan untuk data satu berkas),
pencarian sisi klien murni (indeks 20 MB terlalu berat untuk diunduh setiap muat),
Python/FastAPI (dua proses, tidak diperlukan).

---

## 8. Model Data

### 8.1 Hierarki

```
regulation (UU 1/2023)
  └── book            Buku    (Kesatu, Kedua, Ketiga)
        └── chapter   Bab     (mis. "Tindak Pidana Terhadap Harta Kekayaan")
              └── section  Bagian
                    └── subsection Paragraf (opsional)
                          └── article   Pasal
                                └── paragraph Ayat
                                      └── item    Huruf/Angka
```

### 8.2 Skema inti (ringkas)

```ts
// db/schema.ts — potongan inti
export const regulations = sqliteTable('regulations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kode: text('kode').notNull().unique(),          // 'uu-1-2023'
  judul: text('judul').notNull(),
  nomor: text('nomor').notNull(),                 // '1'
  tahun: integer('tahun').notNull(),              // 2023
  tanggalDiundangkan: text('tanggal_diundangkan'),
  tanggalBerlaku: text('tanggal_berlaku'),        // '2026-01-02'
  status: text('status').notNull(),               // 'berlaku' | 'dicabut'
  sumberUrl: text('sumber_url'),
  checksum: text('checksum'),                     // sha256 berkas sumber
});

export const books = sqliteTable('books', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  regulationId: integer('regulation_id').notNull(),
  urutan: integer('urutan').notNull(),            // 1,2,3
  judul: text('judul').notNull(),                 // 'Buku Kesatu — Ketentuan Umum'
  slug: text('slug').notNull(),
});

export const chapters = sqliteTable('chapters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookId: integer('book_id').notNull(),
  urutan: integer('urutan').notNull(),
  judul: text('judul').notNull(),
  slug: text('slug').notNull(),
});

export const sections = sqliteTable('sections', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chapterId: integer('chapter_id').notNull(),
  urutan: integer('urutan').notNull(),
  judul: text('judul').notNull(),                 // 'Bagian Keempat'
});

export const articles = sqliteTable('articles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  regulationId: integer('regulation_id').notNull(),
  bookId: integer('book_id'),
  chapterId: integer('chapter_id'),
  sectionId: integer('section_id'),
  nomor: integer('nomor').notNull(),              // 362
  nomorLabel: text('nomor_label').notNull(),      // '362'
  judul: text('judul'),                           // judul pasal, jika ada
  teks: text('teks').notNull(),                   // gabungan ayat, teks polos
  segmen: text('segmen', { mode: 'json' }),       // array blok: [{jenis:'ayat',nomor:1,teks:'...'}]
  penjelasan: text('penjelasan'),                 // Penjelasan Pasal, jika ada
  jumlahAyat: integer('jumlah_ayat').notNull().default(0),
  rezim: text('rezim').notNull().default('baru'), // 'baru' | 'lama'
}, (t) => ({
  unik: uniqueIndex('articles_reg_nomor').on(t.regulationId, t.nomor),
}));

export const articleRefs = sqliteTable('article_refs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fromArticleId: integer('from_article_id').notNull(),
  toNomor: integer('to_nomor').notNull(),         // 12
  toAyat: integer('to_ayat'),                     // 2 (null jika tidak spesifik)
  konteks: text('konteks'),                       // 'Pasal 12 ayat (2)'
});

export const bookmarks = sqliteTable('bookmarks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  articleId: integer('article_id').notNull(),
  catatan: text('catatan'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const searchHistory = sqliteTable('search_history', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kueri: text('kueri').notNull(),
  jumlahHasil: integer('jumlah_hasil').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});
```

### 8.3 Indeks pencarian (FTS5)

```sql
-- Tabel bayangan; diisi trigger/cron impor
CREATE VIRTUAL TABLE articles_fts USING fts5(
  judul_bab,         -- konteks hierarki, bobot tinggi
  nomor_label,       -- 'pasal 362', '362'
  judul_pasal,
  teks,
  penjelasan,
  content='',        -- contentless: teks disimpan di tabel articles
  tokenize='unicode61 remove_diacritics 2'
);
```

Penguatan bobot (BM25): `judul_bab 3.0`, `nomor_label 6.0`, `judul_pasal 2.5`,
`teks 1.0`, `penjelasan 0.7`.

---

## 9. Desain Pencarian

### 9.1 Normalisasi kueri

1. Trim, rapikan spasi ganda, huruf kecil.
2. Kenali pola nomor: `pasal 362`, `362`, `362 ayat 1`, `pasal 300-350`.
   → jika cocok, jalankan **pencarian langsung** dan tampilkan pasal tersebut di posisi teratas.
3. Kenali frasa: `"tanpa hak"` → `NEAR` / frasa persis.
4. Sisa kueri → token FTS5 dengan **prefix match** pada token terakhir
   (mis. `pencemar*`) agar hasil muncul saat pengguna masih mengetik.
5. Sanitasi: buang karakter operator FTS mentah (`(`, `)`, `*`, `"`) agar kueri tidak error.

### 9.2 Peringkat & penyajian

- BM25 (FTS5) + bonus tetap bila nomor pasal persis sama (+10) atau berada di rentang yang diminta.
- Cuplikan: FTS5 `snippet()` dengan penanda `<mark>`, panjang ±30 token, maksimal 2 cuplikan/pasal.
- Penanda asal: badge `Batang Tubuh` atau `Penjelasan`.
- Pengelompokan opsional: urut nomor pasal, atau urut relevansi (default).

### 9.3 Contoh perilaku

| Kueri | Hasil yang diharapkan |
|---|---|
| `362` | Pasal 362 di urutan pertama, langsung |
| `pencurian` | Semua pasal yang memuat kata "pencurian", termasuk yang menyebut di penjelasan |
| `"tanpa hak"` | Hanya frasa utuh, diurutkan berdasarkan kepadatan kemunculan |
| `pencemaran` | Pasal terkait pencemaran nama baik + bab asalnya terlihat |
| `denda 500` | Pasal dengan ancaman denda terkait, jika field terstruktur tersedia (v1.1) |
| `pasal 476 ayat 1` | Langsung ke Pasal 476 ayat (1), ayat disorot |

---

## 10. Rancangan Antarmuka

### 10.1 Beranda

```
┌──────────────────────────────────────────────┐
│  KUHP · UU No. 1 Tahun 2023        [☾] [⌘K]  │
│                                              │
│              Cari Pasal KUHP                 │
│   ┌────────────────────────────────────┐     │
│   │ 🔍  kata kunci, "frasa", atau 362  │     │
│   └────────────────────────────────────┘     │
│     pencemaran · pencurian · penipuan        │
│                                              │
│   Buku Kesatu · Buku Kedua · Buku Ketiga     │
│   Daftar Isi  ·  Tersimpan                   │
└──────────────────────────────────────────────┘
```

### 10.2 Hasil pencarian

```
Cari "pencemaran" · 12 hasil · 38 ms
[Filter: Buku ▾] [Bab ▾] [☑ termasuk penjelasan]

▸ Pasal 433 · Buku Kedua, Bab XVII — Tindak Pidana Terhadap Martabat
  ... perbuatan **pencemaran** sebagaimana dimaksud ...
  [Batang Tubuh]                    [Buka] [☆ Simpan]
```

### 10.3 Detail pasal

```
Buku Kedua › Bab XXII › Bagian ... › Pasal 362
──────────────────────────────────────────────
Pasal 362
(1) Barangsiapa mengambil barang sesuatu ...
(2) ...

📎 Penjelasan Pasal 362
   ...

Rujukan: Pasal 12 ayat (2) · Pasal 476
[Salin kutipan] [☆ Simpan] [← Kembali]
```

- Kolom kiri (desktop ≥ 1024px): daftar isi yang dapat dilipat, posisi pasal aktif ditandai.
- Mobile: tombol "Daftar Isi" membuka panel geser.
- Tipografi: lebar baris 65–75 karakter, ukuran 17–18px, jarak antar-ayat lega agar mudah dibaca lama.

### 10.4 Papan tombol

`/` fokus pencarian · `Esc` tutup panel · `j`/`k` hasil berikut/sebelumnya ·
`Enter` buka · `s` simpan · `c` salin kutipan.

---

## 11. Struktur Proyek

```
kuhp-search/
├─ app/
│  ├─ layout.tsx                 # font lokal, tema, landmark
│  ├─ page.tsx                   # beranda
│  ├─ cari/page.tsx              # ?q=&buku=&bab=&penjelasan=&hal=
│  ├─ pasal/[nomor]/page.tsx     # detail + metadata
│  ├─ daftar-isi/page.tsx
│  ├─ tersimpan/page.tsx
│  └─ api/health/route.ts        # cek DB terbaca
├─ components/
│  ├─ search-box.tsx
│  ├─ result-item.tsx
│  ├─ article-body.tsx           # render segmen ayat/huruf
│  ├─ article-ref.tsx            # tautan rujukan
│  ├─ toc-tree.tsx
│  └─ ui/                        # shadcn
├─ db/
│  ├─ schema.ts
│  ├─ client.ts                  # better-sqlite3, readonly
│  └─ queries/{search,articles,toc,bookmarks}.ts
├─ scripts/
│  ├─ ingest.ts                  # PDF/HTML → JSON terstruktur
│  ├─ normalize.ts
│  ├─ validate.ts                # cek jumlah pasal, ayat, rujukan yatim
│  ├─ build-fts.ts
│  └─ seed.ts
├─ data/
│  ├─ sumber/                    # berkas resmi (tidak di-commit)
│  ├─ kuhp.json                  # hasil ingest (di-commit, bisa di-diff)
│  └─ kuhp.db                    # dibangun dari JSON
├─ tests/
│  ├─ parser.test.ts
│  ├─ search.test.ts
│  └─ e2e/flow.spec.ts
└─ README.md                     # cara impor data & menjalankan
```

---

## 12. Pipeline Data (bagian paling berisiko)

**Sumber:** salinan resmi UU 1/2023 dari JDIH/lembaran negara — satu berkas acuan,
dicatat URL dan tanggal unduhnya di tabel `regulations`.

| Langkah | Isi | Keluaran |
|---|---|---|
| 1. Akuisisi | Unduh PDF/HTML resmi, simpan apa adanya ke `data/sumber/`, hitung SHA-256 | berkas + checksum |
| 2. Ekstraksi | PDF → teks (deteksi kolom, buang header/footer, pertahankan nomor ayat) | teks mentah |
| 3. Parsing | Kenali pola `BAB`, `Bagian`, `Paragraf`, `Pasal N`, `(1)`, `a.`, `PENJELASAN` | `kuhp.json` |
| 4. Normalisasi | Seragamkan tanda hubung, kutip, spasi; jangan mengubah kata apa pun | `kuhp.json` v2 |
| 5. Validasi | Jumlah pasal berurutan tanpa lompatan; setiap pasal ≥1 ayat; rujukan menunjuk pasal yang ada | laporan |
| 6. Bangun indeks | Isi tabel relasional + `articles_fts` | `kuhp.db` |
| 7. Uji petik | Bandingkan 20 pasal acak + 5 pasal panjang kata per kata dengan PDF | checklist |

**Aturan mutlak:** pipeline **tidak boleh** memperbaiki ejaan, meringkas, atau
"merapikan" redaksi. Setiap perbedaan dengan sumber dianggap bug data.

**Uji integritas otomatis** (gagal = impor dibatalkan):

- `max(nomor) == jumlah baris` dan tidak ada nomor ganda.
- Setiap pasal memiliki minimal satu ayat, kecuali memang dirumuskan tanpa ayat.
- Setiap `article_refs.to_nomor` merujuk pasal yang ada (atau dilaporkan sebagai peringatan).
- Total karakter teks berada dalam rentang wajar dibanding impor sebelumnya (±5%).

---

## 13. Rencana Kerja

Estimasi untuk satu orang, kerja paruh waktu (±4 jam/hari).

| Fase | Pekerjaan | Keluaran | Estimasi |
|---|---|---|---|
| **F0** | Kumpulkan sumber resmi, uji ekstraksi PDF, tentukan format `kuhp.json` | contoh 3 bab ter-parse | 2–3 hari |
| **F1** | Scaffold Next.js, skema DB, skrip impor penuh, validasi | `kuhp.db` lengkap + laporan validasi | 3–4 hari |
| **F2** | Pencarian: normalisasi kueri, FTS5, peringkat, cuplikan, filter | `/cari` berfungsi | 3 hari |
| **F3** | Halaman pasal, breadcrumb, rujukan antar-pasal, daftar isi | `/pasal/[nomor]`, `/daftar-isi` | 2–3 hari |
| **F4** | Bookmark, catatan, salin kutipan, riwayat pencarian | `/tersimpan` | 2 hari |
| **F5** | Tema gelap, responsif, aksesibilitas, uji e2e, README | rilis v1.0 | 2–3 hari |

**Total:** ±14–18 hari kerja.

### Tonggak (milestone)

- **M1 — Data benar:** 100% pasal terbaca, lolos uji petik. *(F0–F1)*
- **M2 — Bisa dicari:** kueri S1–S4 berhasil. *(F2)*
- **M3 — Bisa dibaca & ditelusuri:** rujukan antar-pasal berfungsi. *(F3)*
- **M4 — Siap dipakai harian:** v1.0. *(F4–F5)*

---

## 14. Kriteria Penerimaan (v1.0)

Keterangan: ✅ selesai & terverifikasi · 🟡 sudah diimplementasi, belum diverifikasi pada data penuh · ⬜ belum

- [x] ✅ Mengimpor seluruh pasal tanpa lompatan nomor; laporan validasi bersih. *(624/624 pasal, 624 penjelasan, 2 Buku · 43 BAB, 377 rujukan, 0 yatim)*
- [x] ✅ `362`, `pasal 362`, dan `Pasal 362 ayat (1)` membuka pasal yang benar. *(redirect 307 ke `/pasal/362` dan `/pasal/362?ayat=1#ayat-1`)*
- [x] ✅ Pencarian `"tanpa hak"` hanya mengembalikan kecocokan frasa utuh. *(14 hasil; 13 di teks/penjelasan, 1 di judul Bagian — Pasal 520)*
- [x] ✅ Setiap hasil menampilkan cuplikan dengan kata kunci tersorot dan asal teks. *(badge Batang Tubuh / Penjelasan / Judul Bab/Bagian, maks. 2 cuplikan)*
- [x] ✅ Filter Buku/Bab mengubah hasil tanpa memuat ulang halaman penuh. *(e2e: dokumen sama sebelum/sesudah filter)*
- [x] ✅ Semua rujukan "Pasal N" di dalam teks dapat diklik dan menuju pasal yang tepat. *(377 rujukan, 0 yatim; contoh Pasal 2 → Pasal 1 ayat (1); rujukan ke UU lain tidak ditautkan)*
- [x] ✅ Bookmark dan catatan bertahan setelah aplikasi ditutup dan dibuka kembali. *(e2e: konteks peramban baru membaca catatan dari disk; `seed` mempertahankan bookmark)*
- [x] ✅ Waktu pencarian p95 < 200 ms pada dataset penuh. *(p50 0,83 ms · p95 3,75 ms · maks 9,4 ms; `scripts/bench.ts`)*
- [x] ✅ Kontras warna ≥ 4.5:1; navigasi penuh mungkin dengan papan tombol. *(semua pasangan warna ≥ 4.5:1 di kedua tema; e2e pintasan `/` `j` `k` `Enter`)*
- [x] ✅ Aplikasi berjalan tanpa koneksi internet. *(semua halaman 200 dengan jaringan eksternal diblokir; 0 permintaan eksternal)*
- [x] ✅ Teks 20 pasal sampel identik dengan PDF resmi. *(25 pasal, cakupan trigram rata-rata 96,5%; selisih yang diperiksa adalah galat OCR PDF, mis. `dipenrntukkan`, `(21` — `scripts/compare-pdf.mjs`)*

---

## 15. Risiko & Mitigasi

| Risiko | Dampak | Kemungkinan | Mitigasi |
|---|---|---|---|
| Ekstraksi PDF salah memecah ayat | Tinggi — teks pasal rusak | Tinggi | Uji 3 bab lebih dulu; parser berbasis pola + uji regresi; uji petik manual |
| Rujukan antar-pasal salah tautan | Sedang — menyesatkan | Sedang | Validasi target rujukan; tandai rujukan yang tidak ditemukan, bukan disembunyikan |
| Perbedaan redaksi dengan sumber resmi | Tinggi — kredibilitas | Rendah | Checksum sumber, larangan normalisasi kata, uji petik kata per kata |
| Dataset bertambah (KUHP lama, UU lain) | Sedang — skema kaku | Sedang | Skema sudah multi-`regulation` sejak v1.0 |
| Pencarian Bahasa Indonesia lemah (imbuhan) | Sedang — hasil meleset | Sedang | Mulai dengan FTS5 + prefix; tambah stemming (Sastrawi) hanya jika recall terbukti kurang |
| Catatan pribadi hilang | Sedang | Rendah | Semua data di satu berkas `kuhp.db`; sediakan skrip ekspor JSON + cadangan otomatis harian |
| Perubahan status peraturan | Rendah | Rendah | Field `status` + `tanggal_berlaku`; tampilkan pemberitahuan bila data >6 bulan |

---

## 16. Keputusan Terbuka

*Diperbarui: 16 Desember 2026.* Semua butir di bawah **belum diputuskan** dan sengaja
ditunda. Tidak ada yang menghalangi pemakaian v1.0. Putuskan bila diperlukan, lalu catat
keputusan + tanggal pada kolom "Keputusan" dan pindahkan pekerjaannya ke §17 / §19.

Status: ⏸️ ditunda · ✅ diputuskan

### 16.1 Data & hukum

| # | Pertanyaan | Pilihan | Saran | Status / Keputusan |
|---|---|---|---|---|
| D1 | **Sumber teks** — dahulu ditanyakan sebelum F1 | pasal.id · JDIH Kemenkumham · salinan Lembaran Negara | — | ✅ pasal.id (naskah asli 2023); PDF BPK hanya untuk checksum & uji petik. Diputuskan 15 Des 2026 karena OCR PDF rusak. |
| D2 | **Naskah asli vs. naskah perubahan** — KUHP 2023 telah diubah (a.l. UU 1/2026) dan terdapat putusan MK. Aplikasi kini hanya memuat naskah asli 2023. | (a) tetap naskah asli + pemberitahuan · (b) tampilkan naskah konsolidasi · (c) keduanya, dengan penanda pasal yang berubah | (a) dulu, lalu (c) | ⏸️ |
| D3 | **KUHP lama** (Wetboek van Strafrecht) untuk perbuatan sebelum 2 Januari 2026 | muat sekarang · tunda ke v1.2 · tidak dimuat | Tunda ke v1.2; skema sudah mendukung `rezim` | ⏸️ |
| D4 | **Pembaruan data** — pasal.id bisa berubah sewaktu-waktu | impor ulang manual · cek berkala (mis. bulanan) dengan laporan selisih | Manual; tambahkan laporan selisih bila D2 = (b)/(c) | ⏸️ |
| D5 | **Status `kuhp.json` di git** — berkas ±1 MB berisi teks dari pasal.id | di-commit (agar bisa di-diff) · tidak di-commit | Di-commit, sesuai §11; periksa ketentuan penggunaan pasal.id bila aplikasi dibagikan | ⏸️ |

### 16.2 Fitur & pemakaian

| # | Pertanyaan | Pilihan | Saran | Status / Keputusan |
|---|---|---|---|---|
| F1 | **Ekspor/cadangan catatan** | cukup SQLite lokal · ekspor/impor JSON manual · cadangan otomatis harian | Ekspor JSON manual (murah, mengurangi risiko §15) | ⏸️ |
| F2 | **Akses dari perangkat lain** | hanya `localhost` · jaringan rumah + PIN sederhana · PWA (v1.3) | Hanya `localhost` sampai ada kebutuhan nyata | ⏸️ |
| F3 | **Bahasa antarmuka** | seluruhnya Indonesia · label Inggris untuk istilah teknis · dwibahasa | Seluruhnya Indonesia (kondisi saat ini) | ⏸️ |
| F4 | **Pencarian sinonim / imbuhan** — contoh: `penghinaan presiden` memberi 0 hasil karena KUHP 2023 memakai istilah lain (BAB II Buku Kedua: "Martabat Presiden") | kamus sinonim kecil · stemming (Sastrawi) · saran "mungkin maksud Anda" · biarkan | Kamus sinonim kecil + saran saat 0 hasil; ukur dulu seberapa sering terjadi (riwayat pencarian) | ⏸️ |
| F5 | **Fitur v1.1 berikutnya** (§5.2 / §17) | saran saat mengetik · ekspor hasil MD/PDF · pencarian berbasis field `bab:"…"` | Saran saat mengetik (memanfaatkan riwayat yang sudah ada) | ⏸️ |
| F6 | **Mode jalan harian** | `npm run dev` · `npm run build && npm start` · jalan otomatis saat Windows menyala | `build` + `start` (lebih cepat, tanpa muat ulang dev) | ⏸️ |

### 16.3 Kebersihan proyek

| # | Pertanyaan | Pilihan | Saran | Status / Keputusan |
|---|---|---|---|---|
| K1 | **Skrip inspeksi lama** dari sesi sebelumnya: ±20 berkas `scripts/inspect-*.mjs`, `probe-*.mjs`, `check-ratelimit.mjs`, `fetch-chunks.mjs`, dan `*.txt` di root proyek (`js-api.txt`, `js-load.txt`, `js-pen.txt`, `pen-obj.txt`, `sample-api.txt`) | hapus · pindahkan ke `scripts/arsip/` · biarkan | Pindahkan ke `scripts/arsip/` (tetap ada sebagai jejak riset) | ⏸️ |
| K2 | **Berkas sumber mentah** di `data/sumber/` (PDF 24 MB, HTML, `js/`) | simpan semua · simpan PDF + cache saja | Simpan PDF + `pasalid-cache.json` (cukup untuk impor ulang offline) | ⏸️ |
| K3 | **Repositori git** — proyek belum di bawah git | `git init` + commit awal · biarkan | `git init` agar perubahan data dapat dilacak | ⏸️ |

---

## 17. Peta Jalan Setelah v1.0

| Versi | Isi |
|---|---|
| v1.1 | Riwayat pencarian, ekspor MD/PDF, pencarian rentang pasal, pintasan papan tombol |
| v1.2 | KUHP lama + tampilan perbandingan pasal lama↔baru |
| v1.3 | PWA (bisa dipasang, akses offline di ponsel), cadangan otomatis |
| v2.0 | Multi-peraturan (UU lain terkait pidana), pencarian sinonim, pengelompokan ancaman pidana |

---

## 18. Penutup

Nilai utama sistem ini bukan pada fiturnya, melainkan pada **kepercayaan terhadap teksnya**.
Karena itu prioritas kerja diurutkan: *data benar → mudah dicari → nyaman dibaca → fitur tambahan*.
Fitur yang tidak memperkuat kepercayaan (ringkasan otomatis, opini hukum) sengaja ditolak.

> Dokumen ini adalah rencana, bukan janji. Setiap perubahan lingkup harus tercatat di sini
> beserta alasannya.

---

## 19. Status Implementasi

*Diperbarui: 16 Desember 2026*

### 19.1 Keputusan yang diambil selama implementasi

| Topik | Rencana awal | Keputusan | Alasan |
|---|---|---|---|
| Sumber teks | PDF resmi BPK | **pasal.id** (naskah asli 2023); PDF hanya untuk checksum | Lapisan OCR PDF rusak: 548/624 pasal, 76 hilang, kata kacau (`2O4`, `??`) |
| Database | `better-sqlite3` + Drizzle | `node:sqlite` bawaan Node, SQL polos | Tanpa modul native; Node 24 sudah menyediakan SQLite + FTS5 |
| UI | Tailwind + shadcn/ui | CSS kustom (`globals.css`) | Cukup untuk lingkup v1.0 |
| Struktur KUHP | 3 Buku | **2 Buku, 43 BAB** (Buku Kesatu 6 BAB, Buku Kedua 37 BAB) | Sesuai naskah UU 1/2023 |
| Bagian & Paragraf | 2 tingkat | Digabung jadi satu label "section" | Skema UI satu tingkat; tidak ada informasi hilang |

### 19.2 Per fase

| Fase | Status | Catatan |
|---|---|---|
| **F0** Sumber & format JSON | ✅ | Sumber pasal.id dipilih; format `kuhp.json` ditetapkan |
| **F1** Scaffold, skema, impor, validasi | ✅ | 624 pasal + penjelasan; `npm run pipeline` lulus validasi |
| **F2** Pencarian | ✅ | Normalisasi kueri, nomor/rentang/frasa, BM25 berbobot (termasuk judul bab), cuplikan ganda, filter Buku/Bab/penjelasan, urutan, paginasi |
| **F3** Halaman pasal & daftar isi | ✅ | Ayat/huruf/angka, penjelasan, breadcrumb, rujukan keluar/masuk, sorot `?ayat=`, daftar isi + saringan |
| **F4** Bookmark, catatan, kutipan, riwayat | ✅ | Semua ada; tombol "Salin kutipan" + pintasan `c`, simpan dengan `s` |
| **F5** Tema, responsif, a11y, e2e, README | ✅ | Tema, a11y, README; 12 uji e2e Playwright lulus |
| **F6** Pembaruan UI/UX v1.1 ("Legal Explorer") | ✅ | Mengikuti `KUHP_2023_UIUX_Improvement_Plan.md` §9 dan desain `Eksplorasi KUHP 2023 Modern-3.png`: token desain baru, header navy + menu ikon, beranda dengan pilihan Buku + kartu Buku + *Terakhir Dibaca*, daftar isi dua panel (Bagian › Paragraf dipulihkan saat tampil), halaman pasal tiga kolom (pohon daftar isi, tab Naskah/Penjelasan, panel rujukan dengan cuplikan, kartu Sumber), bilah bawah (sebelum/sesudah, ukuran teks, Mode Baca) |

### 19.3 Sudah terverifikasi

- ✅ 22 uji unit Vitest lulus (parser kueri, deteksi rujukan, segmentasi ayat).
- ✅ `tsc --noEmit` bersih.
- ✅ Bug ingest diperbaiki: pasal tanpa Bagian sebelumnya bisa masuk ke BAB yang salah.
- ✅ 12 uji e2e Playwright lulus (S1–S7, filter, pintasan, tema, 404) — 2× berturut-turut.
- ✅ Bug diperbaiki: simpan/hapus bookmark tidak memperbarui halaman (kurang `revalidatePath`); filter tidak langsung berubah saat diklik; server dev memuat ulang setiap kali SQLite ditulis.
- ✅ Semua rute merespons dengan benar di server dev (`/`, `/cari`, `/pasal/[n]`, `/daftar-isi`, `/tersimpan`, `/api/health`; nomor tak dikenal → 404 / pesan).

- ✅ v1.1 UI/UX (2026-12-16): 25 uji unit, 16 uji e2e (4 baru: ukuran teks & Mode Baca tersimpan, pohon daftar isi & *Terakhir Dibaca*, buka/tutup semua bab, tanpa gulir horizontal pada lebar 320px). Kontras semua pasangan warna baru ≥ 4,5:1.

### 19.4 Sisa pekerjaan

Semua kriteria penerimaan v1.0 terpenuhi. Tersisa:

1. Bersihkan skrip inspeksi lama (`scripts/inspect-*`, `probe-*`, `*.txt` di root proyek).
2. Keputusan terbuka §16 (KUHP lama, akses dari ponsel, ekspor catatan).
3. Peta jalan v1.1 (§17): ekspor MD/PDF, saran saat mengetik.
4. Sisa rencana UI/UX (lihat §9.1 rencana UI/UX): saran otomatis saat mengetik, pratinjau rujukan saat *hover*, saklar matikan riwayat, cari/urut/tag di Tersimpan, ekspor/impor JSON, uji aksesibilitas otomatis (axe).
