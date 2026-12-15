import { getToc } from "@/db/queries/user";
import Link from "next/link";
import TocFilter from "@/app/components/toc-filter";

export const dynamic = "force-dynamic";

export default function DaftarIsiPage() {
  let toc: ReturnType<typeof getToc> = [];
  let err: string | null = null;
  try { toc = getToc(); } catch (e: any) { err = e?.message || String(e); }

  return (
    <>
      <div className="results-header">
        <p className="eyebrow">Navigasi</p>
        <h1>Daftar Isi KUHP</h1>
        <p className="meta">UU No. 1 Tahun 2023 · 624 pasal · naskah asli</p>
      </div>

      {toc.length > 0 && <TocFilter />}

      {err && <div className="note"><strong>Galat:</strong> {err}</div>}

      {!err && toc.length === 0 && (
        <p className="empty">Daftar isi belum tersedia. Jalankan <code>npm run pipeline</code>.</p>
      )}

      {toc.map((book) => (
        <section key={book.id} id={`buku-${book.id}`} className="toc-book">
          <h2 className="toc-book-title">{book.judul}</h2>
          {book.articles.length > 0 && (
            <ul className="toc-articles">
              {book.articles.map((a) => (
                <li key={a.id}><Link href={`/pasal/${a.nomor}`}>{a.nomor}</Link></li>
              ))}
            </ul>
          )}
          {book.chapters.map((chapter) => {
            const nums = [...chapter.articles, ...chapter.sections.flatMap((s) => s.articles)].map((a) => a.nomor);
            const lo = nums.length ? Math.min(...nums) : 0;
            const hi = nums.length ? Math.max(...nums) : 0;
            return (
            <div
              key={chapter.id}
              id={`bab-${chapter.id}`}
              className="toc-chapter"
              data-title={[chapter.judul, ...chapter.sections.map((s) => s.judul)].join(" ")}
              data-lo={lo}
              data-hi={hi}
            >
              <h3 className="toc-chapter-title">
                {chapter.judul} <span className="meta">· Pasal {lo}–{hi}</span>
              </h3>
              {chapter.articles.length > 0 && (
                <ul className="toc-articles">
                  {chapter.articles.map((a) => (
                    <li key={a.id}><Link href={`/pasal/${a.nomor}`}>{a.nomor}</Link></li>
                  ))}
                </ul>
              )}
              {chapter.sections.map((section) => (
                <div key={section.id} className="toc-section">
                  <h4 className="toc-section-title">{section.judul}</h4>
                  <ul className="toc-articles">
                    {section.articles.map((a) => (
                      <li key={a.id}><Link href={`/pasal/${a.nomor}`}>{a.nomor}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
