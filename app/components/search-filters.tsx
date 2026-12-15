"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

type Opt = { id: number; label: string };

export default function SearchFilters({
  books,
  chapters,
}: {
  books: Opt[];
  chapters: (Opt & { bookId: number })[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  // Local state mirrors the URL so controls respond instantly while results load.
  const fromUrl = () => ({
    buku: params.get("buku") ?? "",
    bab: params.get("bab") ?? "",
    bodyOnly: params.get("penjelasan") === "0",
    urut: params.get("urut") ?? "relevansi",
  });
  const [state, setState] = useState(fromUrl);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setState(fromUrl()), [params]);
  const { buku, bab, bodyOnly, urut } = state;

  function update(changes: Record<string, string | null>) {
    setState((s) => ({
      buku: "buku" in changes ? changes.buku ?? "" : s.buku,
      bab: "bab" in changes ? changes.bab ?? "" : s.bab,
      bodyOnly: "penjelasan" in changes ? changes.penjelasan === "0" : s.bodyOnly,
      urut: "urut" in changes ? changes.urut ?? "relevansi" : s.urut,
    }));
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    next.delete("hal");
    // Client-side navigation: results update without a full page reload.
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  }

  const visibleChapters = buku ? chapters.filter((c) => String(c.bookId) === buku) : chapters;

  return (
    <div className="filters" aria-busy={pending}>
      <label>
        Buku
        <select value={buku} onChange={(e) => update({ buku: e.target.value, bab: null })}>
          <option value="">Semua</option>
          {books.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
      </label>
      <label>
        Bab
        <select value={bab} onChange={(e) => update({ bab: e.target.value })}>
          <option value="">Semua</option>
          {visibleChapters.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={!bodyOnly}
          onChange={(e) => update({ penjelasan: e.target.checked ? null : "0" })}
        />
        termasuk penjelasan
      </label>
      <label>
        Urutkan
        <select value={urut} onChange={(e) => update({ urut: e.target.value === "relevansi" ? null : e.target.value })}>
          <option value="relevansi">Relevansi</option>
          <option value="nomor">Nomor pasal</option>
        </select>
      </label>
      {pending && <span role="status">Memuat…</span>}
    </div>
  );
}
