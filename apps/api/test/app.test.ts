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
