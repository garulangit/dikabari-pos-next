import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { chromium, type Page } from "playwright-core";
import type { Miniflare } from "miniflare";
import { expect } from "vitest";

export async function expectPaidReceipt(page: Page, amount: string) {
  const paper = page.locator(".paper");
  const header = paper.locator(".receipt-head");
  const status = header.locator("> div:last-child");
  const total = paper.locator(".receipt-total");
  await status.waitFor();
  await total.waitFor();
  expect((await status.innerText()).trim(), "Status struk").toBe("LUNAS");
  // A reversal can end with a free-text reason that also says "LUNAS".
  expect(await header.innerText(), "Status struk").not.toMatch(
    /^(DIBATALKAN|DIKEMBALIKAN)$/m,
  );
  const row = (await total.innerText())
    .trim()
    .replace(/^TOTAL\s*Rp\s*/, "TOTAL Rp");
  expect(row, "Total struk").toBe("TOTAL " + amount);
}

async function saveAppearance(page: Page) {
  await page
    .getByRole("button", { name: "Simpan tampilan", exact: true })
    .click();
  await page.getByText("Tampilan tersimpan.", { exact: true }).waitFor();
}

// Real HTTP including secure cookie handling, service worker and offline navigation.
export async function serve() {
  let api: Miniflare;
  const types: Record<string, string> = {
    ".js": "text/javascript",
    ".css": "text/css",
    ".html": "text/html",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webmanifest": "application/manifest+json",
  };
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url!, "http://localhost").pathname;
      if (path.startsWith("/api/")) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const r = await api.dispatchFetch(origin + path, {
          method: req.method,
          headers: {
            cookie: req.headers.cookie || "",
            origin: req.headers.origin || "",
            "content-type": req.headers["content-type"] || "",
          },
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        });
        const set = r.headers.get("set-cookie");
        if (set) res.setHeader("set-cookie", set);
        res.writeHead(r.status, {
          "Content-Type": r.headers.get("content-type")!,
        });
        res.end(Buffer.from(await r.arrayBuffer()));
        return;
      }
      const file =
        /^\/(assets\/[\w.-]+|icons\/\d+.png|favicon\.svg|sw.js|manifest.webmanifest|offline.html)$/.test(
          path,
        )
          ? path
          : "/index.html";
      res.setHeader(
        "Content-Type",
        types[extname(file)] || "application/octet-stream",
      );
      res.end(readFileSync("../web/dist" + file));
    } catch {
      res.writeHead(500);
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin =
    "http://127.0.0.1:" + (server.address() as { port: number }).port;
  return {
    origin,
    close() {
      server.closeAllConnections();
      server.close();
    },
    async test(worker: Miniflare, password: string) {
      api = worker;
      const browser = await chromium.launch({
        executablePath: process.env.POS_TEST_BROWSER,
      });
      try {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
        });
        page.setDefaultTimeout(8000);
        const click = (name: string) =>
          page.getByRole("button", { name, exact: true }).click();
        await page.goto(origin + "/login");
        await page.getByLabel("Username atau email").fill("satu");
        await page.getByLabel("Kata sandi", { exact: true }).fill(password);
        await click("Masuk");
        await page.locator('[data-menu="Kasir"]').click();
        await page.locator(".jump").waitFor();
        await click("Mode gelap");
        await click("Pengaturan");
        await click("Tampilan");
        await click("Modern");
        await click("Baris");
        await saveAppearance(page);
        await page.locator('[data-menu="Kasir"]').click();
        await page.locator('[data-section="Servis"]').click();
        await page
          .getByRole("button", { name: /Dibatalkan/ })
          .first()
          .click();
        await page.locator(".paper svg").waitFor();
        await page.reload();
        await page.locator('[data-menu="Kasir"]').click();
        await page
          .locator('.terminal[data-layout-mode="bottom"] .shelf.list')
          .waitFor();
        await page.setViewportSize({ width: 844, height: 390 });
        await page
          .locator('.terminal[data-layout-mode="columns"] .shelf.list')
          .waitFor();
        await page.locator('[data-menu="Akun"]').click();
        await click("Tampilan");
        await click("Klasik");
        await saveAppearance(page);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.locator('[data-menu="Kasir"]').click();
        await page
          .locator('.terminal[data-layout-mode="bottom"] .jump')
          .waitFor();
        expect(await page.locator("html").getAttribute("data-theme")).toBe(
          "dark",
        );
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        await page.reload();
        await page.locator('[data-menu="Kasir"]').click();
        await page
          .locator('html[data-layout="side"][data-theme="dark"] .shelf.list')
          .waitFor();
        await page.locator(".jump").waitFor();
        const urls = await page.evaluate(async () =>
          Promise.all(
            (await caches.keys()).map(async (key) =>
              (await (await caches.open(key)).keys()).map(
                (r) => new URL(r.url).pathname,
              ),
            ),
          ),
        );
        expect(urls.flat()).toContain("/offline.html");
        expect(
          urls
            .flat()
            .every((x) => x === "/offline.html" || x.startsWith("/assets/")),
        ).toBe(true);
        await page.context().setOffline(true);
        await page.goto(origin + "/offline-test");
        await page.getByText("Koneksi terputus", { exact: true }).waitFor();
        const register = await browser.newContext({
          viewport: { width: 390, height: 844 },
          serviceWorkers: "block",
        });
        await checkThemes(await register.newPage(), origin, password);
      } finally {
        await browser.close();
      }
    },
  };
}

