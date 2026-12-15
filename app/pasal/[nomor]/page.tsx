import { db } from "@/db/client";
import { getBookmark } from "@/db/queries/user";
import { toggleBookmark, saveNote } from "@/app/actions";
import { linkifyRefs } from "@/lib/refs";
import type { Article, Segment } from "@/db/schema";
import CopyCitation from "@/app/components/copy-citation";
import SaveShortcut from "@/app/components/save-shortcut";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ nomor: string }>;
  searchParams: Promise<{ ayat?: string }>;
};

type ArticleWithPath = Article & {
  book_judul: string | null;
  chapter_judul: string | null;
  section_judul: string | null;
};

function getArticle(nomor: number) {
  return db()
    .prepare(
      `SELECT a.*, b.judul AS book_judul, c.judul AS chapter_judul, s.judul AS section_judul
       FROM articles a
       LEFT JOIN books b ON b.id = a.book_id
       LEFT JOIN chapters c ON c.id = a.chapter_id
       LEFT JOIN sections s ON s.id = a.section_id
       WHERE a.nomor = ? LIMIT 1`,
    )
    .get(nomor) as ArticleWithPath | undefined;
}

function getNav(nomor: number) {
  const conn = db();
  const prev = conn.prepare(`SELECT nomor FROM articles WHERE nomor < ? ORDER BY nomor DESC LIMIT 1`).get(nomor) as { nomor: number } | undefined;
  const next = conn.prepare(`SELECT nomor FROM articles WHERE nomor > ? ORDER BY nomor ASC LIMIT 1`).get(nomor) as { nomor: number } | undefined;
  return { prev, next };
}

function getRefs(article: Article) {
  const conn = db();
  const out = conn
    .prepare(`SELECT DISTINCT to_nomor, to_ayat FROM article_refs WHERE from_article_id = ? ORDER BY to_nomor, to_ayat`)
    .all(article.id) as { to_nomor: number; to_ayat: number | null }[];
  const incoming = conn
    .prepare(
      `SELECT DISTINCT a.nomor FROM article_refs r JOIN articles a ON a.id = r.from_article_id
       WHERE r.to_nomor = ? ORDER BY a.nomor LIMIT 30`,
    )
    .all(article.nomor) as { nomor: number }[];
  return { out, incoming };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { nomor } = await params;
  return { title: `Pasal ${nomor} KUHP (UU 1/2023)` };
}

function segmentLabel(s: Segment): string | null {
  if (!s.nomor) return null;
  return s.jenis === "ayat" ? `(${s.nomor})` : `${s.nomor}.`;
}

