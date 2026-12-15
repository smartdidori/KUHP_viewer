"use server";

import { revalidatePath } from "next/cache";
import { addBookmark, removeBookmark, setNote, recordSearch } from "@/db/queries/user";

const valid = (nomor: number) => Number.isInteger(nomor) && nomor > 0;

// Re-render the pages that show bookmark state after every mutation.
function refresh(nomor: number) {
  revalidatePath(`/pasal/${nomor}`);
  revalidatePath("/tersimpan");
}

export async function toggleBookmark(nomor: number, currentlySaved: boolean) {
  if (!valid(nomor)) return;
  if (currentlySaved) removeBookmark(nomor);
  else addBookmark(nomor);
  refresh(nomor);
}

export async function saveNote(nomor: number, formData: FormData) {
  if (!valid(nomor)) return;
  setNote(nomor, String(formData.get("catatan") ?? "").slice(0, 10_000));
  refresh(nomor);
}

export async function deleteBookmark(nomor: number) {
  if (!valid(nomor)) return;
  removeBookmark(nomor);
  refresh(nomor);
}

export async function logSearch(kueri: string, jumlahHasil: number) {
  recordSearch(kueri, jumlahHasil);
}
