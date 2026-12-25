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
