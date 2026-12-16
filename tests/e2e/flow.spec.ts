import { expect, test, type Page } from "@playwright/test";

// Marks the current document; survives client-side navigation, lost on a full reload.
const markDocument = (page: Page) => page.evaluate(() => ((window as unknown as { __mark: number }).__mark = 1));
// Wait until client components have hydrated (dev server compiles lazily).
const ready = async (page: Page, url: string) => {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
};
const isSameDocument = (page: Page) => page.evaluate(() => (window as unknown as { __mark?: number }).__mark === 1);

test("S1: nomor pasal dari beranda langsung membuka pasal", async ({ page }) => {
  await page.goto("/");
  await page.locator("#q").fill("362");
  await page.locator("#q").press("Enter");
  await expect(page).toHaveURL(/\/pasal\/362$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pasal 362");
});

test("S1: 'pasal 476 ayat 1' menyorot ayat (1)", async ({ page }) => {
  await page.goto("/cari?q=pasal%20476%20ayat%201");
  await expect(page).toHaveURL(/\/pasal\/476\?ayat=1/);
  await expect(page.locator("#ayat-1")).toHaveClass(/highlight/);
});

test("S2: pencarian konsep menampilkan cuplikan bersorot dan asal teks", async ({ page }) => {
  await page.goto("/cari?q=pencurian");
  const cards = page.locator(".result-card");
  await expect(cards.first()).toBeVisible();
  await expect(cards.first().locator("mark").first()).toBeVisible();
  await expect(cards.first().locator(".badge").first()).toHaveText(/Batang Tubuh|Penjelasan|Judul Bab/);
});

test("S3: frasa persis hanya mengembalikan frasa utuh", async ({ page }) => {
  await page.goto("/cari?q=%22tanpa%20hak%22");
  const marks = await page.locator(".result-card mark").allInnerTexts();
  expect(marks.length).toBeGreaterThan(0);
  for (const m of marks) expect(m.toLowerCase()).toMatch(/^tanpa\s+hak$/);
});

test("Filter Buku/Bab mengubah hasil tanpa memuat ulang halaman", async ({ page }) => {
  await ready(page, "/cari?q=pidana");
  const before = await page.locator(".meta[role=status]").innerText();
  await markDocument(page);
  await page.getByLabel("Buku").selectOption({ label: "Buku 2" });
  await expect(page).toHaveURL(/buku=2/);
  await expect(page.locator(".meta[role=status]")).not.toHaveText(before);
  for (const loc of await page.locator(".result-loc").allInnerTexts()) expect(loc).toMatch(/KEDUA/i);
  await page.getByLabel("termasuk penjelasan").uncheck();
  await expect(page).toHaveURL(/penjelasan=0/);
  expect(await isSameDocument(page)).toBe(true);
});

test("S4: daftar isi dapat disaring dan dibuka", async ({ page }) => {
  await ready(page, "/daftar-isi");
  await page.getByLabel("Saring daftar isi").fill("pencurian");
  await expect(page.locator(".toc-chapter:visible")).toHaveCount(1);
  await page.locator(".toc-chapter:visible a").first().click();
  await expect(page).toHaveURL(/\/pasal\/\d+/);
});

test("S5: rujukan antar-pasal dapat diklik", async ({ page }) => {
  await page.goto("/pasal/2");
  await page.locator(".article-body a.ref-link", { hasText: "Pasal 1 ayat (1)" }).first().click();
  await expect(page).toHaveURL(/\/pasal\/1\?ayat=1/);
  await expect(page.locator("#ayat-1")).toHaveClass(/highlight/);
});

test("S6: bookmark dan catatan bertahan setelah dimuat ulang", async ({ page, browser }) => {
  const nomor = 100;
  await page.goto(`/pasal/${nomor}`);
  const remove = page.getByRole("button", { name: /Hapus dari tersimpan/ });
  if (await remove.isVisible()) { await remove.click(); await expect(page.getByRole("button", { name: /Simpan ke tersimpan/ })).toBeVisible(); }

  await page.getByRole("button", { name: /Simpan ke tersimpan/ }).click();
  const note = `catatan uji ${Date.now()}`;
  await page.getByLabel("Catatan pribadi").fill(note);
  await page.getByRole("button", { name: "Simpan catatan" }).click();
  await page.waitForLoadState("networkidle");

  // A fresh browser context = no client state; data must come from disk.
  const ctx = await browser.newContext();
  const fresh = await ctx.newPage();
  await fresh.goto(`/pasal/${nomor}`);
  await expect(fresh.getByLabel("Catatan pribadi")).toHaveValue(note);
  await fresh.goto("/tersimpan");
  await expect(fresh.getByRole("link", { name: `Pasal ${nomor}` })).toBeVisible();
  await fresh.getByRole("listitem").filter({ hasText: `Pasal ${nomor}` }).getByRole("button", { name: "Hapus" }).click();
  await expect(fresh.getByRole("link", { name: `Pasal ${nomor}` })).toHaveCount(0);
  await ctx.close();
});

test("S7: salin kutipan menyalin sitasi dan teks", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/pasal/362");
  await page.getByRole("button", { name: /Salin kutipan/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Tersalin" })).toBeVisible();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("Pasal 362 Undang-Undang Nomor 1 Tahun 2023");
});

test("Pintasan papan tombol: / fokus, j/k pindah hasil, Enter buka", async ({ page }) => {
  await ready(page, "/cari?q=pencurian");
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("/");
  await expect(page.locator("#q")).toBeFocused();
  await page.keyboard.press("Escape");
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  await page.keyboard.press("k");
  await expect(page.locator(".result-card").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/pasal\/\d+/);
});

test("Tema terang/gelap disimpan", async ({ page }) => {
  await ready(page, "/");
  const toggle = page.locator(".theme-toggle");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".theme-toggle").click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
});

test("Pasal yang tidak ada menghasilkan 404", async ({ page }) => {
  const res = await page.goto("/pasal/9999");
  expect(res?.status()).toBe(404);
});

test("UI: ukuran teks dan Mode Baca disimpan lokal", async ({ page }) => {
  await ready(page, "/pasal/1");
  await page.getByRole("button", { name: "Perbesar teks" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-font", "lg");
  await page.getByRole("button", { name: "Mode Baca" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-baca", "1");
  await expect(page.locator(".reader-right")).toBeHidden();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-font", "lg");
  await expect(page.locator("html")).toHaveAttribute("data-baca", "1");
  await page.getByRole("button", { name: "Keluar Mode Baca" }).click();
  await page.getByRole("button", { name: "Ukuran teks normal" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-font", /.+/);
  await expect(page.locator(".reader-right")).toBeVisible();
});

test("UI: pohon daftar isi menandai pasal aktif; Terakhir Dibaca muncul di beranda", async ({ page }) => {
  await ready(page, "/");
  await expect(page.getByRole("heading", { name: /Terakhir Dibaca/ })).toHaveCount(0);
  await ready(page, "/pasal/5");
  await expect(page.locator('.toc-tree a[aria-current="page"]')).toHaveText("Pasal 5");
  await expect(page.locator(".tabs .tab").first()).toHaveAttribute("aria-current", "true");
  await page.locator(".reader-bar").getByRole("link", { name: /Pasal 6/ }).click();
  await expect(page).toHaveURL(/\/pasal\/6$/);
  await ready(page, "/");
  const recent = page.locator(".recent");
  await expect(recent.getByRole("link")).toHaveText([/Pasal 6/, /Pasal 5/]);
  await recent.getByRole("button", { name: "Hapus riwayat" }).click();
  await expect(page.locator(".recent")).toHaveCount(0);
});

test("UI: daftar isi buka/tutup semua dan tautan bab membuka bab", async ({ page }) => {
  await ready(page, "/daftar-isi#bab-2");
  await expect(page.locator("#bab-2")).toHaveAttribute("open", "");
  await page.getByRole("button", { name: "Tutup semua" }).click();
  await expect(page.locator("details.toc-chapter[open]")).toHaveCount(0);
  await page.getByRole("button", { name: "Buka semua" }).click();
  await expect(page.locator("details.toc-chapter:not([open])")).toHaveCount(0);
});

test("UI: tanpa gulir horizontal pada lebar 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const url of ["/", "/daftar-isi", "/pasal/1", "/cari?q=pencurian", "/tersimpan"]) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
  }
});
