import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import fs from "node:fs";
import path from "node:path";

// The official PDF ships in public/ only in the packaged build (not in git).
const PDF_FILE = "UU-1-2023-KUHP.pdf";
const hasPdf = () => fs.existsSync(path.join(process.cwd(), "public", PDF_FILE));
import KeyboardShortcuts from "./components/keyboard-shortcuts";
import ThemeToggle, { themeInitScript } from "./components/theme-toggle";

export const metadata: Metadata = {
  title: "Pencarian KUHP — UU No. 1 Tahun 2023",
  description:
    "Cari dan telusuri pasal-pasal Kitab Undang-Undang Hukum Pidana (UU No. 1 Tahun 2023).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a href="#konten" className="skip-link">Lompat ke konten</a>
        <KeyboardShortcuts />
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand">
              KUHP <span>2023</span>
            </Link>
            <div className="header-tools">
              <nav className="nav" aria-label="Navigasi utama">
                <Link href="/">Cari</Link>
                <Link href="/daftar-isi">Daftar Isi</Link>
                <Link href="/tersimpan">Tersimpan</Link>
              </nav>
              <ThemeToggle />
            </div>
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
