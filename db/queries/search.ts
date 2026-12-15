import { db } from "../client";
import { parseQuery } from "@/lib/parse-query";
import type { SearchHit, Article, Book, Chapter } from "../schema";

export type SearchResult = {
  query: string;
  kind: "article" | "range" | "text" | "empty";
  hits: SearchHit[];
  total: number;
  tookMs: number;
  direct?: Article & { book_judul: string | null; chapter_judul: string | null };
  ayat?: number;
};

export function searchArticles(
  q: string,
  opts: { bookId?: number; chapterId?: number; bodyOnly?: boolean; sort?: "relevansi" | "nomor"; limit?: number; offset?: number } = {},
): SearchResult {
  const t0 = performance.now();
  const parsed = parseQuery(q);
  const limit = Math.min(Math.max(opts.limit ?? 30, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);

  if (parsed.kind === "empty") {
    return { query: q, kind: "empty", hits: [], total: 0, tookMs: 0 };
  }

  const conn = db();

  // Direct article number lookup
  if (parsed.kind === "article") {
    const direct = conn
      .prepare(
        `SELECT a.*, b.judul AS book_judul, c.judul AS chapter_judul
         FROM articles a
         LEFT JOIN books b ON b.id = a.book_id
         LEFT JOIN chapters c ON c.id = a.chapter_id
         WHERE a.nomor = ? LIMIT 1`,
      )
      .get(parsed.nomor) as (Article & { book_judul: string | null; chapter_judul: string | null }) | undefined;

    return {
      query: q,
      kind: "article",
      ayat: parsed.ayat,
      hits: [],
      total: direct ? 1 : 0,
      tookMs: Math.round((performance.now() - t0) * 10) / 10,
      direct,
    };
  }

  if (parsed.kind === "range") {
    const rows = conn
      .prepare(
        `SELECT a.id, a.nomor, a.nomor_label, a.judul, a.teks, a.penjelasan,
                b.judul AS book_judul, c.judul AS chapter_judul,
                substr(a.teks, 1, 220) AS snippet, 0.0 as rank
         FROM articles a
         LEFT JOIN books b ON b.id = a.book_id
         LEFT JOIN chapters c ON c.id = a.chapter_id
         WHERE a.nomor BETWEEN ? AND ?
         ORDER BY a.nomor
         LIMIT ? OFFSET ?`,
      )
      .all(parsed.from, parsed.to, limit, offset) as SearchHit[];
    const count = conn
      .prepare(`SELECT COUNT(*) as n FROM articles WHERE nomor BETWEEN ? AND ?`)
      .get(parsed.from, parsed.to) as { n: number };
    return {
      query: q,
      kind: "range",
      hits: rows,
      total: count.n,
      tookMs: Math.round((performance.now() - t0) * 10) / 10,
    };
  }

  // Full-text search. FTS columns: 0 nomor_label, 1 judul, 2 konteks, 3 teks, 4 penjelasan.
  const match = opts.bodyOnly ? `{nomor_label judul konteks teks} : (${parsed.fts})` : parsed.fts;
  const whereExtra: string[] = [];
  const filterParams: (string | number)[] = [];
  if (opts.bookId) { whereExtra.push("a.book_id = ?"); filterParams.push(opts.bookId); }
  if (opts.chapterId) { whereExtra.push("a.chapter_id = ?"); filterParams.push(opts.chapterId); }
  const extra = whereExtra.length ? " AND " + whereExtra.join(" AND ") : "";

  const sql = `
    SELECT a.id, a.nomor, a.nomor_label, a.judul, a.teks, a.penjelasan,
           b.judul AS book_judul, c.judul AS chapter_judul,
           snippet(articles_fts, 3, '<b>', '</b>', ' … ', 30) AS snippet,
           snippet(articles_fts, 4, '<b>', '</b>', ' … ', 30) AS snippet_pen,
           bm25(articles_fts, 6.0, 2.5, 3.0, 1.0, 0.7) AS rank
    FROM articles_fts
    JOIN articles a ON a.id = articles_fts.rowid
    LEFT JOIN books b ON b.id = a.book_id
    LEFT JOIN chapters c ON c.id = a.chapter_id
    WHERE articles_fts MATCH ? ${extra}
    ORDER BY ${opts.sort === "nomor" ? "a.nomor" : "rank, a.nomor"}
    LIMIT ? OFFSET ?`;

  let hits: SearchHit[] = [];
  let total = 0;
  try {
    const rows = conn.prepare(sql).all(match, ...filterParams, limit, offset) as Array<SearchHit & { snippet_pen: string }>;
    hits = rows.map(({ snippet_pen, ...h }) => {
      const inBody = h.snippet.includes("<b>");
      const inPen = snippet_pen.includes("<b>") && !opts.bodyOnly;
      return {
        ...h,
        in_body: inBody ? 1 : 0,
        snippet: inBody || !inPen ? h.snippet : snippet_pen,
        snippet_pen: inBody && inPen ? snippet_pen : null,
      };
    });
    total = (conn
      .prepare(`SELECT COUNT(*) AS n FROM articles_fts JOIN articles a ON a.id = articles_fts.rowid WHERE articles_fts MATCH ? ${extra}`)
      .get(match, ...filterParams) as { n: number }).n;
  } catch {
    // Malformed FTS query — fall back to a plain substring search.
    const like = `%${q.replace(/[%_"]/g, "").trim()}%`;
    const penClause = opts.bodyOnly ? "" : " OR a.penjelasan LIKE ?";
    const likeParams = opts.bodyOnly ? [like] : [like, like];
    hits = (conn
      .prepare(
        `SELECT a.id, a.nomor, a.nomor_label, a.judul, a.teks, a.penjelasan,
                b.judul AS book_judul, c.judul AS chapter_judul,
                substr(a.teks, 1, 220) AS snippet, 0.0 AS rank, 1 AS in_body
         FROM articles a
         LEFT JOIN books b ON b.id = a.book_id
         LEFT JOIN chapters c ON c.id = a.chapter_id
         WHERE (a.teks LIKE ?${penClause}) ${extra}
         ORDER BY a.nomor LIMIT ? OFFSET ?`,
      )
      .all(...likeParams, ...filterParams, limit, offset) as SearchHit[]);
    total = (conn
      .prepare(`SELECT COUNT(*) AS n FROM articles a WHERE (a.teks LIKE ?${penClause}) ${extra}`)
      .get(...likeParams, ...filterParams) as { n: number }).n;
  }

  return {
    query: q,
    kind: "text",
    hits,
    total,
    tookMs: Math.round((performance.now() - t0) * 10) / 10,
  };
}

export function getBooks(): (Book & { count: number })[] {
  return db()
    .prepare(
      `SELECT b.*, COUNT(a.id) as count
       FROM books b LEFT JOIN articles a ON a.book_id = b.id
       GROUP BY b.id ORDER BY b.urutan`,
    )
    .all() as (Book & { count: number })[];
}

export function getChapters(bookId: number): (Chapter & { count: number })[] {
  return db()
    .prepare(
      `SELECT c.*, COUNT(a.id) as count
       FROM chapters c LEFT JOIN articles a ON a.chapter_id = c.id
       WHERE c.book_id = ?
       GROUP BY c.id ORDER BY c.urutan`,
    )
    .all(bookId) as (Chapter & { count: number })[];
}

export function getAllChapters(): (Chapter & { book_urutan: number })[] {
  return db()
    .prepare(`SELECT c.*, b.urutan AS book_urutan FROM chapters c JOIN books b ON b.id = c.book_id ORDER BY b.urutan, c.urutan`)
    .all() as (Chapter & { book_urutan: number })[];
}
