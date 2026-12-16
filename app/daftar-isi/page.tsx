import { getToc, type TocArticle } from "@/db/queries/user";
import { bookSubtitle, groupSections, pasalRange, splitChapter } from "@/lib/toc";
import TocFilter from "@/app/components/toc-filter";
import { IconFolder, IconList } from "@/app/components/icons";
import Link from "next/link";

export const dynamic = "force-dynamic";

function Chips({ articles }: { articles: TocArticle[] }) {
  if (!articles.length) return null;
  return (
    <ul className="toc-articles">
      {articles.map((a) => (
        <li key={a.id}><Link href={`/pasal/${a.nomor}`} aria-label={`Pasal ${a.nomor_label}`}>{a.nomor_label}</Link></li>
      ))}
    </ul>
  );
}

function Row({ label, articles, depth, chips = true }: { label: string; articles: TocArticle[]; depth: number; chips?: boolean }) {
  return (
    <div className={`toc-row depth-${depth}`}>
      <div className="toc-row-head">
        <IconFolder size={16} className="toc-row-icon" />
        <span className="toc-row-title">{label}</span>
        <span className="range">{pasalRange(articles)}</span>
      </div>
      {chips && <Chips articles={articles} />}
    </div>
  );
}

export default function DaftarIsiPage() {
  let toc: ReturnType<typeof getToc> = [];
  let err: string | null = null;
  try { toc = getToc(); } catch (e: any) { err = e?.message || String(e); }
  const total = toc.reduce(
    (n, b) => n + b.articles.length + b.chapters.reduce((m, c) => m + c.articles.length + c.sections.reduce((k, s) => k + s.articles.length, 0), 0),
    0,
  );

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <h1>Daftar Isi KUHP</h1>
          <p className="meta">UU No. 1 Tahun 2023 · {total} pasal · naskah asli</p>
        </div>
        {toc.length > 0 && <TocFilter />}
      </div>

      {err && <div className="note"><strong>Galat:</strong> {err}</div>}

      {!err && toc.length === 0 && (
        <p className="empty">Daftar isi belum tersedia. Jalankan <code>npm run setup</code>.</p>
      )}

      {toc.length > 0 && (
        <div className="toc-layout">
          <nav className="toc-nav card" aria-label="Struktur KUHP">
            <h2 className="panel-title"><IconList size={17} /> KUHP 2023</h2>
            <ul>
              {toc.map((book) => (
                <li key={book.id} data-buku={book.id}>
                  <a href={`#buku-${book.id}`} className="toc-nav-book">Buku {book.urutan} — {bookSubtitle(book.judul)}</a>
                  <ul>
                    {book.chapters.map((ch) => {
                      const { num, title } = splitChapter(ch.judul);
                      return (
                        <li key={ch.id} data-bab={ch.id}>
                          <a href={`#bab-${ch.id}`} title={ch.judul}>
                            <span className="toc-nav-num">{num}</span> {title}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          </nav>

          <div className="toc-main">
            <p id="toc-status" className="meta" role="status" aria-live="polite" />
            {toc.map((book) => (
              <section key={book.id} id={`buku-${book.id}`} className="toc-book" aria-labelledby={`judul-buku-${book.id}`}>
                <h2 id={`judul-buku-${book.id}`} className="toc-book-title">
                  Buku {book.urutan} — {bookSubtitle(book.judul)}
                </h2>
                <Chips articles={book.articles} />
                {book.chapters.map((chapter) => {
                  const all = [...chapter.articles, ...chapter.sections.flatMap((s) => s.articles)];
                  const nums = all.map((a) => a.nomor);
                  const { num, title } = splitChapter(chapter.judul);
                  return (
                    <details
                      key={chapter.id}
                      id={`bab-${chapter.id}`}
                      className="toc-chapter card"
                      data-title={[chapter.judul, ...chapter.sections.map((s) => s.judul), ...all.map((a) => a.judul ?? "")].join(" ")}
                      data-lo={nums.length ? Math.min(...nums) : 0}
                      data-hi={nums.length ? Math.max(...nums) : 0}
                      data-bab={chapter.id}
                    >
                      <summary className="toc-chapter-title">
                        <span><b>{num}</b>{title ? ` — ${title}` : ""}</span>
                        <span className="range">{pasalRange(all)}</span>
                      </summary>
                      <div className="toc-chapter-body">
                        <Chips articles={chapter.articles} />
                        {groupSections(chapter.sections).map((g, gi) =>
                          g.bagian && g.children.some((c) => c.label) ? (
                            <div key={gi} className="toc-group">
                              <Row label={g.bagian} articles={g.children.flatMap((c) => c.articles)} depth={0} chips={false} />
                              {g.children.map((c, ci) => (
                                <Row key={ci} label={c.label ?? g.bagian!} articles={c.articles} depth={1} />
                              ))}
                            </div>
                          ) : (
                            <Row key={gi} label={g.bagian ?? "—"} articles={g.children.flatMap((c) => c.articles)} depth={0} />
                          ),
                        )}
                      </div>
                    </details>
                  );
                })}
              </section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
