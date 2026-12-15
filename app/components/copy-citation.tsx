"use client";

import { useEffect, useState } from "react";

export default function CopyCitation({ citation, text }: { citation: string; text: string }) {
  const [status, setStatus] = useState<string | null>(null);

  async function copy() {
    const value = `${citation}\n\n${text}`;
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Tersalin");
    } catch {
      // Fallback for non-secure contexts (e.g. LAN access over http).
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      setStatus(ok ? "Tersalin" : "Gagal menyalin");
    }
    setTimeout(() => setStatus(null), 2000);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable) return;
      if (e.key === "c" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); void copy(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <button type="button" className="btn btn-secondary btn-full" onClick={copy}>
        Salin kutipan <kbd aria-hidden="true">c</kbd>
      </button>
      <span className="copy-status" role="status" aria-live="polite">{status}</span>
    </>
  );
}
