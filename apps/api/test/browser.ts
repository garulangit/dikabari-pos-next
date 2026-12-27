import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { chromium } from "playwright-core";
import type { Miniflare } from "miniflare";
import { expect } from "vitest";

// Real HTTP including secure cookie handling, service worker and offline navigation.
export async function serve() {
  let api: Miniflare;
  const types: Record<string, string> = {
    ".js": "text/javascript",
    ".css": "text/css",
    ".html": "text/html",
    ".png": "image/png",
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
        /^\/(assets\/[\w.-]+|icons\/\d+.png|sw.js|manifest.webmanifest|offline.html)$/.test(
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
        await click("Dua kolom");
        await click("Baris");
        await page.locator('[data-menu="Servis"]').click();
        await page
          .getByRole("button", { name: /Dibatalkan/ })
          .first()
          .click();
        await page.locator(".paper svg").waitFor();
        await page.reload();
        await page.locator('[data-menu="Kasir"]').click();
        await page.locator('.terminal[data-layout-mode="bottom"] .shelf.list').waitFor();
        await page.setViewportSize({ width: 844, height: 390 });
        await page.locator('.terminal[data-layout-mode="columns"] .shelf.list').waitFor();
        await page.locator('[data-menu="Akun"]').click();
        await click("Tampilan");
        await click("Menu di bawah");
        await page.locator('[data-menu="Kasir"]').click();
        await page.locator('.terminal[data-layout-mode="bottom"] .jump').waitFor();
        expect(await page.locator("html").getAttribute("data-theme")).toBe(
          "dark",
        );
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        await page.reload();
        await page.locator('[data-menu="Kasir"]').click();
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
      } finally {
        await browser.close();
      }
    },
  };
}
