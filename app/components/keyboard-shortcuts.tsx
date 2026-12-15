"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function KeyboardShortcuts() {
  const router = useRouter();
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target?.isContentEditable;
      const input = document.getElementById("q") as HTMLInputElement | null;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (input) input.focus();
        else router.push("/cari");
        return;
      }
      if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (input) input.focus();
        else router.push("/cari");
        return;
      }
      if (e.key === "Escape" && typing) { target?.blur(); return; }

      // j/k move between search results; Enter opens the focused one natively.
      if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "j" || e.key === "k")) {
        const cards = Array.from(document.querySelectorAll<HTMLAnchorElement>(".result-card"));
        if (!cards.length) return;
        e.preventDefault();
        const current = cards.findIndex((c) => c === document.activeElement);
        const next = e.key === "j"
          ? Math.min(current + 1, cards.length - 1)
          : Math.max(current === -1 ? 0 : current - 1, 0);
        cards[next].focus();
        cards[next].scrollIntoView({ block: "nearest" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}
