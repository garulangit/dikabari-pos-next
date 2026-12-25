import { bodyLimit } from "hono/body-limit";
import { check, type API } from "./router";
export function security(app: API) {
  app.use(
    "*",
    bodyLimit({
      maxSize: 3000000,
      onError: (c) =>
        c.json(
          { error: { code: "size", message: "Permintaan terlalu besar." } },
          413,
        ),
    }),
  );
  app.use("/api/*", async (c, next) => {
    if (c.req.method !== "POST") return next();
    const path = c.req.path;
    const account = path === "/api/login" || path === "/api/register";
    const publicRoute = path.startsWith("/api/public/");
    const local = c.env.APP_ENV === "test" || c.env.APP_ENV === "local" || !c.env.TURNSTILE_SECRET;
    const ip = c.req.header("CF-Connecting-IP") || "unknown";
    if (
      !local &&
      (account ||
        publicRoute ||
        [
          "/api/password",
          "/api/forgot",
          "/api/reset",
          "/api/staff/change",
          "/api/staff/add",
          "/api/settings",
        ].includes(path))
    ) {
      const limit = publicRoute ? c.env.PUBLIC_LIMIT : c.env.AUTH_LIMIT;
      check(
        (await limit.limit({ key: ip + ":" + path })).success,
        "Terlalu banyak percobaan. Tunggu satu menit.",
        429,
      );
    }
    if (account && !local) {
      const challenge = c.req.header("X-Turnstile");
      check(
        challenge && challenge.length <= 2048 && c.env.TURNSTILE_SECRET,
        "Selesaikan verifikasi keamanan.",
        403,
      );
      const res = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: c.env.TURNSTILE_SECRET,
            response: challenge,
            remoteip: ip,
          }),
          signal: AbortSignal.timeout(6000),
        },
      );
      const result = await res.json<{
        success: boolean;
        hostname: string;
        action: string;
      }>();
      check(
        res.ok &&
          result.success === true &&
          result.hostname === new URL(c.env.WEB_ORIGIN).hostname &&
          result.action === path.slice(5),
        "Verifikasi tidak sah atau kedaluwarsa.",
        403,
      );
    }
    await next();
  });
}