// Exercise the app against the local Worker and the same signed-in shift, with no mocked responses.
async function checkThemes(page: Page, origin: string, password: string) {
  const context = page.context();
  context.setDefaultTimeout(6500);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const selectTheme = async (name: string) => {
    await page.locator('[data-menu="Akun"]').click();
    await click("Tampilan");
    await click(name);
    await saveAppearance(page);
    await page.locator('[data-menu="Kasir"]').click();
    await page.locator(".jump").waitFor();
    expect(await page.locator(".modern-nav").isVisible()).toBe(
      name === "Modern",
    );
  };
  await page.goto(origin + "/login");
  await page.getByLabel("Username atau email").fill("duaa");
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await click("Masuk");
  for (const theme of ["Klasik", "Modern"]) {
    await selectTheme(theme);
    if (theme === "Modern") {
      expect(await page.locator(".order-bar .primary").isDisabled()).toBe(true);
    }
    const pick = (name: string) =>
      page.locator(".shelf .product-name").filter({ hasText: name }).click();
    await pick("Ayam");
    expect(await page.locator(".jump").innerText()).toContain("Rp12.000");
    await page.locator(".jump").click();
    await click("Ubah pilihan");
    await page.getByRole("radio", { name: /Saus/ }).check();
    await page.locator(".options-add").click();
    await click("Kembali ke menu");
    await pick("Seblak");
    await page.locator('input[name="g0"]').nth(2).check();
    await page
      .locator(".option-tile img")
      .evaluate((el) => (el as HTMLImageElement).decode());
    await page.locator(".option-tile").click();
    expect(await page.locator(".options-add").innerText()).toContain(
      "Rp19.000",
    );
    await page.locator(".options-add").click();
    await page.locator(".jump").click();
    await click("Hold pesanan ini");
    await page.locator('.terminal[data-saving="false"] .held-item').waitFor();
    await click("Kembali ke menu");
    await pick("Ayam");
    await page.locator('.terminal[data-saving="false"] .jump').filter({hasText:"Rp12.000"}).waitFor();
    await selectTheme(theme === "Klasik" ? "Modern" : "Klasik");
    expect(await page.locator(".jump").innerText()).toContain("Rp12.000");
    await selectTheme(theme);
    await page.close();
    page = await context.newPage();
    await page.goto(origin + "/#/kasir");
    await page.locator(".jump").waitFor();
    expect(await page.locator(".modern-nav").isVisible()).toBe(
      theme === "Modern",
    );
    expect(await page.locator(".jump").innerText()).toContain("Rp12.000");
    await page.locator(".jump").click();
    await click("Hapus item");
    await page.getByRole("tab", { name: /Hold/ }).click();
    await click("Lanjutkan");
    if (theme === "Modern") {
      await click("Kembali ke menu");
      expect(await page.locator(".jump").innerText()).toContain("Rp32.000");
      await click("Bayar");
    } else {
      await page.locator(".checkout").click();
    }
    await click("Pas");
    await click("Bayar Rp32.000");
    await expectPaidReceipt(page, "Rp32.000");
    const receipt = await page.locator(".paper").innerText();
    for (const line of ["Saus", "Level 2", "Topping"]) {
      expect(receipt).toContain(line);
    }
    if (process.env.POS_RECEIPT_DIR) {
      await page.screenshot({
        path:
          process.env.POS_RECEIPT_DIR + "/nota-" + theme.toLowerCase() + ".png",
      });
    }
    await click("Selesai");
  }
}
