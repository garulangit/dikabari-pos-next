// Isolated, disposable demo. No URL or database credentials accepted from the environment.
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import Postgres from "embedded-postgres";
import postgres from "postgres";
import { hash } from "bcryptjs";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
const port = 20000 + Math.floor(Math.random() * 20000),
  password = randomUUID();
const databaseDir = mkdtempSync(tmpdir() + "/dikabari-demo-");
const cluster = new Postgres({
  port,
  password,
  databaseDir,
  persistent: false,
  onLog: () => {},
  postgresFlags: ["-h", "127.0.0.1", "-k", tmpdir()],
});
const endpoint = new URL("postgres://127.0.0.1/postgres");
endpoint.port = String(port);
endpoint.username = "postgres";
endpoint.password = password;
await cluster.initialise();
await cluster.start();
let worker: Miniflare | undefined;
const file = databaseDir + "/login";
process.on("exit", () => rmSync(file, { force: true }));
try {
  const sql = postgres(endpoint.href);
  try {
    for (const name of [
      "test/fixture.sql",
      "../../packages/db/migrations/001_sessions.sql",
      "../../packages/db/migrations/002_payment_requests.sql",
      "../../packages/db/migrations/003_notifications.sql",
      "../../packages/db/migrations/008_option_groups.sql",
      "../../packages/db/migrations/009_choose_on_click.sql",
      "../../packages/db/migrations/010_notification_dismissals.sql",
      "../../packages/db/migrations/011_google_login.sql",
      "../../packages/db/migrations/013_inventory_brand.sql",
      "../../packages/db/migrations/012_payment_reviews.sql",
    ])
      await sql.unsafe(readFileSync(name, "utf8"));
    const demo = "Demo9" + randomUUID();
    await sql`insert into users(name,username,role,password) values('Admin demo','admin','superadmin',${await hash(demo, 12)})`;
    writeFileSync(file, demo, { mode: 0o600, flag: "wx" });
  } finally {
    await sql.end();
  }
  worker = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      scriptPath: "dist/index.js",
      host: "127.0.0.1",
      port: 8787,
      compatibilityDate: "2026-05-01",
      compatibilityFlags: ["nodejs_compat"],
      hyperdrives: { DB: endpoint.href },
      r2Buckets: ["FILES"],
      bindings: {
        APP_ENV: "local",
        WEB_ORIGIN: "http://localhost:5173",
        DRAFT_SECRET: randomUUID(),
      },
    }),
  );
  await worker.ready;
  if (!(await worker.dispatchFetch("http://localhost/api/health")).ok)
    throw Error("Demo health failed");
  console.log("Demo lokal siap. Kata sandi sementara admin ada di", file);
  await new Promise<void>((resolve) => {
    process.once("SIGTERM", () => resolve());
    process.once("SIGINT", () => resolve());
  });
  rmSync(file, { force: true });
} finally {
  await worker?.dispose();
  await cluster.stop();
}
