"use client";

import { useEffect, useState } from "react";
import { IconMoon } from "./icons";

const SIZES = ["sm", "md", "lg", "xl"] as const;
type Size = (typeof SIZES)[number];
const SIZE_LABEL: Record<Size, string> = { sm: "kecil", md: "normal", lg: "besar", xl: "sangat besar" };

function applySize(s: Size) {
  const d = document.documentElement;
  if (s === "md") { delete d.dataset.font; localStorage.removeItem("kuhp-font"); }
  else { d.dataset.font = s; localStorage.setItem("kuhp-font", s); }
}

/** Text size (A− A A+) and reading mode, stored locally. */
export default function ReadingControls() {
  const [size, setSize] = useState<Size>("md");
  const [baca, setBaca] = useState(false);

  useEffect(() => {
    const f = localStorage.getItem("kuhp-font") as Size | null;
    if (f && SIZES.includes(f)) setSize(f);
    setBaca(localStorage.getItem("kuhp-baca") === "1");
  }, []);

  function step(delta: number) {
    const i = Math.min(Math.max(SIZES.indexOf(size) + delta, 0), SIZES.length - 1);
    const next = delta === 0 ? "md" : SIZES[i];
    setSize(next);
    applySize(next);
  }

  function toggleBaca() {
    const next = !baca;
    setBaca(next);
    const d = document.documentElement;
    if (next) { d.dataset.baca = "1"; localStorage.setItem("kuhp-baca", "1"); }
    else { delete d.dataset.baca; localStorage.removeItem("kuhp-baca"); }
  }

  return (
    <div className="reading-controls">
      <div className="size-group" role="group" aria-label={`Ukuran teks: ${SIZE_LABEL[size]}`}>
        <span className="size-label" aria-hidden="true">Ukuran Teks</span>
        <button type="button" className="size-btn" onClick={() => step(-1)} disabled={size === "sm"} aria-label="Perkecil teks">A−</button>
        <button type="button" className="size-btn" onClick={() => step(0)} aria-pressed={size === "md"} aria-label="Ukuran teks normal">A</button>
        <button type="button" className="size-btn" onClick={() => step(1)} disabled={size === "xl"} aria-label="Perbesar teks">A+</button>
      </div>
      <button type="button" className="mode-btn" onClick={toggleBaca} aria-pressed={baca}>
        <IconMoon size={16} /> {baca ? "Keluar Mode Baca" : "Mode Baca"}
      </button>
    </div>
  );
}
