import Link from "next/link";
import type { TocBook, TocArticle } from "@/db/queries/user";
import { bookSubtitle, groupSections, splitChapter } from "@/lib/toc";
import { IconList } from "./icons";

/**
 * Collapsible Buku › Bab › Bagian › Paragraf › Pasal tree (native <details>,
 * works without JavaScript). The branch containing `current` is open and the
 * current article is marked with aria-current.
 */
export default function TocTree({ toc, current }: { toc: TocBook[]; current: number }) {
  const has = (arts: TocArticle[]) => arts.some((a) => a.nomor === current);

  const list = (arts: TocArticle[]) =>
    arts.length > 0 && (
      <ul className="tt-articles">
        {arts.map((a) => (
          <li key={a.id}>
            <Link href={`/pasal/${a.nomor}`} aria-current={a.nomor === current ? "page" : undefined}>
              Pasal {a.nomor_label}
            </Link>
          </li>
        ))}
      </ul>
    );

  return (
    <nav className="toc-tree card" aria-label="Daftar isi">
      <h2 className="panel-title"><IconList size={17} /> Daftar Isi</h2>
      <ul className="tt-root">
        {toc.map((book) => {
          const bookArts = [...book.articles, ...book.chapters.flatMap((c) => [...c.articles, ...c.sections.flatMap((s) => s.articles)])];
          return (
            <li key={book.id}>
              <details open={has(bookArts)}>
                <summary>Buku {book.urutan} — {bookSubtitle(book.judul)}</summary>
                {list(book.articles)}
                <ul>
                  {book.chapters.map((ch) => {
                    const { num, title } = splitChapter(ch.judul);
                    const chArts = [...ch.articles, ...ch.sections.flatMap((s) => s.articles)];
                    if (!has(chArts)) {
                      // Other chapters: one link to their first article keeps the page light.
                      const first = chArts.reduce<TocArticle | null>((m, a) => (!m || a.nomor < m.nomor ? a : m), null);
                      return (
                        <li key={ch.id}>
                          {first ? (
                            <Link href={`/pasal/${first.nomor}`} className="tt-chapter" title={ch.judul}>{num}</Link>
                          ) : <span className="tt-chapter">{num}</span>}
                        </li>
                      );
                    }
                    return (
                      <li key={ch.id}>
                        <details open>
                          <summary title={ch.judul}>
                            {num}
                            {title ? <span className="tt-sub"> — {title}</span> : null}
                          </summary>
                          {list(ch.articles)}
                          <ul>
                            {groupSections(ch.sections).map((g, gi) => {
                              const gArts = g.children.flatMap((c) => c.articles);
                              const inner = g.children.map((c, ci) =>
                                c.label ? (
                                  <li key={ci}>
                                    <details open={has(c.articles)}>
                                      <summary>{c.label}</summary>
                                      {list(c.articles)}
                                    </details>
                                  </li>
                                ) : (
                                  <li key={ci}>{list(c.articles)}</li>
                                ),
                              );
                              return g.bagian ? (
                                <li key={gi}>
                                  <details open={has(gArts)}>
                                    <summary>{g.bagian}</summary>
                                    <ul>{inner}</ul>
                                  </details>
                                </li>
                              ) : (
                                inner
                              );
                            })}
                          </ul>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
