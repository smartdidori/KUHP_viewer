# KUHP Viewer (`kuhp-search`)

Aplikasi web lokal untuk mencari, membaca, dan menelusuri pasal-pasal
**UU No. 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana (KUHP)** —
624 pasal beserta penjelasannya. Berjalan sepenuhnya offline setelah dipasang.

> **Alat bantu baca, bukan nasihat hukum.** Teks yang dimuat adalah **naskah asli 2023**
> (belum memuat perubahan UU 1/2026 maupun putusan MK). Untuk kepastian hukum, rujuk
> Lembaran Negara / salinan resmi.

**Dokumen perencanaan:** [docs/rencana-pencarian-kuhp.md](docs/rencana-pencarian-kuhp.md)
(🇰🇷 [versi Korea](docs/rencana-pencarian-kuhp.ko.md))

---

## Paket siap pakai (Windows, tanpa memasang apa pun)

Unduh `KUHP-Viewer-<versi>-win-x64.zip`, ekstrak ke Dokumen/Desktop, lalu klik dua kali
**`KUHP-Viewer.bat`**. Node.js, database 624 pasal, dan PDF resmi sudah disertakan; tidak perlu
internet. Petunjuk lengkap ada di `BACA-SAYA.txt` di dalam paket.

Membuat paket sendiri (Windows, Node 22.13+, PDF resmi di `data/sumber/UU-1-2023-KUHP.pdf`):

```bash
npm run package    # → dist/KUHP-Viewer-<versi>-win-x64/ dan .zip (±60 MB)
```

Isi: `node/node.exe` (runtime yang sedang dipakai), server Next.js *standalone*, database bersih
(tanpa bookmark/riwayat), PDF resmi di `app/public/` (ditautkan dari kaki halaman aplikasi),
peluncur, dan petunjuk dwibahasa. Server hanya mendengarkan di `127.0.0.1`.

## Pemasangan cepat (dari kode sumber)

```bash
git clone https://github.com/smartdidori/KUHP_viewer.git
cd KUHP_viewer
npm install
npm run setup      # bangun data/kuhp.db dari data/kuhp.json + validasi (±5 detik)
npm run dev        # buka http://localhost:3000
```

