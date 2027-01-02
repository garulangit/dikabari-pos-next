import { it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import Postgres from "embedded-postgres";
import { app } from "../src";
import { connect, type Env } from "../src/lib/db";
const password = crypto.randomUUID(),
  port = 20000 + Math.floor(Math.random() * 20000);
const cluster = new Postgres({
  databaseDir: mkdtempSync(tmpdir() + "/pos-"),
  persistent: false,
  password,
  port,
  onLog: () => {},
  postgresFlags: ["-h", "127.0.0.1", "-k", "/tmp"],
});
const env = {
  WEB_ORIGIN: "http://localhost:5173",
  APP_ENV: "test",
  DRAFT_SECRET: crypto.randomUUID(),
  DB: {
    connectionString: `postgres://postgres:${password}@127.0.0.1:${port}/postgres`,
  },
} as Env;
const db = connect(env);
beforeAll(async () => {
  await cluster.initialise();
  await cluster.start();
  await db.unsafe(readFileSync("test/fixture.sql", "utf8"));
  await db.unsafe(
    readFileSync("../../packages/db/migrations/001_sessions.sql", "utf8"),
  );
  await db.unsafe(
    readFileSync(
      "../../packages/db/migrations/002_payment_requests.sql",
      "utf8",
    ),
  );
  await db.unsafe(
    readFileSync(
      "../../packages/db/migrations/003_notifications.sql",
      "utf8",
    ),
  );
  await db.unsafe(
    readFileSync(
      "../../packages/db/migrations/008_option_groups.sql",
      "utf8",
    ),
  );
  for (const migration of ["009_choose_on_click", "010_notification_dismissals", "011_google_login", "013_inventory_brand", "012_payment_reviews"]) {
    await db.unsafe(readFileSync(`../../packages/db/migrations/${migration}.sql`, "utf8"));
  }
}, 30000);
afterAll(async () => {
  await db.end();
  await cluster.stop();
}, 15000);
it("reads the platform through Hono and PostgreSQL", async () => {
  const res = await app.request("/api/health", {}, env);
  expect(await res.json()).toEqual({
    ok: true,
    env: "test",
    trial_days: 14,
    monthly_price: 35000,
  });
});
import { hash } from "bcryptjs";
const pass = "Uji9" + crypto.randomUUID();
async function post(
  path: string,
  data: unknown = {},
  cookie = "",
  status = 200,
) {
  const res = await app.request(
    "/api/" + path,
    {
      method: "POST",
      headers: {
        origin: env.WEB_ORIGIN,
        "content-type": "application/json",
        cookie,
      },
      body: JSON.stringify(data),
    },
    env,
  );
  const result = JSON.parse(await res.text());
  expect(res.status, JSON.stringify(result).slice(0, 240)).toBe(status);
  return {
    result,
    cookie: res.headers.get("set-cookie")?.split(";")[0] || "",
    headers: res.headers,
  };
}
async function sign(username: string) {
  const r = await post("login", { username, password: pass });
  expect(r.headers.get("set-cookie")).toMatch(/HttpOnly.*Secure.*SameSite=Lax/);
  return r.cookie;
}
let owner = "",
  other = "",
  cashier = "",
  admin = "";
it("gates registration, isolates two owners and revokes sessions", async () => {
  await db`insert into users(role,name,username,password)values('superadmin','Admin','admin',${(await hash(pass, 4)).replace("$2b$", "$2y$")})`;
  admin = await sign("admin");
  for (const username of ["satu", "duaa"]) {
    await post("register", {
      username,
      password: pass,
      business: username,
      name: "Andi",
      phone: "0811111111",
    });
    await post("login", { username, password: pass }, "", 401);
    const [{ id, revision }] = (await post("admin", {}, admin)).result;
    await post("admin/approval", { id, revision, action: "trial" }, admin);
  }
  owner = await sign("satu");
  other = await sign("duaa");
  expect((await post("me", {}, owner)).result.business).toBe("satu");
  await post(
    "staff/add",
    { name: "Kasir", username: "kasir", password: pass, current: pass, permissions: { servis: true } },
    owner,
  );
  cashier = await sign("kasir");
  const [staff] = (await post("staff", {}, owner)).result;
  expect((await post("staff", {}, other)).result).toEqual([]);
  await post("staff/toggle", { id: staff.id, active: false }, other, 404);
  await post("staff", {}, cashier, 403);
  await post("admin", {}, owner, 403);
  await post("me", { merchant_id: 1 }, cashier, 422);
  const temp = await sign("satu");
  await post("logout", {}, temp);
  await post("me", {}, temp, 401);
  expect((await post("audit", {}, owner)).result.length).toBeGreaterThan(2);
});
const item = {
  name: "Kopi",
  kind: "product",
  category: "Minuman",
  price: 10000,
  cost: 3500,
  stock: 10,
  low_stock_threshold: 3,
  track_stock: true,
  active: true,
  available: true,
  description: null,
  sku: "kopi",
  barcode: null,
  flexible_price: false,
  variants: [{ name: "Besar", price: 2000 }],
  modifiers: [
    {
      name: "Ekstra",
      multiple: false,
      options: [{ name: "Susu", price: 1000 }],
    },
  ],
};
const files = new Map<string, Uint8Array>();
env.FILES = {
  put: async (k: string, b: Uint8Array) => files.set(k, b),
  get: async (k: string) => ({
    body: files.get(k),
    httpMetadata: { contentType: "image/png" },
  }),
} as unknown as R2Bucket;
const photo = readFileSync("../web/public/icons/192.png", "base64");
it("stores private pictures, validates stock revisions and hides costs", async () => {
  const { id } = (await post("products/save", { ...item, photo }, owner))
    .result;
  const read = (cookie: string) =>
    app.request("/api/file/products/" + id, { headers: { cookie } }, env);
  expect((await read(other)).status).toBe(404);
  expect(
    Buffer.from(await (await read(cashier)).arrayBuffer()).toString("base64"),
  ).toBe(photo);
  const d = { id, type: "restock", quantity: 4, expected: 10, note: "Masuk" };
  await post("stock", d, other, 422);
  await post("stock", d, owner);
  await post("stock", d, owner, 422);
  expect(
    (await post("stock/history", { id }, owner)).result.map(
      (x: { balance: number }) => x.balance,
    ),
  ).toEqual([14, 10]);
  expect((await post("products", {}, cashier)).result[0].cost).toBeUndefined();
  expect((await post("products", {}, other)).result).toEqual([]);
});
it("serializes concurrent payments, recovers lost QRIS receipt, reverses and reconciles", async () => {
  const { id: shift_id } = (await post("shifts/open", { cash: 5000 }, cashier))
    .result;
  const [p] = (await post("terminal", {}, cashier)).result.products;
  const l = {
    product_id: p.id,
    catalog_key: p.catalog_key,
    quantity: 2,
    variant: 0,
    modifiers: [{ group: 0, option: 0 }],
  };
  const cash = {
    shift_id,
    idempotency_key: crypto.randomUUID(),
    payment_method: "cash",
    order_type: "takeaway",
    paid: 30000,
    discount: 1000,
    qris_confirmed: false,
    items: [l],
  };
  await post("pay", { ...cash, discount: 3000 }, cashier, 422);
  const [a, b] = await Promise.all([
    post("pay", cash, cashier),
    post("pay", cash, cashier),
  ]);
  expect(a.result.id).toBe(b.result.id);
  expect(a.result.change).toBe(5000);
  await post("pay", { ...cash, paid: 50000 }, cashier, 409);
  await post("receipt", { id: a.result.id }, other, 404);
  const qr = {
    ...cash,
    payment_method: "qris",
    idempotency_key: crypto.randomUUID(),
    paid: 0,
  };
  await post("pay", qr, cashier, 422);
  const confirmed = { ...qr, qris_confirmed: true };
  await post("pay", confirmed, cashier);
  const saved = (await post("pay/status", { key: qr.idempotency_key }, cashier))
    .result;
  expect(saved.id).toBe((await post("pay", confirmed, cashier)).result.id);
  expect(
    (await post("pay/status", { key: qr.idempotency_key }, other)).result,
  ).toBeNull();
  expect((await db`select count(*) n from sales`)[0].n).toBe(2);
  expect((await db`select count(*) n from pos_payment_requests`)[0].n).toBe(2);
  expect((await post("products", {}, owner)).result[0].stock).toBe(10);
  const excessive = {
    ...cash,
    idempotency_key: crypto.randomUUID(),
    paid: 999999,
    items: [l, { ...l, quantity: 10 }],
  };
  await post("pay", excessive, cashier, 422);
  expect((await post("shifts", {}, cashier)).result[0].expected).toBe(30000);
  await post(
    "shifts/close",
    { id: shift_id, expected: 5000, actual: 30000 },
    cashier,
    422,
  );
  await post(
    "shifts/close",
    { id: shift_id, expected: 30000, actual: 29900 },
    cashier,
  );
  const shift = (await post("shifts/open", { cash: 40000 }, owner)).result;
  const reversal = {
    id: a.result.id,
    shift_id: shift.id,
    returned: true,
    status: "refunded",
    reason: "Retur",
  };
  await post("reverse", reversal, owner);
  await post("reverse", reversal, owner);
  expect((await post("products", {}, owner)).result[0].stock).toBe(12);
  expect((await post("shifts", {}, owner)).result[0].expected).toBe(15000);
  expect((await post("shifts", {}, cashier)).result[0].discrepancy).toBe(-100);
});

import { chromium } from "playwright-core";
import { extname } from "node:path";
import { expectPaidReceipt, serve } from "./browser";

if (process.env.POS_TEST_BROWSER)
  it("rejects a wrong receipt total or status even when other rows match", async () => {
    const browser = await chromium.launch({
      executablePath: process.env.POS_TEST_BROWSER,
    });
    try {
      const page = await browser.newPage();
      const render = (status: string, amount: string, reason = "") =>
        page.setContent(`<article class="paper">
          <div class="receipt-head">
            <div>${status}</div>
            ${reason && `<div>${reason}</div>`}
          </div>
          <div>Subtotal Rp12.000</div>
          <div class="receipt-total">TOTAL<br>Rp&nbsp;${amount}</div>
          <div>CASH Rp12.000</div>
        </article>`);
      await render("LUNAS", "12.000");
      await expectPaidReceipt(page, "Rp12.000");
      await render("LUNAS", "12.000.000");
      await expect(expectPaidReceipt(page, "Rp12.000")).rejects.toThrow(
        "Total struk",
      );
      await render("BELUM LUNAS", "12.000");
      await expect(expectPaidReceipt(page, "Rp12.000")).rejects.toThrow(
        "Status struk",
      );
      await render("DIKEMBALIKAN", "12.000", "LUNAS");
      await expect(expectPaidReceipt(page, "Rp12.000")).rejects.toThrow(
        "Status struk",
      );
    } finally {
      await browser.close();
    }
  }, 15000);

if (process.env.POS_TEST_BROWSER)
  it("recovers encrypted cart and missing payment response on mobile", async () => {
    const browser = await chromium.launch({
      executablePath: process.env.POS_TEST_BROWSER,
      headless: true,
    });
    try {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(10000);
      page.on("pageerror", (e) => console.error(e.message));
      let droppedStatus: number | undefined;
      const loginCookie = await sign("satu");
      await page.route("**/*", async (route) => {
        const req = route.request(),
          path = new URL(req.url()).pathname;
        if (path.startsWith("/api/")) {
          const response = await app.request(
            path,
            {
              method: req.method(),
              headers: {
                cookie: loginCookie,
                origin: env.WEB_ORIGIN,
                "content-type": "application/json",
              },
              body: req.postData(),
            },
            env,
          );
          if (path === "/api/pay" && droppedStatus === undefined) {
            droppedStatus = response.status;
            return route.abort();
          }
          return route.fulfill({
            status: response.status,
            contentType: response.headers.get("content-type")!,
            body: Buffer.from(await response.arrayBuffer()),
          });
        }
        if (path !== "/" && !/^\/assets\/[\w.-]+$/.test(path))
          return route.abort();
        return route.fulfill({
          contentType:
            extname(path) === ".js"
              ? "text/javascript"
              : extname(path) === ".css"
                ? "text/css"
                : "text/html",
          body: readFileSync(
            "../web/dist" + (path === "/" ? "/index.html" : path),
          ),
        });
      });
      await page.goto(env.WEB_ORIGIN);
      await page.locator('[data-menu="Kasir"]').click();
      const click = (name: string) =>
        page.getByRole("button", { name, exact: true }).click();
      await page.getByText("Kopi", { exact: true }).click();
      await page.locator(".jump").click();
      await click("Ubah pilihan");
      await page.getByRole("radio", { name: /Besar/ }).check();
      await page.locator(".options-add").click();
      await page.locator('.order-line [aria-label="Tambah jumlah"]').click();
      await page.getByRole("button", { name: "Kurangi jumlah" }).click();
      await click("Hold pesanan ini");
      await page
        .locator('.terminal[data-saving="false"] .held-item')
        .getByText("Rp12.000", { exact: true })
        .waitFor();
      await page.reload();
      await page.locator('[data-menu="Kasir"]').click();
      await page.locator(".jump").click();
      await page.getByRole("tab", { name: /Hold/ }).click();
      await page.locator(".held-item").getByText("Hold 1", { exact: true }).waitFor();
      await click("Lanjutkan");
      await page.locator(".checkout").click();
      await click("Pas");
      expect(await page.getByLabel("Uang diterima").inputValue()).toBe("12.000");
      await click("Bayar Rp12.000");
      // Judul "belum pasti" sudah muncul saat penulisan draf, sebelum API menerima pembayaran.
      await page.getByText(/Periksa status sebelum menerima uang lagi/).waitFor();
      expect(droppedStatus).toBe(200);
      expect((await post("pay/reviews",{},owner)).result[0].total).toBe(12000);
      await page.reload();
      await page.locator('[data-menu="Kasir"]').click();
      await click("Periksa status pembayaran");
      await expectPaidReceipt(page, "Rp12.000");
      await expect.poll(async()=>(await post("pay/reviews",{},owner)).result).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(390);
    } finally {
      await browser.close();
    }
  }, 30000);
import { totals } from "@pos/shared";
it("reports corrected profit and enforces renewable trials, optimistic admin revisions and suspension", async () => {
  const filter = { from: "2000-01-01", to: "2099-12-31" };
  const a = await post("reports", filter, owner);
  const added = process.env.POS_TEST_BROWSER ? 1 : 0;
  expect(totals(a.result.rows).profit).toBe(18000 + added * 8500);
  expect(
    a.result.flows.find(
      (x: { payment_method: string }) => x.payment_method === "cash",
    ).refunds,
  ).toBe(25000);
  expect((await post("reports", filter, other)).result.rows).toHaveLength(0);
  await post("reports", filter, cashier, 403);
  await post("admin/plan", { monthly_price: 35000, trial_days: 14 }, admin);
  const shop = async () =>
    (await post("admin", {}, admin)).result.find(
      (b: { name: string }) => b.name === "duaa",
    );
  const { id } = await shop();
  await db`update merchants set trial_ends_at='2099-01-31 10:00' where id=${id}`;
  const d = {
    id,
    revision: (await shop()).revision,
    months: 1,
    note: "Transfer",
    action: "renew",
  };
  await post("admin/manage", d, admin);
  await post("admin/manage", d, admin, 409);
  expect((await shop()).until.slice(0, 10)).toBe("2099-02-28");
  for (const action of ["suspend", "resume"])
    await post(
      "admin/manage",
      { ...d, action, revision: (await shop()).revision },
      admin,
    );
  await post("me", {}, other, 401);
  other = await sign("duaa");
});
it("takes a private repair through revised quote, approval, reservation, split payment, warranty and reversal", async () => {
  const slug = "satu";
  const config = {
    ...(await post("repairs/config", {}, owner)).result,
    repair_slug: slug,
    repairs_enabled: true,
  };
  await post("repairs/configure", config, owner);
  await post("repairs/technician", { name: "Dian", active: true }, owner);
  const board = async () => (await post("repairs", {}, owner)).result;
  const notes = {
    technician_id: (await board()).techs[0].id,
    expected_date: null,
    internal_note: "Rahasia",
    public_note: "Aman",
  };
  const intake = {
    ...notes,
    photo,
    intake_key: crypto.randomUUID(),
    name: "Ana",
    phone: "081234567890",
    device: "HP",
    complaint: "Mati",
    serial: "PRIVATE",
    extra: {},
    warranty_days: 30,
    brand: null,
    model: null,
    accessories: null,
    condition: null,
    priority: true,
  };
  const { id } = (await post("repairs/intake", intake, cashier)).result;
  expect((await post("repairs/intake", intake, cashier)).result.id).toBe(id);
  await post("repairs/intake", { ...intake, device: "PC" }, cashier, 409);
  await post(
    "repairs/configure",
    { ...config, repairs_enabled: false },
    owner,
    422,
  );
  const ticket = async () => (await board()).tickets[0];
  const t = await ticket();
  const view = { slug, number: t.number, suffix: "7890" };
  await post("public/track", { ...view, suffix: "0000" }, "", 404);
  const limited = (await post("public/track", view)).result;
  expect(limited.token).toBeUndefined();
  expect(limited.public_note).toBeUndefined();
  const track = async () =>
    (await post("public/track", { slug, token: t.token })).result;
  expect(JSON.stringify(await track())).not.toMatch(
    /Rahasia|PRIVATE|photo|approval_token|7890/,
  );
  expect(
    (
      await app.request(
        "/api/file/repairs/" + id,
        { headers: { cookie: other } },
        env,
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await app.request(
        "/api/file/repairs/" + id,
        { headers: { cookie: owner } },
        env,
      )
    ).status,
  ).toBe(200);
  const shift_id = (await post("terminal", {}, owner)).result.shift;
  const dp = {
    id,
    shift_id,
    idempotency_key: crypto.randomUUID(),
    amount: 5000,
    payment_method: "cash",
    qris_confirmed: false,
    quote_version: 0,
  };
  await post("repairs/deposit", dp, owner);
  await post("repairs/deposit", dp, owner);
  const product_id = (
    await post(
      "products/save",
      {
        ...item,
        sku: "part",
        stock: 1,
        variants: [],
        modifiers: [],
        kind: "part",
        name: "Baterai",
      },
      owner,
    )
  ).result.id;
  const quote = {
    id,
    revision: t.revision,
    lines: [{ product_id, quantity: 1, price: 10000 }],
    diagnosis: "Ganti baterai",
    approval: true,
  };
  await post("repairs/quote", quote, owner);
  const stale = (await ticket()).approval_token;
  await post("repairs/quote", quote, owner, 409);
  await post(
    "repairs/quote",
    { ...quote, revision: (await ticket()).revision },
    owner,
  );
  await post("public/offer", { slug, token: stale }, "", 404);
  expect(
    (await post("repairs/events", { id }, owner)).result.versions.length,
  ).toBe(1);
  const link = { slug, token: (await ticket()).approval_token };
  expect((await post("public/offer", link)).result.total).toBe(10000);
  await post("public/decide", {
    ...link,
    confirmed: true,
    decision: "approved",
  });
  await post(
    "public/decide",
    { ...link, confirmed: true, decision: "rejected" },
    "",
    404,
  );
  const step = async (status: string, code = 200) =>
    post(
      "repairs/progress",
      { id, revision: (await ticket()).revision, ...notes, status },
      owner,
      code,
    );
  await step("cancelled", 422);
  await post(
    "stock",
    {
      id: product_id,
      type: "adjustment",
      quantity: 0,
      expected: 1,
      note: "test",
    },
    owner,
    422,
  );
  const catalog_key = (await ticket()).lines[0].catalog_key;
  await post(
    "pay",
    {
      shift_id,
      idempotency_key: crypto.randomUUID(),
      paid: 10000,
      payment_method: "cash",
      qris_confirmed: false,
      items: [{ product_id, catalog_key, quantity: 1, modifiers: [] }],
      order_type: "takeaway",
      discount: 0,
    },
    owner,
    422,
  );
  await step("repairing");
  await step("ready");
  await step("completed", 422);
  const pay = {
    id,
    shift_id,
    idempotency_key: crypto.randomUUID(),
    payment_method: "qris",
    qris_confirmed: true,
    paid: 0,
    deposit_id: (await ticket()).deposit_id,
    quote_version: 2,
  };
  const reminder = async () => (await post("notifications",{},owner)).result.items.find((n:{id:string})=>n.id==="sys-deposit");
  expect.soft((await reminder())?.body).toContain("Rp5.000");
  const sale = (await post("repairs/settle", pay, owner)).result;
  expect.soft(await reminder()).toBeUndefined();
  expect(sale.paid).toBe(5000);
  expect((await post("repairs/settle", pay, owner)).result.id).toBe(sale.id);
  await step("completed");
  expect((await track()).warranty_until).toMatch(/^\d{4}-/);
  await post(
    "reverse",
    {
      id: sale.id,
      shift_id,
      reason: "Batal",
      status: "refunded",
      returned: true,
    },
    owner,
  );
  expect((await track()).status).toBe("cancelled");
  expect((await ticket()).warranty_until).toBeNull();
  expect((await post("products", {}, owner)).result[0].stock).toBe(1);
  // Pengajuan mandiri pelanggan: masuk requested, diterima jadi nomor resmi.
  const req = {
    slug,
    request_key: crypto.randomUUID(),
    name: "Budi",
    phone: "081298765432",
    device: "Laptop",
    complaint: "Tidak menyala",
  };
  const sent = (await post("public/request", req)).result;
  expect(sent.status).toBe("requested");
  expect((await post("public/request", req)).result.token).toBe(sent.token);
  expect(
    (await post("public/track", { slug, token: sent.token })).result.status,
  ).toBe("requested");
  const pending = (await board()).tickets.find(
    (x: { token: string }) => x.token === sent.token,
  );
  const accepted = (
    await post(
      "repairs/request-decision",
      { id: pending.id, revision: pending.revision, accept: true },
      owner,
    )
  ).result;
  expect(accepted.number).toMatch(/^SRV-/);
  expect(
    (await post("public/track", { slug, token: sent.token })).result.status,
  ).toBe("received");
}, 15000);
it("requires an owner for an unsettled deposit refund and keeps the drawer balanced", async () => {
  const shift = (await post("shifts", {}, owner)).result[0];
  const board = async () => (await post("repairs", {}, cashier)).result;
  const { id } = (
    await post(
      "repairs/intake",
      {
        intake_key: crypto.randomUUID(),
        customer_id: (await board()).customers[0].id,
        technician_id: null,
        expected_date: null,
        internal_note: null,
        public_note: null,
        device: "Laptop",
        complaint: "Layar",
        serial: null,
        extra: {},
        warranty_days: 0,
        brand: null,
        model: null,
        accessories: null,
        condition: null,
        priority: false,
      },
      owner,
    )
  ).result;
  const dp = {
    id,
    shift_id: shift.id,
    idempotency_key: crypto.randomUUID(),
    amount: 7000,
    payment_method: "cash",
    qris_confirmed: false,
    quote_version: 0,
  };
  await post("repairs/deposit", dp, owner);
  const d = {
    id,
    shift_id: shift.id,
    deposit_id: (await board()).tickets.find((t: { id: number }) => t.id === id)
      .deposit_id,
    reason: "Pelanggan batal",
    confirmed: true,
  };
  await post("repairs/refund", d, cashier, 403);
  await post("repairs/refund", d, owner);
  await post("repairs/refund", d, owner);
  expect((await post("shifts", {}, owner)).result[0].expected).toBe(
    shift.expected,
  );
  expect(
    (await board()).tickets.find((t: { id: number }) => t.id === id).deposit,
  ).toBe(0);
});
import { backup } from "../src/lib/backup";
import { vi } from "vitest";
it("checks origin, challenge hostname, action and rate before login", async () => {
  const gate = {
    ...env,
    APP_ENV: "staging",
    AUTH_LIMIT: { limit: async () => ({ success: true }) },
    TURNSTILE_SECRET: crypto.randomUUID(),
  } as Env;
  const request = (origin = env.WEB_ORIGIN) =>
    app.request(
      "/api/login",
      {
        method: "POST",
        headers: {
          origin,
          "X-Turnstile": crypto.randomUUID(),
          "content-type": "application/json",
        },
        body: JSON.stringify({ username: "satu", password: pass }),
      },
      gate,
    );
  const result = { hostname: "other.test", success: true, action: "register" };
  const verify = vi.fn(async () => Response.json(result));
  vi.stubGlobal("fetch", verify);
  try {
    expect((await request("https://other.test")).status).toBe(403);
    expect(verify).not.toHaveBeenCalled();
    expect((await request()).status).toBe(403);
    result.hostname = "localhost";
    expect((await request()).status).toBe(403);
    result.action = "login";
    expect((await request()).status).toBe(200);
    gate.AUTH_LIMIT = { limit: async () => ({ success: false }) };
    expect((await request()).status).toBe(429);
    expect(verify).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});
it("encrypts and reopens a tenant snapshot and media, without sessions", async () => {
  const objects = new Map<string, Buffer>();
  env.BACKUP_KEY = crypto.getRandomValues(Buffer.alloc(32)).toString("hex");
  env.BACKUPS = {
    put: async (k: string, b: Buffer) => objects.set(k, b),
  } as unknown as R2Bucket;
  env.FILES = {
    ...env.FILES,
    get: async (k: string) => ({ arrayBuffer: async () => files.get(k) }),
  } as unknown as R2Bucket;
  const prefix = await backup(env);
  const key = await crypto.subtle.importKey(
    "raw",
    Buffer.from(env.BACKUP_KEY, "hex"),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  async function read(path: string) {
    const b = Uint8Array.from(objects.get(prefix + path)!);
    return Buffer.from(
      await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: b.slice(0, 12),
          additionalData: new TextEncoder().encode(prefix + path),
        },
        key,
        b.slice(12),
      ),
    );
  }
  const manifest = JSON.parse((await read("manifest.json")).toString());
  expect(manifest.parts).toHaveLength(objects.size - 1);
  expect(JSON.stringify(manifest)).not.toContain("pos_sessions");
  const sales = manifest.parts.filter((p: string) => p.startsWith("db/sales/"));
  expect(sales.length).toBeGreaterThan(0);
  expect((await read(sales[0])).toString()).toContain("DK-");
  expect(
    (
      await read(manifest.parts.find((p: string) => p.startsWith("files/")))
    ).toString("base64"),
  ).toBe(photo);
}, 20000);
it("serves 40 concurrent authenticated requests over two isolated merchants", async () => {
  const start = performance.now();
  const rows = await Promise.all(
    Array.from({ length: 40 }, (_, i) =>
      post("products", {}, i % 2 ? owner : other),
    ),
  );
  rows.forEach((r, i) => expect(r.result.length).toBe(i % 2 ? 2 : 0));
  console.log(
    "40 authenticated catalog requests (ms)",
    Math.round(performance.now() - start),
  );
}, 20000);
if (process.env.POS_TEST_BROWSER)
  it("boots the bundled Worker with Hyperdrive emulator and private R2", async () => {
    const { Miniflare, convertV4MiniflareOptions } = await import("miniflare");
    const site = await serve();
    const worker = new Miniflare(
      convertV4MiniflareOptions({
        modules: true,
        scriptPath: "dist/index.js",
        compatibilityDate: "2026-05-01",
        compatibilityFlags: ["nodejs_compat"],
        hyperdrives: { DB: env.DB.connectionString },
        r2Buckets: ["FILES"],
        bindings: {
          APP_ENV: "local",
          WEB_ORIGIN: site.origin,
          DRAFT_SECRET: env.DRAFT_SECRET,
        },
      }),
    );
    try {
      const health = await worker.dispatchFetch("http://localhost/api/health");
      expect(health.status).toBe(200);
      const send = (path: string, data: unknown, cookie = "") =>
        worker.dispatchFetch("http://localhost/api/" + path, {
          method: "POST",
          headers: {
            origin: site.origin,
            "content-type": "application/json",
            cookie,
          },
          body: JSON.stringify(data),
        });
      const login = await send("login", { username: "satu", password: pass });
      expect(login.status).toBe(200);
      const cookie = login.headers.get("set-cookie")!.split(";")[0];
      const saved = await send(
        "products/save",
        { ...item, sku: "workerd", photo },
        cookie,
      );
      expect(saved.status).toBe(200);
      const obj = await worker.dispatchFetch(
        "http://localhost/api/file/products/" +
          ((await saved.json()) as { id: number }).id,
        { headers: { cookie } },
      );
      expect(Buffer.from(await obj.arrayBuffer()).toString("base64")).toBe(
        photo,
      );
      // The second test merchant has its own empty catalog and shift.
      const second = await send("login", { username: "duaa", password: pass });
      expect(second.status).toBe(200);
      const secondCookie = second.headers.get("set-cookie")!.split(";")[0];
      const create = async (path: string, body: unknown) => {
        const result = await send(path, body, secondCookie);
        expect(result.status).toBe(200);
        return ((await result.json()) as { id: number }).id;
      };
      const shift = await create("shifts/open", { cash: 0 });
      const chicken = await create("products/save", {
        ...item,
        photo,
        name: "Ayam",
        sku: "ayam",
        category: "Lauk",
        modifiers: [
          {
            name: "Ekstra",
            multiple: false,
            options: [{ name: "Saus", price: 1000 }],
          },
        ],
      });
      await create("products/save", {
        ...item,
        name: "Seblak",
        price: 15000,
        sku: "seblak",
        category: "Makanan",
        choose_on_click: true,
        variants: [],
        modifiers: [
          {
            name: "Level pedas",
            required: true,
            multiple: false,
            options: [0, 1, 2].map((n) => ({
              name: "Level " + n,
              price: n * 1000,
            })),
          },
          {
            name: "Topping",
            multiple: true,
            options: [{ name: "Ayam", price: 2000, image_product_id: chicken }],
          },
        ],
      });
      await site.test(worker, pass);
      const terminal = (await post("terminal", {}, other)).result;
      expect(terminal.shift).toBe(shift);
      expect(terminal.products.map((p: { stock: number }) => p.stock)).toEqual([
        8, 8,
      ]);
      const sales = (await post("sales", { q: "" }, other)).result;
      expect(sales.map((s: { total: number }) => s.total)).toEqual([
        32000, 32000,
      ]);
    } finally {
      site.close();
      await worker.dispose();
    }
  }, 60000);
it("revokes email account sessions and consumes a recovery link exactly once", async () => {
  const email = "qa@example.test";
  await post(
    "staff/add",
    { username: email, name: "Lia", password: pass, current: pass },
    owner,
  );
  const session = await sign(email);
  let token = "";
  env.MAIL_FROM = "pos@example.test";
  env.MAIL = {
    send: async (message: { text: string }) => {
      token = message.text.split("#")[1];
      return { messageId: "mock" };
    },
  } as unknown as SendEmail;
  await post("forgot", { email });
  expect(token.length).toBe(48);
  const body = { email, password: pass + "1", token };
  await post("reset", body);
  await post("reset", body, "", 422);
  await post("me", {}, session, 401);
  await post("login", { username: email, password: body.password });
});
import { ownedImage } from "../src/lib/files";
it("accepts only merchant-owned legacy UUID media keys", () => {
  const key = "logos/9/" + crypto.randomUUID() + ".jpg";
  expect(ownedImage(key, 9, "logo")).toBe(true);
  expect(ownedImage(key, 8, "logo")).toBe(false);
  expect(ownedImage(key, 9, "products")).toBe(false);
  expect(ownedImage(key + "/../x", 9, "logo")).toBe(false);
});

it("P1-01 accepts full-price cash and QRIS but rejects one rupiah without permission", async () => {
  await post("staff/add", { username:"normal", name:"Normal", current:pass, password:pass, permissions:{diskon:false} }, owner);
  const staff = await sign("normal");
  const {id:shift_id} = (await post("shifts/open",{cash:0},staff)).result;
  const {id} = (await post("products/save",{...item,sku:"normal",name:"Normal",variants:[],modifiers:[]},owner)).result;
  const product = async () => (await post("terminal",{},staff)).result.products.find((p:{id:number})=>p.id===id);
  const data = { shift_id, payment_method:"cash", paid:10000, order_type:"dine_in", discount:0, qris_confirmed:false,
    items:[{product_id:id,catalog_key:(await product()).catalog_key,quantity:1,modifiers:[]}] };
  await post("pay",{...data,idempotency_key:crypto.randomUUID(),discount:1},staff,422);
  for (const payment_method of ["cash","qris"]) {
    const pay = {...data,payment_method,qris_confirmed:true,idempotency_key:crypto.randomUUID()};
    const sale = (await post("pay",pay,staff)).result;
    expect(sale.total).toBe(10000);
    expect((await post("pay",pay,staff)).result.id).toBe(sale.id);
  }
  expect((await product()).stock).toBe(8);
});
it("P1-02 preserves both catalogs after a conflicting template rename", async ()=>{
  const group={name:"Suhu",multiple:false,required:false,options:[{name:"Es",price:0}]};
  const {id}=(await post("option-groups/save",group,owner)).result;
  await post("products/save",{...item,name:"Es",sku:"es",option_group_ids:[id]},owner);
  const before=(await post("products",{},owner)).result;
  await post("option-groups/save",{...group,id,name:"  eKStRa "},owner,409);
  expect((await post("products",{},owner)).result).toEqual(before);
  await post("terminal",{},owner);
  await post("products",{},other);
});
it("P1-06 carries missing requests across shifts and fences delayed payment after review",async()=>{
  const staff=await sign("normal");
  const {shift,products}=(await post("terminal",{},staff)).result;
  const key=crypto.randomUUID();
  const p=products.find((x:{name:string})=>x.name==="Normal");
  const payment={shift_id:shift,idempotency_key:key,items:[{product_id:p.id,quantity:1,catalog_key:p.catalog_key,modifiers:[]}],paid:10000,order_type:"dine_in",discount:0,payment_method:"cash",qris_confirmed:false};
  const start=async()=> (await post("pay/prepare",payment,staff)).result;
  const {id}=await start();
  expect((await start()).id).toBe(id);
  await post("pay",{...payment,paid:20000},staff,409);
  const close={id:shift,actual:10000,expected:10000};
  await post("shifts/close",close,staff,409);
  await post("shifts/close",{...close,carry:[id]},staff);
  await post("shifts/open",{cash:0},staff);
  const alerts=async(c:string)=>(await post("pay/reviews",{},c)).result;
  expect(await alerts(other)).toEqual([]);
  expect(await alerts(cashier)).toEqual([{id,shift_id:shift}]);
  const review={id,recorded:false};
  await post("pay/review",review,staff,403);
  await post("pay/review",review,other,404);
  await post("pay/review",review,owner);
  expect(await alerts(owner)).toEqual([]);
  await post("pay",payment,staff,409);
  expect((await post("pay/status",{key},staff)).result).toBeNull();
});

const noNotes = { technician_id:null, expected_date:null, internal_note:null, public_note:null };
async function newJob(){
  const board=async()=>(await post("repairs",{},owner)).result;
  const {id}=(await post("repairs/intake",{
    ...noNotes,intake_key:crypto.randomUUID(),customer_id:(await board()).customers[0].id,device:"Uji",complaint:"Layar",serial:null,extra:{},warranty_days:0,brand:null,model:null,accessories:null,condition:null,priority:false
  },owner)).result;
  return async()=> (await board()).tickets.find((t:{id:number})=>t.id===id);
}
it("P1-04 serializes two direct reservations and excludes the current revision", async()=>{
  const {id:product_id}=(await post("products/save",{...item,name:"Layar",sku:"layar",stock:1,variants:[],modifiers:[]},owner)).result;
  const jobs=[await newJob(),await newJob()];
  const quote=async(i:number)=>{
    const {id,revision}=await jobs[i]();
    return {id,revision,lines:[{product_id,quantity:1,price:10000}],diagnosis:"Ganti",approval:false};
  };
  const statuses=await Promise.all(jobs.map(async(_,i)=>(await app.request("/api/repairs/quote",{
    method:"POST",headers:{origin:env.WEB_ORIGIN,cookie:owner,"content-type":"application/json"},body:JSON.stringify(await quote(i))
  },env)).status));
  expect([...statuses].sort()).toEqual([200,422]);
  const i=statuses.indexOf(200);
  await post("repairs/quote",await quote(i),owner);
  const {id,revision}=await jobs[i]();
  await post("repairs/progress",{id,revision,...noNotes,status:"cancelled"},owner);
  await post("repairs/quote",await quote(1-i),owner);
});
it("P1-05 keeps approval valid through notes and rejects bypass via progress or replacement",async()=>{
  const job=await newJob();
  const {id,revision}=await job();
  const q={id,revision,lines:[{name:"Pasang",price:12000}],diagnosis:"Ganti",approval:true};
  await post("repairs/quote",q,owner);
  const link={slug:"satu",token:(await job()).approval_token};
  const step=async(status:string,code=200)=>post("repairs/progress",{id,revision:(await job()).revision,...noNotes,public_note:"Cek",status},cashier,code);
  await step("approval");
  await step("repairing",422);
  await post("repairs/quote",{...q,revision:(await job()).revision,approval:false},owner,422);
  await post("public/offer",link);
  await post("public/decide",{...link,confirmed:true,decision:"rejected"});
  await step("repairing",422);
});

it("counts physical inventory atomically, rejects stale or unreasoned counts and reports in WIB", async()=>{
  const key=crypto.randomUUID();
  const open=async()=>(await post("counts/open",{key},owner)).result;
  await post("counts/open",{key},cashier,403);
  await post("counts",{},admin,403);
  const session=await open();
  expect((await open()).id).toBe(session.id);
  const {id}=session;
  const details=async()=>(await post("counts/read",{id},owner)).result;
  const {items}=await details();
  const lines=items.map((p:{id:number;expected:number})=>({id:p.id,actual:p.expected}));
  const index=items.findIndex((p:{name:string})=>p.name==="Normal");
  const p=items[index];
  const stock=async()=> (await post("products",{},owner)).result.find((x:{id:number})=>x.id===p.id).stock;
  lines[index].actual--;
  const finish={id,revision:0,items:lines};
  await post("counts/close",finish,owner,422);
  expect(await stock()).toBe(p.expected);
  await post("counts/read",{id},other,404);
  lines[index].reason="rusak";
  const {revision}=(await post("counts/save",finish,owner)).result;
  expect((await details()).items[index].actual).toBe(p.expected-1);
  expect(await stock()).toBe(p.expected);
  await post("counts/close",finish,owner,409);
  const close={...finish,revision};
  const result=(await post("counts/close",close,owner)).result;
  expect(result).toMatchObject({matched:items.length-1,delta:-1,value:-3500});
  expect((await post("counts/close",close,owner)).result).toEqual(result);
  expect(await stock()).toBe(p.expected-1);
  const rows=(await post("stock/history",{id:p.id},owner)).result;
  expect(rows.filter((r:{note:string})=>r.note.includes("Opname #"+id))).toHaveLength(1);
  const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  expect((await post("reports",{from:day,to:day},owner)).result.count.id).toBe(id);
  expect((await post("reports",{from:"2000-01-01",to:"2000-01-01"},owner)).result.count).toBeNull();
  const fresh=(await post("counts/open",{key:crypto.randomUUID()},owner)).result;
  await post("stock",{id:p.id,type:"restock",quantity:1,expected:p.expected-1,note:"Masuk"},owner);
  await post("counts/close",{...finish,id:fresh.id},owner,409);
  await post("counts/cancel",{id:fresh.id,revision:0},owner);
  expect(await stock()).toBe(p.expected);
});
it("restricts branding to the owner and the six shared presets", async()=>{
  await post("brand",{palette:"pink"},owner,422);
  await post("brand",{palette:"laut"},cashier,403);
  await post("brand",{palette:"laut",logo:photo},owner);
  expect((await post("me",{},cashier)).result.palette).toBe("laut");
  expect((await post("me",{},other)).result.palette).toBe("hutan");
});
