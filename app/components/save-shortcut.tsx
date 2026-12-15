"use client";

import { useEffect } from "react";

/** Press "s" to submit the bookmark form (plan §10.4). */
export default function SaveShortcut({ formId }: { formId: string }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable) return;
      if (e.key !== "s" || e.ctrlKey || e.metaKey || e.altKey) return;
      const form = document.getElementById(formId) as HTMLFormElement | null;
      if (form) { e.preventDefault(); form.requestSubmit(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [formId]);
  return null;
}