export default async function PasalPage({ params, searchParams }: Props) {
  const { nomor: nomorStr } = await params;
  const { ayat: ayatParam } = await searchParams;
  const nomor = Number(nomorStr);
  if (!Number.isInteger(nomor) || nomor < 1) notFound();

  let article: ArticleWithPath | undefined;
  let nav: ReturnType<typeof getNav>;
  try {
    article = getArticle(nomor);
    nav = getNav(nomor);
  } catch (e: unknown) {
    return <div className="note"><strong>Galat:</strong> {e instanceof Error ? e.message : String(e)}</div>;
  }
  if (!article) notFound();

  let segmen: Segment[] = [];
  try { segmen = JSON.parse(article.segmen || "[]"); } catch { segmen = []; }

  const bookmark = getBookmark(article.nomor);
  const isSaved = Boolean(bookmark);
  const refs = getRefs(article);
  const penjelasanParas = (article.penjelasan ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const citation = `Pasal ${article.nomor} Undang-Undang Nomor 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana`;

  // Track the current ayat so huruf/angka items inherit its anchor/highlight.
  let currentAyat: string | undefined;

  return (
    <>
      <nav className="breadcrumb" aria-label="Lokasi pasal">
        <Link href="/">Beranda</Link>
        <span className="sep" aria-hidden="true">›</span>
        <Link href="/daftar-isi">Daftar Isi</Link>
        {[article.book_judul, article.chapter_judul, article.section_judul].filter(Boolean).map((label, i) => (
          <span key={i} style={{ display: "contents" }}>
            <span className="sep" aria-hidden="true">›</span>
            <span>{label}</span>
          </span>
        ))}
        <span className="sep" aria-hidden="true">›</span>
        <span aria-current="page">Pasal {article.nomor}</span>
      </nav>

      <div className="article-layout">
        <article className="article-card" aria-labelledby="judul-pasal">
          <p className="eyebrow">Kitab Undang-Undang Hukum Pidana</p>
          <h1 id="judul-pasal">Pasal {article.nomor}</h1>
          {article.judul && <p className="article-title">{article.judul}</p>}

          <div className="article-body">
            {segmen.length > 0 ? (
              segmen.map((s, i) => {
                if (s.jenis === "ayat") currentAyat = s.nomor;
                const isAyat = s.jenis === "ayat";
                const highlight = Boolean(ayatParam) && currentAyat === ayatParam;
                const label = segmentLabel(s);
                return (
                  <p
                    key={i}
                    id={isAyat && s.nomor ? `ayat-${s.nomor}` : undefined}
                    className={`ayat${isAyat ? "" : " ayat-sub"}${highlight ? " highlight" : ""}`}
                  >
                    {label && <span className="ayat-num">{label}</span>}
                    <span className="ayat-body" dangerouslySetInnerHTML={{ __html: linkifyRefs(s.teks) }} />
                  </p>
                );
              })
            ) : (
              <p className="ayat">
                <span className="ayat-body" dangerouslySetInnerHTML={{ __html: linkifyRefs(article.teks) }} />
              </p>
            )}
          </div>

          {penjelasanParas.length > 0 && (
            <section className="penjelasan" aria-labelledby="judul-penjelasan">
              <h2 id="judul-penjelasan">Penjelasan Pasal {article.nomor}</h2>
              {penjelasanParas.map((p, i) => (
                <p key={i} dangerouslySetInnerHTML={{ __html: linkifyRefs(p) }} />
              ))}
            </section>
          )}

          <nav className="pasal-nav" aria-label="Pasal sebelum dan sesudah">
            <div>{nav.prev && <Link href={`/pasal/${nav.prev.nomor}`} rel="prev">← Pasal {nav.prev.nomor}</Link>}</div>
            <div>{nav.next && <Link href={`/pasal/${nav.next.nomor}`} rel="next">Pasal {nav.next.nomor} →</Link>}</div>
          </nav>
        </article>

        <aside aria-label="Informasi pasal">
          <div className="aside-card">
            <h2>Lokasi</h2>
            <p style={{ margin: 0 }}>
              {article.book_judul || "—"}
              {article.chapter_judul ? <><br />{article.chapter_judul}</> : null}
              {article.section_judul ? <><br />{article.section_judul}</> : null}
            </p>
          </div>

          <div className="aside-card">
            <h2>Kutip</h2>
            <CopyCitation citation={citation} text={article.teks} />
          </div>

          <div className="aside-card">
            <h2>{isSaved ? "Tersimpan" : "Simpan pasal"}</h2>
            <form action={toggleBookmark.bind(null, article.nomor, isSaved)} id="form-simpan">
              <button type="submit" className="btn btn-secondary btn-full">
                {isSaved ? "Hapus dari tersimpan" : "Simpan ke tersimpan"} <kbd aria-hidden="true">s</kbd>
              </button>
            </form>
            <SaveShortcut formId="form-simpan" />
            {isSaved && (
              <form action={saveNote.bind(null, article.nomor)} style={{ marginTop: 12 }}>
                <label className="note-label" htmlFor="catatan">Catatan pribadi</label>
                <textarea
                  id="catatan"
                  name="catatan"
                  className="note-input"
                  defaultValue={bookmark?.catatan ?? ""}
                  rows={4}
                  placeholder="Tulis catatan Anda di sini..."
                />
                <button type="submit" className="btn btn-secondary btn-full">Simpan catatan</button>
              </form>
            )}
          </div>

          {refs.out.length > 0 && (
            <div className="aside-card">
              <h2>Merujuk ke</h2>
              <ul>
                {refs.out.map((r, i) => (
                  <li key={i}>
                    <Link href={r.to_ayat ? `/pasal/${r.to_nomor}?ayat=${r.to_ayat}#ayat-${r.to_ayat}` : `/pasal/${r.to_nomor}`}>
                      Pasal {r.to_nomor}{r.to_ayat ? ` ayat (${r.to_ayat})` : ""}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {refs.incoming.length > 0 && (
            <div className="aside-card">
              <h2>Dirujuk oleh</h2>
              <ul>
                {refs.incoming.map((r) => (
                  <li key={r.nomor}><Link href={`/pasal/${r.nomor}`}>Pasal {r.nomor}</Link></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
