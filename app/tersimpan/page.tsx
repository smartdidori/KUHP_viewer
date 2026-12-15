import { getBookmarks, getRecentHistory } from "@/db/queries/user";
import { deleteBookmark, saveNote } from "@/app/actions";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function TersimpanPage() {
  let bookmarks: ReturnType<typeof getBookmarks> = [];
  let history: ReturnType<typeof getRecentHistory> = [];
  let err: string | null = null;
  try {
    bookmarks = getBookmarks();
    history = getRecentHistory();
  } catch (e: any) {
    err = e?.message || String(e);
  }

  return (
    <>
      <div className="results-header">
        <p className="eyebrow">Ruang pribadi</p>
        <h1>Pasal Tersimpan</h1>
        <p className="meta">{bookmarks.length} pasal disimpan · data tersimpan lokal di perangkat ini</p>
      </div>

      {err && <div className="note"><strong>Galat:</strong> {err}</div>}

      {!err && bookmarks.length === 0 && (
        <p className="empty">
          Belum ada pasal tersimpan. Buka sebuah pasal lalu klik <strong>Simpan ke tersimpan</strong>.
        </p>
      )}

      <ul className="saved-list">
        {bookmarks.map((b) => (
          <li key={b.id} className="saved-card">
            <div className="saved-head">
              <Link href={`/pasal/${b.nomor}`} className="saved-title">Pasal {b.nomor_label}</Link>
              <form action={deleteBookmark.bind(null, b.nomor)}>
                <button type="submit" className="btn btn-ghost">Hapus</button>
              </form>
            </div>
            <p className="result-snippet">{b.teks.slice(0, 220)}{b.teks.length > 220 ? "…" : ""}</p>
            <form action={saveNote.bind(null, b.nomor)} className="saved-note-form">
              <label className="note-label" htmlFor={`catatan-${b.id}`}>Catatan</label>
              <textarea
                id={`catatan-${b.id}`}
                name="catatan"
                className="note-input"
                rows={3}
                defaultValue={b.catatan ?? ""}
                placeholder="Tulis catatan..."
              />
              <button type="submit" className="btn btn-secondary">Simpan catatan</button>
            </form>
          </li>
        ))}
      </ul>

      {history.length > 0 && (
        <section className="history-section">
          <h2 className="section-title">Riwayat pencarian</h2>
          <ul className="history-list">
            {history.map((h, i) => (
              <li key={i}>
                <Link href={`/cari?q=${encodeURIComponent(h.kueri)}`}>{h.kueri}</Link>
                <span className="meta"> · {h.jumlah_hasil} hasil</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
