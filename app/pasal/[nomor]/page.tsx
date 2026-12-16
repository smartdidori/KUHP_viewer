import { db } from "@/db/client";
import { getBookmark, getToc } from "@/db/queries/user";
import { toggleBookmark, saveNote } from "@/app/actions";
import { linkifyRefs } from "@/lib/refs";
import { bookSubtitle, prettyHeading, splitChapter } from "@/lib/toc";
import { getRegulation, hasPdf, PDF_FILE, tanggalID } from "@/lib/source";
import type { Article, Segment } from "@/db/schema";
import CopyCitation, { CopyLink } from "@/app/components/copy-citation";
import SaveShortcut from "@/app/components/save-shortcut";
import ArticleTabs from "@/app/components/article-tabs";
import ReadingControls from "@/app/components/reading-controls";
import TocTree from "@/app/components/toc-tree";
import { RecordView } from "@/app/components/recent-reads";
import {
  IconArrowLeft, IconArrowRight, IconBookmark, IconBookmarkFilled, IconChevronRight, IconDoc, IconHome, IconLink, IconMap,
} from "@/app/components/icons";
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
  book_urutan: number | null;
  chapter_judul: string | null;
  section_judul: string | null;
};

type RefRow = { nomor: number; ayat: number | null; cuplikan: string };

