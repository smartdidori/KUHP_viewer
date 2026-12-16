"use client";

import { useEffect, useRef, useState } from "react";
import { IconSearch } from "./icons";

const chapters = () => Array.from(document.querySelectorAll<HTMLDetailsElement>("details.toc-chapter"));

/**
 * Filters the table of contents by chapter/section/article title or article
 * number, opens matching chapters, and restores the previous open state when
 * the filter is cleared. Also: expand/collapse all, and open the chapter named
 * in the URL hash (#bab-N).
 */
export default function TocFilter() {
  const [value, setValue] = useState("");
  const saved = useRef<Map<string, boolean> | null>(null);

  useEffect(() => {
    function openFromHash() {
      const el = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
      if (el instanceof HTMLDetailsElement) el.open = true;
      document.querySelectorAll(".toc-nav [aria-current]").forEach((a) => a.removeAttribute("aria-current"));
      document.querySelector(`.toc-nav a[href="${location.hash}"]`)?.setAttribute("aria-current", "location");
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  function apply(v: string) {
    setValue(v);
    const q = v.trim().toLowerCase();
    const num = /^\d+$/.test(q) ? Number(q) : null;

    if (q && !saved.current) saved.current = new Map(chapters().map((d) => [d.id, d.open]));
    let shown = 0;
    chapters().forEach((ch) => {
      const title = (ch.dataset.title ?? "").toLowerCase();
      const lo = Number(ch.dataset.lo), hi = Number(ch.dataset.hi);
      const match = !q || title.includes(q) || (num !== null && num >= lo && num <= hi);
      ch.hidden = !match;
      document.querySelectorAll<HTMLElement>(`.toc-nav li[data-bab="${ch.dataset.bab}"]`).forEach((li) => (li.hidden = !match));
      if (match) shown++;
      if (q && match) ch.open = true;
    });
    document.querySelectorAll<HTMLElement>(".toc-book").forEach((b) => {
      b.hidden = Boolean(q) && !b.querySelector(".toc-chapter:not([hidden])");
      document.querySelectorAll<HTMLElement>(`.toc-nav li[data-buku="${b.id.replace("buku-", "")}"]`).forEach((li) => (li.hidden = b.hidden));
    });
    if (!q && saved.current) {
      const prev = saved.current;
      chapters().forEach((d) => (d.open = prev.get(d.id) ?? false));
      saved.current = null;
    }
    const status = document.getElementById("toc-status");
    if (status) status.textContent = q ? `${shown} bab cocok` : "";
  }

  const setAll = (open: boolean) => chapters().forEach((d) => { if (!d.hidden) d.open = open; });

  return (
    <div className="toc-tools">
      <div className="search-field small">
        <IconSearch size={16} className="search-icon" />
        <label htmlFor="toc-filter" className="sr-only">Saring daftar isi</label>
        <input
          id="toc-filter"
          className="toc-filter"
          type="search"
          placeholder="Saring bab, bagian, atau nomor pasal…"
          value={value}
          onChange={(e) => apply(e.target.value)}
          autoComplete="off"
        />
      </div>
      <button type="button" className="btn-ghost" onClick={() => setAll(true)}>Buka semua</button>
      <button type="button" className="btn-ghost" onClick={() => setAll(false)}>Tutup semua</button>
    </div>
  );
}
