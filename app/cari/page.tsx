import { searchArticles, getBooks, getAllChapters } from "@/db/queries/search";
import { recordSearch } from "@/db/queries/user";
import { renderSnippet } from "@/lib/parse-query";
import { prettyHeading } from "@/lib/toc";
import SearchFilters from "@/app/components/search-filters";
import { IconChevronRight, IconSearch } from "@/app/components/icons";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

type SP = { q?: string; buku?: string; bab?: string; penjelasan?: string; urut?: string; hal?: string };
type Props = { searchParams: Promise<SP> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Cari "${q}" — KUHP` : "Cari — KUHP" };
}

const toId = (v?: string) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export default async function CariPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 200);
  const bookId = toId(sp.buku);
  const chapterId = toId(sp.bab);
  const bodyOnly = sp.penjelasan === "0";
  const sort = sp.urut === "nomor" ? "nomor" : "relevansi";
  const page = toId(sp.hal) ?? 1;

  let result: ReturnType<typeof searchArticles> | null = null;
  let books: ReturnType<typeof getBooks> = [];
  let chapters: ReturnType<typeof getAllChapters> = [];
  let err: string | null = null;
  try {
    books = getBooks();
    chapters = getAllChapters();
    if (q) {
      result = searchArticles(q, {
        bookId, chapterId, bodyOnly, sort, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE,
      });
      if (page === 1) {
        try { recordSearch(q, result.total); } catch { /* history is best-effort */ }
      }
    }
  } catch (e: unknown) {
    err = e instanceof Error ? e.message : String(e);
  }

  // Scenario S1: a bare article number jumps straight to the article.
  if (result?.kind === "article" && result.direct) {
    const n = result.direct.nomor;
    redirect(result.ayat ? `/pasal/${n}?ayat=${result.ayat}#ayat-${result.ayat}` : `/pasal/${n}`);
  }

  const pageHref = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (v && k !== "hal") u.set(k, v);
    if (p > 1) u.set("hal", String(p));
    return `/cari?${u.toString()}`;
  };
  const lastPage = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;

  return (
    <>
      <div className="results-header">
        <p className="eyebrow">Hasil Pencarian</p>
        <h1>{q ? `Hasil untuk "${q}"` : "Cari pasal"}</h1>
        <p className="meta" aria-live="polite" role="status">
          {result?.kind === "article"
            ? `Pasal ${q.replace(/\D+/g, " ").trim().split(" ")[0]} tidak ditemukan. KUHP memuat Pasal 1–624.`
            : result
              ? `${result.total} hasil · ${result.tookMs} ms${lastPage > 1 ? ` · halaman ${page} dari ${lastPage}` : ""}`
              : ""}
        </p>
      </div>

      <form action="/cari" method="get" className="search-form search-sticky" role="search">
        <div className="search-field">
          <IconSearch size={19} className="search-icon" />
          <label htmlFor="q" className="sr-only">Cari pasal atau kata kunci</label>
          <input
            id="q"
            name="q"
            className="search-input"
            type="search"
            defaultValue={q}
            placeholder="Nomor pasal, kata kunci, atau &quot;frasa&quot;"
            autoComplete="off"
          />
        </div>
        {bookId ? <input type="hidden" name="buku" value={String(bookId)} /> : null}
        {chapterId ? <input type="hidden" name="bab" value={String(chapterId)} /> : null}
        {bodyOnly ? <input type="hidden" name="penjelasan" value="0" /> : null}
        <button type="submit" className="btn">Cari</button>
      </form>

      {q && books.length > 0 && (
        <SearchFilters
          books={books.map((b) => ({ id: b.id, label: `Buku ${b.urutan}` }))}
          chapters={chapters.map((c) => ({ id: c.id, bookId: c.book_id, label: prettyHeading(c.judul) }))}
        />
      )}

      {err && <div className="note"><strong>Galat:</strong> {err}</div>}

      {!q && !err && (
        <p className="empty">
          Masukkan nomor pasal (mis. <code>362</code>, <code>pasal 476 ayat 1</code>), rentang (<code>300-310</code>),
          kata kunci, atau frasa dalam tanda kutip (<code>&quot;tanpa hak&quot;</code>).
        </p>
      )}

      {result && result.kind !== "article" && result.hits.length === 0 && (
        <p className="empty">
          Tidak ada hasil untuk <strong>{q}</strong>. Periksa ejaan, coba kata dasar atau sinonim
          {bookId || chapterId || bodyOnly ? <>, <Link href={`/cari?q=${encodeURIComponent(q)}`}>hapus filter</Link></> : null}, atau telusuri{" "}
          <Link href="/daftar-isi">Daftar Isi</Link>.
        </p>
      )}

      {result && result.hits.length > 0 && (
        <ol className="result-list" aria-label="Hasil pencarian">
          {result.hits.map((hit) => (
            <li key={hit.id}>
              <Link href={`/pasal/${hit.nomor}`} className="result-card">
                <div className="result-top">
                  <span className="result-pasal">Pasal {hit.nomor}{hit.judul ? ` — ${hit.judul}` : ""}</span>
                  <span className="result-loc">
                    {[hit.book_judul, hit.chapter_judul].filter((x): x is string => Boolean(x)).map(prettyHeading).join(" › ")}
                  </span>
                  <IconChevronRight size={16} className="result-chev" />
                </div>
                <p
                  className="result-snippet"
                  dangerouslySetInnerHTML={{ __html: renderSnippet(hit.snippet || hit.teks.slice(0, 220)) }}
                />
                {result.kind === "text" && (
                  <span className={`badge${hit.in_body ? "" : " badge-pen"}`}>
                    {hit.in_body ? "Batang Tubuh" : hit.snippet.includes("<b>") ? "Penjelasan" : "Judul Bab/Bagian"}
                  </span>
                )}
                {hit.snippet_pen && (
                  <>
                    <p
                      className="result-snippet"
                      style={{ marginTop: 10 }}
                      dangerouslySetInnerHTML={{ __html: renderSnippet(hit.snippet_pen) }}
                    />
                    <span className="badge badge-pen">Penjelasan</span>
                  </>
                )}
              </Link>
            </li>
          ))}
        </ol>
      )}

      {result && lastPage > 1 && (
        <nav className="pager" aria-label="Halaman hasil">
          <span>{page > 1 && <Link href={pageHref(page - 1)} rel="prev">← Sebelumnya</Link>}</span>
          <span>{page < lastPage && <Link href={pageHref(page + 1)} rel="next">Berikutnya →</Link>}</span>
        </nav>
      )}
    </>
  );
}