**Windows:** setelah `git clone`, cukup klik dua kali **`start-kuhp.bat`** — skrip ini memasang
dependensi, membangun database, build, menjalankan server, dan membuka peramban secara otomatis
(lihat [§3](#3-menjalankan)).

Data teks pasal (`data/kuhp.json`) sudah ada di repositori, jadi **tidak perlu internet**
untuk pemasangan selain `npm install`.

## 1. Kebutuhan

| Perangkat | Versi | Catatan |
|---|---|---|
| **Node.js** | **22.13 atau lebih baru** (disarankan 24 LTS) | Memakai modul bawaan `node:sqlite` (SQLite + FTS5). Node 22.5–22.12 memerlukan flag `--experimental-sqlite`; Node ≤ 22.4 tidak didukung. |
| npm | bawaan Node | |
| Git | versi apa pun | untuk `git clone` |
| OS | Windows, macOS, Linux | Diuji di Windows 11 |

Periksa versi: `node -v` → harus `v22.13.0` atau lebih tinggi.
Tidak ada modul native yang perlu dikompilasi (tanpa Python / Visual Studio Build Tools).

## 2. Langkah pemasangan

1. **Unduh kode**
   ```bash
   git clone https://github.com/smartdidori/KUHP_viewer.git
   cd KUHP_viewer
   ```
2. **Pasang dependensi**
   ```bash
   npm install
   ```
3. **Bangun database**
   ```bash
   npm run setup
   ```
   Keluaran yang diharapkan:
   ```
   Seed selesai: 624 pasal, 377 rujukan, 0/0 bookmark dipulihkan, 0 riwayat.
   Pasal: 624 · rujukan: 377 (0 yatim) · penjelasan: 624 · karakter: 426935
   Validasi lulus
   ```
   Hasilnya `data/kuhp.db` (±1,4 MB). Berkas ini juga menyimpan bookmark, catatan,
   dan riwayat pencarian Anda.

## 3. Menjalankan

**Windows — `start-kuhp.bat` (paling mudah):**

| Perintah | Fungsi |
|---|---|
| klik dua kali `start-kuhp.bat` | jalankan di <http://localhost:3000> dan buka peramban |
| `start-kuhp.bat 4000` | pakai port lain |
| `start-kuhp.bat rebuild` | build ulang dulu — **wajib setelah `git pull` atau mengubah kode** |

Pertama kali: memeriksa Node.js 22.13+ → `npm install` → `npm run setup` → `npm run build`
(±2 menit). Selanjutnya server langsung siap dalam beberapa detik. Bila aplikasi sudah
berjalan, skrip hanya membuka peramban. Tutup jendela atau `Ctrl+C` untuk berhenti.
Set `KUHP_NO_BROWSER=1` agar peramban tidak dibuka otomatis.

**Pemakaian sehari-hari (disarankan — lebih cepat):**
```bash
npm run build      # sekali, dan setiap kali kode berubah
npm start          # http://localhost:3000
```

**Saat mengembangkan kode:**
```bash
npm run dev        # http://localhost:3000, memuat ulang otomatis
```

Port lain: `npm start -- -p 4000` atau `npm run dev -- -p 4000`.
Hentikan server dengan `Ctrl+C`. Cek kesehatan: <http://localhost:3000/api/health>
→ `{"ok":true,"articles":624}`.

## 4. Pemakaian

| Ketik di kotak cari | Hasil |
|---|---|
| `362`, `pasal 362` | langsung ke Pasal 362 |
| `pasal 476 ayat 1` | ke Pasal 476, ayat (1) disorot |
| `300-310` | daftar Pasal 300–310 |
| `pencurian` | pencarian kata kunci (awalan kata terakhir ikut dicocokkan) |
| `"tanpa hak"` | frasa persis |

- Filter hasil: Buku, BAB, termasuk/tanpa penjelasan, urut relevansi/nomor.
- Halaman pasal: rujukan "Pasal N" dapat diklik, salin kutipan, simpan + catatan pribadi.
- **Pintasan:** `/` atau `Ctrl+K` cari · `j`/`k` pindah hasil · `Enter` buka ·
  `s` simpan pasal · `c` salin kutipan · `Esc` keluar dari kotak isian.
- Tema terang/gelap/sistem: tombol di kanan atas.

## 5. Data

| Berkas | Di git? | Isi |
|---|---|---|
| `data/kuhp.json` | ya | Teks 624 pasal + penjelasan + hierarki (sumber kebenaran) |
| `data/validation-report.json` | ya | Hasil validasi terakhir (dipakai untuk cek perubahan ±5%) |
| `data/kuhp.db` | **tidak** | Dibangun oleh `npm run setup`; berisi juga bookmark & catatan Anda |
| `data/sumber/` | **tidak** | Sumber mentah (PDF resmi, halaman pasal.id) — hanya untuk impor ulang |

- **Sumber teks:** [pasal.id](https://pasal.id/peraturan/uu/uu-no-1-tahun-2023) (naskah asli 2023).
  PDF resmi BPK hanya dipakai sebagai pembanding — lapisan OCR-nya terlalu rusak untuk
  dijadikan teks.
- **Mencadangkan bookmark & catatan:** salin `data/kuhp.db` saat server mati.
- `npm run setup` **mempertahankan** bookmark, catatan, dan riwayat (dicocokkan per nomor pasal).
  **Hentikan server terlebih dahulu** — di Windows berkas database terkunci selama server berjalan.

### Impor ulang dari sumber (opsional, butuh internet)

Hanya perlu bila ingin mengunduh ulang teks dari pasal.id:

```bash
npm run pipeline   # ingest → seed → validate
```

- `ingest` mengunduh 1 halaman daftar isi + 624 halaman pasal dengan jeda sopan
  (±1 permintaan per 2 detik → **±20–25 menit**). Kemajuan disimpan per pasal di
  `data/sumber/pasalid-cache.json`, jadi bila terputus cukup jalankan ulang.
- Opsional: letakkan PDF resmi di `data/sumber/UU-1-2023-KUHP.pdf`
  ([unduh dari BPK](https://peraturan.bpk.go.id/Download/287456/UU%20Nomor%201%20Tahun%202023.pdf))
  agar checksum-nya tercatat dan `node scripts/compare-pdf.mjs` bisa dijalankan.
- Aturan mutlak: teks **tidak pernah** diubah redaksinya. Selisih dengan sumber = bug data.

## 6. Uji

```bash
npm test                          # 22 uji unit (Vitest)
npx playwright install chromium   # sekali saja, ±130 MB
npm run test:e2e                  # 12 uji e2e (menyalakan server dev di port 3123 bila belum ada)
npx tsc --noEmit                  # pemeriksaan tipe
npx tsx scripts/bench.ts          # latensi pencarian (p95)
node scripts/compare-pdf.mjs      # uji petik 25 pasal terhadap PDF resmi (perlu PDF, lihat §5)
```

## 7. Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| `No such built-in module: node:sqlite` / `ERR_UNKNOWN_BUILTIN_MODULE` | Node terlalu lama. Pasang Node 22.13+ (disarankan 24 LTS). |
| Halaman menampilkan "Database belum siap" | `data/kuhp.db` belum ada → jalankan `npm run setup`. |
| `Tidak bisa mengganti …kuhp.db (apakah server dev masih berjalan?)` | Hentikan server (`Ctrl+C`), lalu ulangi `npm run setup`. |
| `EADDRINUSE: address already in use :::3000` | Port terpakai → `npm start -- -p 4000`. |
| Peringatan `ExperimentalWarning: SQLite is an experimental feature` | Normal di Node 22/24; dapat diabaikan. |
| Bookmark tidak muncul setelah impor ulang | Pastikan `npm run setup` dijalankan saat server mati dan `data/kuhp.db` lama masih ada. |

## 8. Struktur

```
app/              halaman: /, /cari, /pasal/[nomor], /daftar-isi, /tersimpan, /api/health
app/components/   komponen klien (filter, tema, kutipan, pintasan, saringan daftar isi)
db/               skema SQL + kueri (node:sqlite, tanpa ORM)
lib/              parser kueri, deteksi rujukan antar-pasal
start-kuhp.bat    peluncur Windows (setup + build + start + buka peramban)
scripts/          ingest, seed, validate, bench, compare-pdf, package
scripts/dist/     peluncur & BACA-SAYA.txt untuk paket portabel
                  (+ skrip riset lama: inspect-*, probe-*)
data/             kuhp.json (di-commit), kuhp.db (dibangun), sumber/ (tidak di-commit)
tests/            uji unit (Vitest) + tests/e2e (Playwright)
docs/             dokumen perencanaan (Indonesia + Korea)
```

---

## 🇰🇷 빠른 설치 (한국어)

1. **Node.js 22.13 이상**(권장 24 LTS)과 Git을 설치합니다. `node -v`로 확인하세요.
2. **설치 없이 쓰려면 배포본 ZIP**(`KUHP-Viewer-<버전>-win-x64.zip`)을 압축 해제하고 `KUHP-Viewer.bat`을 더블클릭하세요. Node.js·DB·공식 PDF가 모두 들어 있습니다. 배포본 만들기: `npm run package`.
3. **소스에서 실행할 때 Windows라면 `git clone` 후 `start-kuhp.bat`을 더블클릭하면 끝입니다.** 처음에는 설치·DB 생성·빌드를 자동으로 하고(약 2분) 브라우저를 엽니다. 다음부터는 몇 초 만에 뜹니다.
   - 다른 포트: `start-kuhp.bat 4000`
   - `git pull`로 코드를 받은 뒤에는 반드시 `start-kuhp.bat rebuild`
4. 배치파일 없이 직접 실행하려면 아래를 순서대로 실행합니다.
   ```bash
   git clone https://github.com/smartdidori/KUHP_viewer.git
   cd KUHP_viewer
   npm install
   npm run setup      # data/kuhp.json → data/kuhp.db 생성 + 검증 (약 5초, 인터넷 불필요)
   npm run build
   npm start          # 브라우저에서 http://localhost:3000
   ```
5. 개발할 때는 `npm run build`/`npm start` 대신 `npm run dev`를 씁니다.

- 북마크·메모·검색 기록은 `data/kuhp.db`에 저장됩니다. 백업하려면 서버를 끄고 이 파일을 복사하세요.
- `npm run setup`을 다시 실행할 때는 **서버를 먼저 끄세요**(Windows에서는 DB 파일이 잠깁니다). 북마크와 메모는 유지됩니다.
- pasal.id에서 원문을 다시 받는 `npm run pipeline`은 선택 사항이며 약 20–25분 걸립니다.
- 문제가 생기면 위 **§7 Masalah umum** 표를 보세요(오류 메시지 기준).
