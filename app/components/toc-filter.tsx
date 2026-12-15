"use client";

import { useState } from "react";

/** Filters the rendered table of contents by chapter/section title or article number. */
export default function TocFilter() {
  const [value, setValue] = useState("");

  function apply(v: string) {
    setValue(v);
    const q = v.trim().toLowerCase();
    const num = /^\d+$/.test(q) ? Number(q) : null;
    let shown = 0;
    document.querySelectorAll<HTMLElement>(".toc-chapter").forEach((ch) => {
      const title = (ch.dataset.title ?? "").toLowerCase();
      const lo = Number(ch.dataset.lo), hi = Number(ch.dataset.hi);
      const match = !q || title.includes(q) || (num !== null && num >= lo && num <= hi);
      ch.hidden = !match;
      if (match) shown++;
    });
    document.querySelectorAll<HTMLElement>(".toc-book").forEach((b) => {
      b.hidden = Boolean(q) && !b.querySelector(".toc-chapter:not([hidden])");
    });
    const status = document.getElementById("toc-status");
    if (status) status.textContent = q ? `${shown} bab cocok` : "";
  }

  return (
    <>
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
      <span id="toc-status" className="meta" role="status" aria-live="polite" style={{ marginLeft: 10 }} />
    </>
  );
}
