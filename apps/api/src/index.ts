import { inventory } from "./routes/inventory";
import { backup } from "./lib/backup";
import { security } from "./lib/security";
import { repairs } from "./routes/repairs";
import { reports } from "./routes/reports";
import { sales } from "./routes/sales";
import { files } from "./lib/files";
import { catalog } from "./routes/catalog";
import { notifications } from "./routes/notifications";
import { auth } from "./routes/auth";
import { Invalid } from "./lib/router";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { health } from "@pos/shared";
import { transaction, type Env } from "./lib/db";
export const app = new Hono<{ Bindings: Env }>();
app.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  c.header("X-Content-Type-Options", "nosniff");
  if (c.req.method === "POST" && c.req.header("origin") !== c.env.WEB_ORIGIN)
    return c.json(
      { error: { code: "origin", message: "Asal permintaan ditolak" } },
      403,
    );
  await next();
});
app.use(
  "*",
  cors({
    origin: (_, c) => c.env.WEB_ORIGIN,
    credentials: true,
    allowHeaders: ["Content-Type", "X-Turnstile"],
    allowMethods: ["GET", "POST", "OPTIONS"],
  }),
);
security(app);
app.get("/api/health", async (c) =>
  c.json(
    health.parse({
      ok: true,
      env: c.env.APP_ENV,
      ...(await transaction(
        c.env,
        async (sql) =>
          (
            await sql`select monthly_price,trial_days from platforms where id=1`
          )[0],
      )),
    }),
  ),
);
auth(app);
repairs(app);
reports(app);
sales(app);
files(app);
catalog(app);
inventory(app);
notifications(app);
app.notFound((c) =>
  c.json({ error: { code: "not_found", message: "Tidak ditemukan" } }, 404),
);
app.onError((err, c) => {
  if (err instanceof Invalid)
    return c.json(
      { error: { code: "rejected", message: err.message } },
      err.status,
    );
  if ("code" in err && err.code === "23505")
    return c.json(
      { error: { code: "duplicate", message: "Data sudah digunakan." } },
      409,
    );
  console.error(err.name, "code" in err ? err.code : "internal");
  return c.json(
    { error: { code: "internal", message: "Layanan tidak tersedia" } },
    503,
  );
});
export default {
  fetch: app.fetch,
  async scheduled(_: ScheduledController, env: Env) {
    await backup(env);
  },
};
