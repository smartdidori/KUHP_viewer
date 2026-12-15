// Shared types for the KUHP app (no ORM — plain node:sqlite).

export type Segment = {
  jenis: "ayat" | "huruf" | "angka" | "penjelasan";
  nomor?: string; // "1", "a", "1)", etc.
  teks: string;
};

export type Regulation = {
  id: number;
  kode: string;
  judul: string;
  nomor: string;
  tahun: number;
  tanggal_diundangkan: string | null;
  tanggal_berlaku: string | null;
  status: string;
  sumber_url: string | null;
  checksum: string | null;
};

export type Book = { id: number; regulation_id: number; urutan: number; judul: string };
export type Chapter = { id: number; book_id: number; urutan: number; judul: string };
export type Section = { id: number; chapter_id: number; urutan: number; judul: string };

export type Article = {
  id: number;
  regulation_id: number;
  book_id: number | null;
  chapter_id: number | null;
  section_id: number | null;
  nomor: number;
  nomor_label: string;
  judul: string | null;
  teks: string;
  segmen: string; // JSON
  penjelasan: string | null;
  jumlah_ayat: number;
  rezim: string;
  konteks: string; // Bab/Bagian titles, indexed for search
};

export type ArticleRow = Omit<Article, "segmen"> & { segmen: Segment[] };

export type Bookmark = {
  id: number;
  article_id: number;
  catatan: string | null;
  created_at: string;
};

export type SearchHit = {
  id: number;
  nomor: number;
  nomor_label: string;
  judul: string | null;
  teks: string;
  penjelasan: string | null;
  book_judul: string | null;
  chapter_judul: string | null;
  snippet: string;
  rank: number;
  snippet_pen?: string | null; // second snippet from penjelasan when both match
  in_body: number; // 1 if the match is in the article body, 0 if only in penjelasan/konteks
};

export const DDL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS regulations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT NOT NULL UNIQUE,
  judul TEXT NOT NULL,
  nomor TEXT NOT NULL,
  tahun INTEGER NOT NULL,
  tanggal_diundangkan TEXT,
  tanggal_berlaku TEXT,
  status TEXT NOT NULL DEFAULT 'berlaku',
  sumber_url TEXT,
  checksum TEXT
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id INTEGER NOT NULL REFERENCES regulations(id),
  urutan INTEGER NOT NULL,
  judul TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL REFERENCES books(id),
  urutan INTEGER NOT NULL,
  judul TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS chapters_book_idx ON chapters(book_id);

CREATE TABLE IF NOT EXISTS sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id INTEGER NOT NULL REFERENCES chapters(id),
  urutan INTEGER NOT NULL,
  judul TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sections_chapter_idx ON sections(chapter_id);

CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  regulation_id INTEGER NOT NULL REFERENCES regulations(id),
  book_id INTEGER REFERENCES books(id),
  chapter_id INTEGER REFERENCES chapters(id),
  section_id INTEGER REFERENCES sections(id),
  nomor INTEGER NOT NULL,
  nomor_label TEXT NOT NULL,
  judul TEXT,
  teks TEXT NOT NULL,
  segmen TEXT NOT NULL,
  penjelasan TEXT,
  jumlah_ayat INTEGER NOT NULL DEFAULT 0,
  rezim TEXT NOT NULL DEFAULT 'baru',
  konteks TEXT NOT NULL DEFAULT '',
  UNIQUE(regulation_id, nomor)
);
CREATE INDEX IF NOT EXISTS articles_book_idx ON articles(book_id);
CREATE INDEX IF NOT EXISTS articles_chapter_idx ON articles(chapter_id);
CREATE INDEX IF NOT EXISTS articles_nomor_idx ON articles(nomor);

CREATE TABLE IF NOT EXISTS article_refs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_article_id INTEGER NOT NULL REFERENCES articles(id),
  to_nomor INTEGER NOT NULL,
  to_ayat INTEGER,
  konteks TEXT
);
CREATE INDEX IF NOT EXISTS article_refs_from_idx ON article_refs(from_article_id);
CREATE INDEX IF NOT EXISTS article_refs_to_idx ON article_refs(to_nomor);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL UNIQUE REFERENCES articles(id),
  catatan TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS search_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kueri TEXT NOT NULL,
  jumlah_hasil INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`;

export const FTS_DDL = `
DROP TABLE IF EXISTS articles_fts;
CREATE VIRTUAL TABLE articles_fts USING fts5(
  nomor_label,
  judul,
  konteks,
  teks,
  penjelasan,
  content='articles',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);
`;

export const FTS_TRIGGERS = `
DROP TRIGGER IF EXISTS articles_ai;
DROP TRIGGER IF EXISTS articles_ad;
DROP TRIGGER IF EXISTS articles_au;

CREATE TRIGGER articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(rowid, nomor_label, judul, konteks, teks, penjelasan)
  VALUES (new.id, new.nomor_label, coalesce(new.judul,''), new.konteks, new.teks, coalesce(new.penjelasan,''));
END;

CREATE TRIGGER articles_ad AFTER DELETE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, nomor_label, judul, konteks, teks, penjelasan)
  VALUES ('delete', old.id, old.nomor_label, coalesce(old.judul,''), old.konteks, old.teks, coalesce(old.penjelasan,''));
END;

CREATE TRIGGER articles_au AFTER UPDATE ON articles BEGIN
  INSERT INTO articles_fts(articles_fts, rowid, nomor_label, judul, konteks, teks, penjelasan)
  VALUES ('delete', old.id, old.nomor_label, coalesce(old.judul,''), old.konteks, old.teks, coalesce(old.penjelasan,''));
  INSERT INTO articles_fts(rowid, nomor_label, judul, konteks, teks, penjelasan)
  VALUES (new.id, new.nomor_label, coalesce(new.judul,''), new.konteks, new.teks, coalesce(new.penjelasan,''));
END;
`;
