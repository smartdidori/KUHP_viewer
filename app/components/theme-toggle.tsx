"use client";

import { useEffect, useState } from "react";
import { IconMoon, IconSettings } from "./icons";

type Theme = "light" | "dark" | "system";
const LABEL: Record<Theme, string> = { system: "Tema: sistem", light: "Tema: terang", dark: "Tema: gelap" };
const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    const t = localStorage.getItem("kuhp-theme");
    if (t === "light" || t === "dark") setTheme(t);
  }, []);

  function cycle() {
    const next = NEXT[theme];
    setTheme(next);
    if (next === "system") {
      localStorage.removeItem("kuhp-theme");
      delete document.documentElement.dataset.theme;
    } else {
      localStorage.setItem("kuhp-theme", next);
      document.documentElement.dataset.theme = next;
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={cycle} aria-label={`${LABEL[theme]}. Klik untuk mengganti.`} title="Tema: sistem → terang → gelap">
      {theme === "dark" ? <IconMoon size={17} /> : theme === "light" ? <span aria-hidden="true">☀</span> : <IconSettings size={17} />}
      <span>{theme === "dark" ? "Gelap" : theme === "light" ? "Terang" : "Sistem"}</span>
    </button>
  );
}
