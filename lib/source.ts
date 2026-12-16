import fs from "node:fs";
import path from "node:path";
import { db } from "@/db/client";

/** The official PDF ships in public/ only in the packaged build (not in git). */
export const PDF_FILE = "UU-1-2023-KUHP.pdf";
export const hasPdf = () => fs.existsSync(path.join(process.cwd(), "public", PDF_FILE));

export type Regulation = {
  judul: string;
  nomor: string;
  tahun: number;
  tanggal_diundangkan: string | null;
  tanggal_berlaku: string | null;
  status: string;
  sumber_url: string | null;
  checksum: string | null;
};

/** Source metadata recorded by the ingest pipeline (never invented in the UI). */
export function getRegulation(): Regulation | undefined {
  return db()
    .prepare(`SELECT judul, nomor, tahun, tanggal_diundangkan, tanggal_berlaku, status, sumber_url, checksum FROM regulations LIMIT 1`)
    .get() as Regulation | undefined;
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** "2026-01-02" → "2 Januari 2026" */
export function tanggalID(iso: string | null | undefined): string | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${Number(m[3])} ${BULAN[Number(m[2]) - 1]} ${m[1]}`;
}
