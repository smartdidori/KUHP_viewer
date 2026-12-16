"use client";

import { useEffect, useState } from "react";
import { IconDoc, IconInfo } from "./icons";

/**
 * Naskah / Penjelasan switcher. Both parts stay in the page (readable,
 * printable, searchable); the control jumps between them and marks the part
 * currently on screen.
 */
export default function ArticleTabs({ hasPenjelasan }: { hasPenjelasan: boolean }) {
  const [active, setActive] = useState<"naskah" | "penjelasan">("naskah");

  useEffect(() => {
    const pen = document.getElementById("penjelasan");
    if (!pen) return;
    const update = () =>
      setActive(pen.getBoundingClientRect().top < window.innerHeight * 0.45 ? "penjelasan" : "naskah");
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <nav className="tabs" aria-label="Bagian pasal">
      <a href="#naskah" className="tab" aria-current={active === "naskah" ? "true" : undefined}>
        <IconDoc size={17} /> Naskah
      </a>
      {hasPenjelasan ? (
        <a href="#penjelasan" className="tab" aria-current={active === "penjelasan" ? "true" : undefined}>
          <IconInfo size={17} /> Penjelasan
        </a>
      ) : (
        <span className="tab tab-disabled" title="Tidak ada penjelasan untuk pasal ini">
          <IconInfo size={17} /> Penjelasan <small>(tidak ada)</small>
        </span>
      )}
    </nav>
  );
}
