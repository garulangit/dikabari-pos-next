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
    { name: "Kasir", username: "kasir", password: pass },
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
      let drop = true;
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
          if (path === "/api/pay" && drop) {
            drop = false;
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
      const click = (name: string) =>
        page.getByRole("button", { name, exact: true }).click();
      await page.getByText("Kopi", { exact: true }).click();
      await page.getByLabel("Varian").selectOption("0");
      await click("Tambah ke pesanan");
      await click("Tahan");
      await page.waitForTimeout(150);
      await page.reload();
      await page.getByText(/Tertahan/).click();
      await page.getByText(/Lanjut 1/).click();
      await click("Pas");
      await click("Bayar Rp12.000");
      await page.getByText(/belum pasti/).waitFor();
      await page.reload();
      await click("Cek status pembayaran");
      await page.locator(".paper").waitFor();
      expect(await page.locator(".paper").innerText()).toContain(
        "TOTAL Rp12.000",
      );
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
  const sale = (await post("repairs/settle", pay, owner)).result;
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
