import { getBooks } from "@/db/queries/search";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function HomePage() {
  let books: ReturnType<typeof getBooks> = [];
  let dbError: string | null = null;
  try {
    books = getBooks();
  } catch (e: any) {
    dbError = e?.message || String(e);
  }

  return (
    <>
      <div className="hero">
        <p className="eyebrow">UU No. 1 Tahun 2023 · Berlaku 2 Januari 2026</p>
        <h1>Cari Pasal KUHP</h1>
        <p>
          Telusuri Kitab Undang-Undang Hukum Pidana berdasarkan nomor pasal atau kata kunci.
          Cepat, lokal, dan dapat dibaca dengan tenang.
        </p>
      </div>

      <form action="/cari" method="get" className="search-form" role="search">
        <label htmlFor="q" className="sr-only">
          Cari pasal atau kata kunci
        </label>
        <input
          id="q"
          name="q"
          className="search-input"
          type="search"
          placeholder="Contoh: 362, &quot;pencurian&quot;, atau tanpa hak ..."
          autoFocus
          autoComplete="off"
        />
        <button type="submit" className="btn">Cari</button>
      </form>
      <p className="hint">
        Coba:{" "}
        {["pencemaran", "pencurian", "penipuan", "\"tanpa hak\"", "pasal 476 ayat 1"].map((ex, i) => (
          <span key={ex}>
            {i > 0 && " · "}
            <Link href={`/cari?q=${encodeURIComponent(ex)}`}>{ex}</Link>
          </span>
        ))}
      </p>
      <p className="hint">
        Tips: ketik <code>362</code> untuk langsung ke pasal, atau <code>&quot;tanpa hak&quot;</code> untuk frasa persis.
      </p>

      {dbError ? (
        <div className="note" style={{ marginTop: 24 }}>
          <strong>Database belum siap.</strong> {dbError}
          <br />
          Jalankan: <code>npm run pipeline</code> di folder <code>kuhp-search</code>.
        </div>
      ) : (
        <>
          <h2 className="section-title">Jelajahi per Buku</h2>
          <div className="books-grid">
            {books.map((b) => (
              <Link key={b.id} href={`/daftar-isi#buku-${b.id}`} className="book-card">
                <div className="book-label">Buku {b.urutan}</div>
                <h3>{b.judul.replace(/^Buku\s+\S+\s*/i, "") || b.judul}</h3>
                <p>{b.count} pasal</p>
              </Link>
            ))}
          </div>
          <p className="note" style={{ marginTop: 28 }}>
            <strong>Catatan:</strong> Aplikasi ini adalah alat bantu baca. Untuk kepastian hukum,
            rujuk teks resmi UU No. 1 Tahun 2023 pada Lembaran Negara / sumber resmi.
          </p>
        </>
      )}
    </>
  );
}
