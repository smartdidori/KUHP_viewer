import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

const DB_PATH = path.join(process.cwd(), "data", "kuhp.db");

let _db: DatabaseSync | null = null;

function openDb(): DatabaseSync {
  if (_db) return _db;
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(
      `Database tidak ditemukan di ${DB_PATH}. Jalankan "npm run pipeline" terlebih dahulu.`,
    );
  }
  // Writable so bookmarks/history work locally. Single-user local app.
  _db = new DatabaseSync(DB_PATH);
  _db.exec("PRAGMA journal_mode = WAL;");
  _db.exec("PRAGMA foreign_keys = ON;");
  return _db;
}

export function db(): DatabaseSync {
  return openDb();
}

export function getDbPath() {
  return DB_PATH;
}

export function openWritableDb(): DatabaseSync {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const conn = new DatabaseSync(DB_PATH);
  conn.exec("PRAGMA journal_mode = WAL;");
  conn.exec("PRAGMA foreign_keys = ON;");
  return conn;
}