function getArticle(nomor: number) {
  return db()
    .prepare(
      `SELECT a.*, b.judul AS book_judul, b.urutan AS book_urutan, c.judul AS chapter_judul, s.judul AS section_judul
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

/** Outgoing and incoming references, each with a short preview of the other article. */
function getRefs(article: Article) {
  const conn = db();
  const out = conn
    .prepare(
      `SELECT DISTINCT r.to_nomor AS nomor, r.to_ayat AS ayat, substr(a.teks, 1, 110) AS cuplikan
       FROM article_refs r LEFT JOIN articles a ON a.nomor = r.to_nomor
       WHERE r.from_article_id = ? ORDER BY r.to_nomor, r.to_ayat`,
    )
    .all(article.id) as RefRow[];
  const incoming = conn
    .prepare(
      `SELECT DISTINCT a.nomor AS nomor, NULL AS ayat, substr(a.teks, 1, 110) AS cuplikan
       FROM article_refs r JOIN articles a ON a.id = r.from_article_id
       WHERE r.to_nomor = ? ORDER BY a.nomor LIMIT 30`,
    )
    .all(article.nomor) as RefRow[];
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

/** Penjelasan sub-headings as they appear in the official text. */
const PEN_LABEL = /^(Ayat \(\d+[a-z]?\)|Huruf [a-z]+|Angka \d+)$/i;

function RefList({ title, rows, Icon }: { title: string; rows: RefRow[]; Icon: typeof IconLink }) {
  if (!rows.length) return null;
  return (
    <section className="side-card card">
      <h2 className="panel-title"><Icon size={17} /> {title}</h2>
      <ul className="ref-list">
        {rows.map((r, i) => {
          const href = r.ayat ? `/pasal/${r.nomor}?ayat=${r.ayat}#ayat-${r.ayat}` : `/pasal/${r.nomor}`;
          return (
            <li key={i}>
              <Link href={href} className="ref-item" title={r.cuplikan ? `${r.cuplikan}…` : undefined}>
                <span>
                  <strong>Pasal {r.nomor}{r.ayat ? ` ayat (${r.ayat})` : ""}</strong>
                  {r.cuplikan ? <small>{r.cuplikan.trim()}…</small> : <small>Pasal tidak ditemukan</small>}
                </span>
                <IconChevronRight size={16} />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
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
  const toc = getToc();
  const reg = getRegulation();
  const pdf = hasPdf();
  const penjelasanParas = (article.penjelasan ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const cukupJelas = penjelasanParas.length === 1 && /^cukup jelas\.?$/i.test(penjelasanParas[0]);
  const citation = `Pasal ${article.nomor} Undang-Undang Nomor 1 Tahun 2023 tentang Kitab Undang-Undang Hukum Pidana`;

  const bookLabel = article.book_judul ? `Buku ${article.book_urutan} — ${bookSubtitle(article.book_judul)}` : null;
  const chapter = article.chapter_judul ? splitChapter(article.chapter_judul) : null;
  const sectionParts = article.section_judul ? article.section_judul.split(" › ") : [];
  const lokasi = [bookLabel, chapter?.num].filter(Boolean).join(" · ");

  // Track the current ayat so huruf/angka items inherit its anchor/highlight.
  let currentAyat: string | undefined;

  return (
    <div className="reader">
      <RecordView nomor={article.nomor} lokasi={lokasi} />
      <nav className="breadcrumb" aria-label="Lokasi pasal">
        <Link href="/" aria-label="Beranda"><IconHome size={15} /></Link>
        <IconChevronRight size={13} className="sep" />
        <Link href="/daftar-isi">Daftar Isi</Link>
        {article.book_judul && (
          <>
            <IconChevronRight size={13} className="sep" />
            <Link href={`/daftar-isi#buku-${article.book_id}`}>{bookLabel}</Link>
          </>
        )}
        {chapter && (
          <>
            <IconChevronRight size={13} className="sep" />
            <Link href={`/daftar-isi#bab-${article.chapter_id}`} title={article.chapter_judul ?? undefined} className="bc-long">
              {chapter.num}{chapter.title ? ` — ${chapter.title}` : ""}
            </Link>
          </>
        )}
        {sectionParts.map((p, i) => (
          <span key={i} className="bc-part">
            <IconChevronRight size={13} className="sep" />
            <span className="bc-long" title={p}>{p}</span>
          </span>
        ))}
        <IconChevronRight size={13} className="sep" />
        <span aria-current="page">Pasal {article.nomor}</span>
      </nav>

      <div className="reader-grid">
        <aside className="reader-left" aria-label="Navigasi daftar isi">
          <TocTree toc={toc} current={article.nomor} />
        </aside>

        <article className="article-card card" aria-labelledby="judul-pasal">
          <div className="article-head">
            <div>
              <p className="eyebrow">Kitab Undang-Undang Hukum Pidana</p>
              <h1 id="judul-pasal">Pasal {article.nomor}</h1>
              {article.judul && <p className="article-title">{article.judul}</p>}
            </div>
            <div className="article-tools">
              <form action={toggleBookmark.bind(null, article.nomor, isSaved)} id="form-simpan">
                <button
                  type="submit"
                  className={`icon-btn${isSaved ? " is-on" : ""}`}
                  aria-label={isSaved ? "Hapus dari tersimpan (s)" : "Simpan ke tersimpan (s)"}
                  title={isSaved ? "Hapus dari tersimpan (s)" : "Simpan ke tersimpan (s)"}
                >
                  {isSaved ? <IconBookmarkFilled /> : <IconBookmark />}
                </button>
              </form>
              <SaveShortcut formId="form-simpan" />
              <CopyCitation citation={citation} text={article.teks} />
              <CopyLink citation={citation} />
            </div>
          </div>

          <ArticleTabs hasPenjelasan={penjelasanParas.length > 0} />

          <div className="article-body" id="naskah">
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
                    className={`ayat${isAyat ? "" : " ayat-sub"}${highlight ? " highlight" : ""}${label ? "" : " ayat-plain"}`}
                  >
                    {label && <span className="ayat-num">{label}</span>}
                    <span className="ayat-body" dangerouslySetInnerHTML={{ __html: linkifyRefs(s.teks) }} />
                  </p>
                );
              })
            ) : (
              <p className="ayat ayat-plain">
                <span className="ayat-body" dangerouslySetInnerHTML={{ __html: linkifyRefs(article.teks) }} />
              </p>
            )}
          </div>

          {penjelasanParas.length > 0 ? (
            <section className="penjelasan" id="penjelasan" aria-labelledby="judul-penjelasan">
              <h2 id="judul-penjelasan">Penjelasan Pasal {article.nomor}</h2>
              {cukupJelas ? (
                <p className="pen-empty">Cukup jelas.</p>
              ) : (
                penjelasanParas.map((p, i) =>
                  PEN_LABEL.test(p) ? (
                    <p key={i} className="pen-label"><span>{p}</span></p>
                  ) : (
                    <p key={i} dangerouslySetInnerHTML={{ __html: linkifyRefs(p) }} />
                  ),
                )
              )}
            </section>
          ) : (
            <p className="pen-empty" id="penjelasan-kosong">Penjelasan resmi untuk pasal ini tidak tersedia dalam data.</p>
          )}
        </article>

        <aside className="reader-right" aria-label="Informasi pasal">
          {isSaved && (
            <section className="side-card card">
              <h2 className="panel-title"><IconBookmarkFilled size={17} /> Tersimpan</h2>
              <form action={saveNote.bind(null, article.nomor)}>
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
            </section>
          )}

          <RefList title="Dirujuk oleh" rows={refs.incoming} Icon={IconLink} />
          <RefList title="Merujuk ke" rows={refs.out} Icon={IconArrowRight} />

          <section className="side-card card">
            <h2 className="panel-title"><IconMap size={17} /> Lokasi</h2>
            <ul className="loc-list">
              {article.book_judul && <li>{prettyHeading(article.book_judul)}</li>}
              {article.chapter_judul && <li>{prettyHeading(article.chapter_judul)}</li>}
              {sectionParts.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </section>

          <section className="side-card card">
            <h2 className="panel-title"><IconDoc size={17} /> Sumber</h2>
            <p className="src-main">UU No. {reg?.nomor ?? "1"} Tahun {reg?.tahun ?? 2023}</p>
            <ul className="src-list">
              {reg?.tanggal_diundangkan && <li>Diundangkan {tanggalID(reg.tanggal_diundangkan)}</li>}
              {reg?.tanggal_berlaku && <li>Berlaku {tanggalID(reg.tanggal_berlaku)}</li>}
              <li>Naskah asli 2023 — belum memuat perubahan sesudahnya</li>
              {pdf && <li><a href={`/${PDF_FILE}`} target="_blank" rel="noopener">PDF resmi (salinan lokal)</a></li>}
            </ul>
          </section>
        </aside>
      </div>

      <nav className="reader-bar" aria-label="Pasal sebelum dan sesudah">
        {nav.prev ? (
          <Link href={`/pasal/${nav.prev.nomor}`} rel="prev" className="btn-outline">
            <IconArrowLeft size={17} /> <span>Pasal {nav.prev.nomor}</span>
          </Link>
        ) : <span className="btn-outline is-disabled" aria-hidden="true"><IconArrowLeft size={17} /> <span>Awal</span></span>}
        <ReadingControls />
        {nav.next ? (
          <Link href={`/pasal/${nav.next.nomor}`} rel="next" className="btn btn-icon">
            <span>Pasal {nav.next.nomor}</span> <IconArrowRight size={17} />
          </Link>
        ) : <span className="btn-outline is-disabled" aria-hidden="true"><span>Akhir</span> <IconArrowRight size={17} /></span>}
      </nav>
    </div>
  );
}
