"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBookmark, IconHome, IconList, IconSearch } from "./icons";

const ITEMS = [
  { href: "/", label: "Beranda", Icon: IconHome, match: (p: string) => p === "/" },
  { href: "/daftar-isi", label: "Daftar Isi", Icon: IconList, match: (p: string) => p.startsWith("/daftar-isi") || p.startsWith("/pasal") },
  { href: "/cari", label: "Cari", Icon: IconSearch, match: (p: string) => p.startsWith("/cari") },
  { href: "/tersimpan", label: "Tersimpan", Icon: IconBookmark, match: (p: string) => p.startsWith("/tersimpan") },
];

/** Main navigation with the current section marked (aria-current). */
export default function AppNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="nav" aria-label="Navigasi utama">
      {ITEMS.map(({ href, label, Icon, match }) => {
        const active = match(pathname);
        return (
          <Link key={href} href={href} className="nav-link" aria-current={active ? "page" : undefined}>
            <Icon size={17} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
