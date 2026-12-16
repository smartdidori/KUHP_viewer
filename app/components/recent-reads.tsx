"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconBookmark, IconClock } from "./icons";

/**
 * "Terakhir Dibaca" — kept only in this browser's localStorage (never sent
 * anywhere, never stored in the database), so it can be cleared at any time.
 */
const KEY = "kuhp-terakhir";
const MAX = 12;

type Entry = { nomor: number; lokasi: string; t: number };

function read(): Entry[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((e) => Number.isInteger(e?.nomor)) : [];
  } catch {
    return [];
  }
}

/** Records the article being viewed. Renders nothing. */
export function RecordView({ nomor, lokasi }: { nomor: number; lokasi: string }) {
  useEffect(() => {
    try {
      const list = [{ nomor, lokasi, t: Date.now() }, ...read().filter((e) => e.nomor !== nomor)].slice(0, MAX);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch { /* storage full or disabled: ignore */ }
  }, [nomor, lokasi]);
  return null;
}

/** Shows recently read articles; hidden entirely when there are none. */
export default function RecentReads({ limit = 3 }: { limit?: number }) {
  const [items, setItems] = useState<Entry[] | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => setItems(read()), []);

  if (!items || items.length === 0) return null;
  const shown = all ? items : items.slice(0, limit);

  return (
    <section className="recent card" aria-labelledby="judul-terakhir">
      <div className="recent-head">
        <h2 id="judul-terakhir"><IconClock size={17} /> Terakhir Dibaca</h2>
        <div className="recent-actions">
          {items.length > limit && (
            <button type="button" className="link-btn" onClick={() => setAll(!all)} aria-expanded={all}>
              {all ? "Ringkas" : `Lihat Semua (${items.length})`}
            </button>
          )}
          <button
            type="button"
            className="link-btn muted"
            onClick={() => { localStorage.removeItem(KEY); setItems([]); }}
          >
            Hapus riwayat
          </button>
        </div>
      </div>
      <ul className="recent-list">
        {shown.map((e) => (
          <li key={e.nomor}>
            <Link href={`/pasal/${e.nomor}`} className="recent-item">
              <IconBookmark size={18} />
              <span>
                <strong>Pasal {e.nomor}</strong>
                <small>{e.lokasi}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
