import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { hasPdf, PDF_FILE } from "@/lib/source";
import KeyboardShortcuts from "./components/keyboard-shortcuts";
import ThemeToggle from "./components/theme-toggle";
import { initScript } from "@/lib/init-script";
import AppNav from "./components/app-nav";
import { IconScale } from "./components/icons";

export const metadata: Metadata = {
  title: "Pencarian KUHP — UU No. 1 Tahun 2023",
  description:
    "Cari dan telusuri pasal-pasal Kitab Undang-Undang Hukum Pidana (UU No. 1 Tahun 2023).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body>
        <a href="#konten" className="skip-link">Lompat ke konten</a>
        <KeyboardShortcuts />
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand" aria-label="KUHP 2023 Legal Explorer — Beranda">
              <IconScale size={30} className="brand-icon" />
              <span className="brand-text">
                <span className="brand-name">KUHP <b>2023</b></span>
                <span className="brand-sub">Legal Explorer</span>
              </span>
            </Link>
            <AppNav />
            <ThemeToggle />
          </div>
        </header>
        <main id="konten">
          <div className="container">{children}</div>
        </main>
        <footer>
          <div className="container">
            <span>
              Sumber: UU No. 1 Tahun 2023 (KUHP). Alat bantu baca — bukan nasihat hukum.
            </span>
            <span>
              {hasPdf() && (
                <>
                  <a href={`/${PDF_FILE}`} target="_blank" rel="noopener">PDF resmi UU 1/2023</a>
                  {" · "}
                </>
              )}
              Data lokal · offline
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
