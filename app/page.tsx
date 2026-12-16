import { getBooks } from "@/db/queries/search";
import { getRegulation, tanggalID } from "@/lib/source";
import { bookSubtitle } from "@/lib/toc";
import RecentReads from "@/app/components/recent-reads";
import { IconBook, IconChevronRight, IconSearch } from "@/app/components/icons";
import Link from "next/link";

export const dynamic = "force-dynamic";

const EXAMPLES = ["pencemaran", "pencurian", "penipuan", "\"tanpa hak\"", "pasal 476 ayat 1"];

export default function HomePage() {
  let books: ReturnType<typeof getBooks> = [];
  let reg: ReturnType<typeof getRegulation>;
  let dbError: string | null = null;
  try {
    books = getBooks();
    reg = getRegulation();
  } catch (e: any) {
    dbError = e?.message || String(e);
  }
  const berlaku = tanggalID(reg?.tanggal_berlaku);

  return (
    <div className="home">
      <div className="hero">
        <p className="eyebrow">
          UU No. {reg?.nomor ?? "1"} Tahun {reg?.tahun ?? 2023}{berlaku ? ` · Berlaku ${berlaku}` : ""}
        </p>
        <h1>Cari Pasal KUHP</h1>
        <p>
          Telusuri Kitab Undang-Undang Hukum Pidana berdasarkan nomor pasal, kata kunci, atau istilah.
          Cepat, lokal, dan dapat dibaca dengan tenang.
        </p>
      </div>

      <form action="/cari" method="get" className="search-form search-hero" role="search">
        <div className="search-field">
          <IconSearch size={19} className="search-icon" />
          <label htmlFor="q" className="sr-only">Cari pasal atau kata kunci</label>
          <input
            id="q"
            name="q"
            className="search-input"
            type="search"
            placeholder="Contoh: 362, &quot;pencurian&quot;, atau tanpa hak ..."
            autoFocus
            autoComplete="off"
          />
        </div>
        <label htmlFor="buku" className="sr-only">Cakupan buku</label>
        <select id="buku" name="buku" className="search-select" defaultValue="">
          <option value="">Semua Buku</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>Buku {b.urutan}</option>
          ))}
        </select>
        <button type="submit" className="btn">Cari</button>
      </form>
      <div className="chips" aria-label="Contoh pencarian">
        <span className="chips-label">Coba:</span>
        {EXAMPLES.map((ex) => (
          <Link key={ex} href={`/cari?q=${encodeURIComponent(ex)}`} className="chip">{ex}</Link>
        ))}
      </div>
      <p className="hint">
        Tips: ketik <code>362</code> untuk langsung ke pasal, <code>300-310</code> untuk rentang, atau{" "}
        <code>&quot;tanpa hak&quot;</code> untuk frasa persis. Tekan <kbd>/</kbd> untuk mencari dari halaman mana pun.
      </p>

      {dbError ? (
        <div className="note" style={{ marginTop: 24 }}>
          <strong>Database belum siap.</strong> {dbError}
          <br />
          Jalankan: <code>npm run setup</code> di folder <code>kuhp-search</code>.
        </div>
      ) : (
        <>
          <h2 className="section-title">Jelajahi per Buku</h2>
          <div className="books-grid">
            {books.map((b) => (
              <Link key={b.id} href={`/daftar-isi#buku-${b.id}`} className="book-card card">
                <IconBook size={40} className="book-icon" />
                <span className="book-text">
                  <span className="book-label">Buku {b.urutan}</span>
                  <span className="book-name">{bookSubtitle(b.judul)}</span>
                  <span className="book-count">{b.count} pasal</span>
                </span>
                <IconChevronRight size={20} className="book-chev" />
              </Link>
            ))}
          </div>

          <RecentReads />

          <p className="note" style={{ marginTop: 28 }}>
            <strong>Catatan:</strong> Aplikasi ini adalah alat bantu baca. Untuk kepastian hukum,
            rujuk teks resmi UU No. 1 Tahun 2023 pada Lembaran Negara / sumber resmi.
          </p>
        </>
      )}
    </div>
  );
}
