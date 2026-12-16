"use client";

import { useEffect, useState } from "react";
import { IconCopy, IconShare } from "./icons";

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Fallback for non-secure contexts (e.g. LAN access over http).
    const ta = document.createElement("textarea");
    ta.value = value;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function useStatus() {
  const [status, setStatus] = useState<string | null>(null);
  const flash = (ok: boolean, msg = "Tersalin") => {
    setStatus(ok ? msg : "Gagal menyalin");
    setTimeout(() => setStatus(null), 2000);
  };
  return [status, flash] as const;
}

/** Copies "citation + article text". Icon button in the article toolbar; key "c". */
export default function CopyCitation({ citation, text }: { citation: string; text: string }) {
  const [status, flash] = useStatus();

  async function copy() {
    flash(await copyText(`${citation}\n\n${text}`));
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
      <button type="button" className="icon-btn" onClick={copy} aria-label="Salin kutipan (c)" title="Salin kutipan (c)">
        <IconCopy />
      </button>
      <span className="copy-status" role="status" aria-live="polite">{status}</span>
    </>
  );
}

/** Copies a citation line plus the local link to this article. */
export function CopyLink({ citation }: { citation: string }) {
  const [status, flash] = useStatus();
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        aria-label="Salin tautan pasal"
        title="Salin tautan pasal"
        onClick={async () => flash(await copyText(`${citation}\n${window.location.href.split("#")[0]}`), "Tautan tersalin")}
      >
        <IconShare />
      </button>
      <span className="copy-status" role="status" aria-live="polite">{status}</span>
    </>
  );
}
