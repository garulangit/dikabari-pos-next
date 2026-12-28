import { hash, compare } from "bcryptjs";
import { setCookie, deleteCookie, getCookie } from "hono/cookie";
import * as s from "@pos/shared";
import {
  route,
  token,
  check,
  digest,
  cookie,
  audit,
  type API,
} from "../lib/router";
import { transaction, type Tx } from "../lib/db";
import { authorize } from "../lib/router";
export async function verify(sql: Tx, u: s.User, current: string) {
  const [r] =
    await sql`select password from users where id=${u.id} and merchant_id is not distinct from ${u.merchant_id}`;
  check(await compare(current, r.password), "Kata sandi salah.");
}
export function auth(app: API) {
  route(app, s.forgot, "public", async (sql, d, _, c) => {
    const mail = c.env.MAIL,
      from = c.env.MAIL_FROM;
    check(mail && from, "Pemulihan email belum dikonfigurasi.");
    const [u] =
      await sql`select id,merchant_id from users where email=${d.email} and active for update`;
    if (u) {
      const secret = token();
      const rows =
        await sql`insert into password_reset_tokens(email,token,created_at) values(${d.email},${await digest(secret)},now()) on conflict(email) do update set token=excluded.token,created_at=now() where password_reset_tokens.created_at<now()-interval '1 minute'`;
      if (rows.count) {
        const url = c.env.WEB_ORIGIN + "/reset-password#" + secret;
        try {
          await mail.send({
            from,
            to: d.email,
            subject: "Pulihkan akun DIKABARI POS",
            text:
              "Buka tautan berikut dalam 60 menit untuk mengganti kata sandi. Abaikan jika Anda tidak memintanya.\n" +
              url,
          });
          await audit(sql, u.merchant_id, null, "account.reset_requested", {
            id: u.id,
          });
        } catch {
          console.error("Email recovery unavailable");
        }
      }
    }
    return { ok: true };
  });
  route(app, s.reset, "public", async (sql, d, _, c) => {
    const [u] =
      await sql`select id,merchant_id from users where email=${d.email} and active for update`;
    check(
      u &&
        (
          await sql`delete from password_reset_tokens where email=${d.email} and token=${await digest(d.token)} and created_at>now()-interval '60 minutes'`
        ).count,
      "Tautan salah atau kedaluwarsa.",
    );
    await sql`update users set password=${await hash(d.password, c.env.APP_ENV === "test" ? 4 : 12)},session_version=session_version+1,updated_at=now() where id=${u.id} and merchant_id is not distinct from ${u.merchant_id}`;
    await audit(sql, u.merchant_id, u.id, "account.reset");
    return { ok: true };
  });
  route(app, s.changeStaff, "owner", async (sql, d, u, c) => {
    await verify(sql, u, d.current);
    const patch = d.password
      ? {
          ...(d.permissions ? { permissions: sql.json(d.permissions) } : {}),
          name: d.name,
          password: await hash(d.password, c.env.APP_ENV === "test" ? 4 : 12),
        }
      : { name: d.name, ...(d.permissions ? { permissions: sql.json(d.permissions) } : {}) };
    const [r] =
      await sql`update users set ${sql(patch)},session_version=session_version+1,updated_at=now() where merchant_id=${u.merchant_id} and id=${d.id} and role='cashier' returning email`;
    check(r, "Kasir tidak ditemukan.", 404);
    if (r.email)
      await sql`delete from password_reset_tokens where email=${r.email}`;
    await audit(sql, u.merchant_id, u.id, "staff.updated", {
      id: d.id,
      passwordChanged: !!d.password,
    });
    return { ok: true };
  });

  route(app, s.register, "public", async (sql, d, _, c) => {
    const pass = await hash(d.password, c.env.APP_ENV === "test" ? 4 : 12);
    const [m] =
      await sql`insert into merchants(name,phone,approval,created_at,updated_at) values(${d.business},${d.phone},'pending',now(),now()) returning id`;
    const [u] =
      await sql`insert into users(merchant_id,name,username,password,active,role,created_at,updated_at) values(${m.id},${d.name},${d.username},${pass},false,'owner',now(),now()) returning id`;
    await audit(sql, m.id, null, "account.register", { owner: u.id });
    return { ok: true };
  });
  route(app, s.login, "public", async (sql, d, _, c) => {
    const [u] =
      await sql`select u.*,m.approval,m.suspended_at from users u left join merchants m on m.id=u.merchant_id where u.username=${d.username} or u.email=${d.username} limit 1`;
    const valid = u
      ? await compare(d.password, u.password)
      : await hash(d.password, c.env.APP_ENV === "test" ? 4 : 12).then(
          () => false,
        );
    check(
      valid &&
        u.active &&
        (!u.merchant_id || (u.approval === "approved" && !u.suspended_at)),
      "Akun belum aktif atau data masuk salah.",
      401,
    );
    const t = token();
    await sql`insert into pos_sessions values(${await digest(t)},${u.id},${u.session_version},now()+interval '12 hours')`;
    setCookie(c, cookie, t, {
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: c.env.APP_ENV === "staging" ? "None" : "Lax",
      maxAge: 43200,
    });
    await audit(sql, u.merchant_id, u.id, "account.login");
    return { ok: true };
  });
  route(app, s.me, "account", async (_, __, u) => u);
  route(app, s.heartbeat, "shop", async (_, __, u, c) => {
    const signalToken = c.env.CLOUD_SIGNAL_TOKEN;
    if (signalToken && signalToken.length >= 32) {
      const send = fetch("https://cloud.dikabari.my.id/api/signal/pos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + signalToken,
        },
        body: JSON.stringify({ account: String(u.merchant_id), time: Date.now() }),
        signal: AbortSignal.timeout(3000),
      }).then(() => undefined).catch(() => undefined);
      try { c.executionCtx.waitUntil(send); } catch { await send; }
    }
    return { ok: true };
  });
  route(app, s.logout, "account", async (sql, _, u, c) => {
    await sql`delete from pos_sessions where token_hash=${await digest(getCookie(c, cookie) || "")} and user_id=${u.id}`;
    deleteCookie(c, cookie, { path: "/", secure: true });
    await audit(sql, u.merchant_id, u.id, "account.logout");
    return { ok: true };
  });
  route(app, s.change, "account", async (sql, d, u) => {
    await verify(sql, u, d.current);
    await sql`update users set password=${await hash(d.password, 12)},session_version=session_version+1,updated_at=now() where id=${u.id} and merchant_id is not distinct from ${u.merchant_id}`;
    check(d.current !== d.password, "Gunakan kata sandi berbeda.");
    await sql`delete from password_reset_tokens where email=(select email from users where id=${u.id} and merchant_id is not distinct from ${u.merchant_id})`;
    await audit(sql, u.merchant_id, u.id, "account.password");
    return { ok: true };
  });
  route(app, s.googleUnlink, "account", async (sql, d, u) => {
    check(u.username, "Akun ini hanya bisa masuk dengan Google, jadi tautannya tidak bisa dilepas.");
    check(u.google_email, "Akun Google belum tertaut.");
    await verify(sql, u, d.current);
    const rows = await sql`update users set google_sub=null,google_email=null,updated_at=now() where id=${u.id} and merchant_id is not distinct from ${u.merchant_id} and google_sub is not null`;
    check(rows.count, "Akun Google belum tertaut.");
    await audit(sql, u.merchant_id, u.id, "account.google_unlinked");
    return { ok: true };
  });
  route(
    app,
    s.logs,
    "owner",
    async (sql, _, u) =>
      sql`select action,user_id,created_at,details from audit_logs where merchant_id=${u.merchant_id} order by id desc limit 100`,
  );
  route(
    app,
    s.staff,
    "owner",
    async (sql, _, u) =>
      sql`select id,name,username,email,active,permissions from users where merchant_id=${u.merchant_id} and role='cashier' order by name`,
  );
  route(app, s.hire, "owner", async (sql, d, u, c) => {
    await verify(sql, u, d.current);
    const email = d.username.includes("@");
    const [r] =
      await sql`insert into users(merchant_id,role,name,username,email,password,permissions,created_at,updated_at) values(${u.merchant_id},'cashier',${d.name},${email ? null : d.username},${email ? d.username : null},${await hash(d.password, c.env.APP_ENV === "test" ? 4 : 12)},${sql.json(d.permissions ?? { diskon: true })},now(),now()) returning id`;
    await audit(sql, u.merchant_id, u.id, "staff.add", { id: r.id });
    return { ok: true };
  });
  route(app, s.toggle, "owner", async (sql, d, u) => {
    const rows =
      await sql`update users set active=${d.active},session_version=session_version+1,updated_at=now() where merchant_id=${u.merchant_id} and role='cashier' and id=${d.id}`;
    check(rows.count, "Kasir tidak ditemukan.", 404);
    await audit(sql, u.merchant_id, u.id, "staff.toggle", d);
    return { ok: true };
  });
  route(
    app,
    s.businesses,
    "admin",
    async (sql) =>
      sql`select m.id,m.name,m.phone,m.approval,u.username,coalesce(m.subscription_ends_at,m.trial_ends_at) until,m.suspended_at is not null suspended,m.xmin::text revision from merchants m left join users u on u.merchant_id=m.id and u.role='owner' order by m.id desc`,
  );
  route(app, s.approve, "admin", async (sql, d, u) => {
    const [{ trial_days }] =
      await sql`select trial_days from platforms where id=1`;
    const yes = d.action === "trial";
    check(!yes || trial_days, "Uji coba nonaktif.");
    const rows =
      await sql`update merchants set approval=${yes ? "approved" : "rejected"},trial_ends_at=case when ${yes} then now()+make_interval(days=>${trial_days}) end,updated_at=now() where id=${d.id} and xmin::text=${d.revision} and approval='pending'`;
    check(rows.count, "Status berubah.", 409);
    if (yes)
      await sql`update users set active=true where merchant_id=${d.id} and role='owner'`;
    await audit(sql, d.id, u.id, "platform." + d.action, { trial_days });
    return { ok: true };
  });
  // --- Login Google -------------------------------------------------------
  // Mati rapi bila GOOGLE_CLIENT_ID/SECRET belum dipasang di Worker:
  // config.enabled=false, tombol di web tidak tampil, start/callback 503.
  const googleOn = (c: { env: { GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string } }) =>
    !!(c.env.GOOGLE_CLIENT_ID && c.env.GOOGLE_CLIENT_SECRET);
  const redirectUri = (c: { env: { GOOGLE_REDIRECT_ORIGIN?: string }; req: { url: string } }) =>
    (c.env.GOOGLE_REDIRECT_ORIGIN || new URL(c.req.url).origin) + "/api/auth/google/callback";
  const stateCookie = "__Host-pos-google-state";
  const pendingCookie = "__Host-pos-google-pending";
  async function startSession(sql: Tx, c: Parameters<Parameters<typeof route>[3]>[3], u: { id: number; session_version: number; merchant_id: number | null }) {
    const t = token();
    await sql`insert into pos_sessions values(${await digest(t)},${u.id},${u.session_version},now()+interval '12 hours')`;
    setCookie(c, cookie, t, {
      path: "/", secure: true, httpOnly: true,
      sameSite: c.env.APP_ENV === "staging" ? "None" : "Lax", maxAge: 43200,
    });
    await audit(sql, u.merchant_id, u.id, "account.login_google");
  }
  app.get("/api/auth/google/config", (c) => c.json({ enabled: googleOn(c) }));
  app.get("/api/auth/google/start", async (c) => {
    if (!googleOn(c)) return c.redirect(c.env.WEB_ORIGIN + "/login?google=off");
    const mode = c.req.query("mode") === "link" ? "link" : "login";
    const state = token();
    setCookie(c, stateCookie, state + "." + mode, {
      path: "/", secure: true, httpOnly: true, sameSite: "Lax", maxAge: 600,
    });
    const q = new URLSearchParams({
      client_id: c.env.GOOGLE_CLIENT_ID!,
      redirect_uri: redirectUri(c),
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });
    return c.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + q);
  });
  app.get("/api/auth/google/callback", async (c) => {
    const back = (q: string) => c.redirect(c.env.WEB_ORIGIN + "/login?" + q);
    if (!googleOn(c)) return back("google=off");
    const saved = getCookie(c, stateCookie) || "";
    deleteCookie(c, stateCookie, { path: "/", secure: true });
    const [state, mode] = saved.split(".");
    if (!state || state !== c.req.query("state") || !c.req.query("code"))
      return back("google=gagal");
    let profile: { sub?: string; email?: string; email_verified?: boolean; name?: string };
    try {
      const tok = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: c.req.query("code")!,
          client_id: c.env.GOOGLE_CLIENT_ID!,
          client_secret: c.env.GOOGLE_CLIENT_SECRET!,
          redirect_uri: redirectUri(c),
          grant_type: "authorization_code",
        }),
        signal: AbortSignal.timeout(8000),
      });
      const tokens = await tok.json<{ access_token?: string }>();
      if (!tok.ok || !tokens.access_token) return back("google=gagal");
      const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: "Bearer " + tokens.access_token },
        signal: AbortSignal.timeout(8000),
      });
      profile = await info.json();
      if (!info.ok) return back("google=gagal");
    } catch { return back("google=gagal"); }
    const sub = profile.sub, email = profile.email?.toLowerCase();
    if (!sub || !email || profile.email_verified !== true) return back("google=gagal");
    return transaction(c.env, async (sql) => {
      // Tautkan ke akun yang sedang login.
      if (mode === "link") {
        let me;
        try { me = await authorize(c, sql, "account"); } catch { return back("google=login-dulu"); }
        const [taken] = await sql`select id from users where google_sub=${sub} and id<>${me.id}`;
        if (taken) return back("google=sudah-tertaut");
        await sql`update users set google_sub=${sub},google_email=${email},updated_at=now() where id=${me.id} and merchant_id is not distinct from ${me.merchant_id}`;
        await audit(sql, me.merchant_id, me.id, "account.google_linked");
        return c.redirect(c.env.WEB_ORIGIN + "/#/akun?google=tertaut");
      }
      // Akun tertaut, atau akun lama dengan email sama (tautkan otomatis).
      let [u] = await sql`select u.*,m.approval,m.suspended_at,m.name as business_name from users u left join merchants m on m.id=u.merchant_id where u.google_sub=${sub} limit 1`;
      if (!u) {
        [u] = await sql`select u.*,m.approval,m.suspended_at,m.name as business_name from users u left join merchants m on m.id=u.merchant_id where lower(u.email)=${email} and u.google_sub is null limit 1`;
        if (u) {
          await sql`update users set google_sub=${sub},google_email=${email},updated_at=now() where id=${u.id}`;
          await audit(sql, u.merchant_id, u.id, "account.google_linked");
        }
      }
      if (u) {
        if (!u.active || (u.merchant_id && (u.approval !== "approved" || u.suspended_at))) {
          const q = new URLSearchParams({
            google: u.approval === "pending" || !u.merchant_id ? "menunggu" : "belum-aktif",
            email,
            ...(u.business_name ? { usaha: u.business_name } : {}),
          });
          return back(q.toString());
        }
        await startSession(sql, c, { id: u.id, session_version: u.session_version, merchant_id: u.merchant_id });
        return c.redirect(c.env.WEB_ORIGIN + "/");
      }
      // Akun Google baru: simpan identitas tertunda, lanjut daftar usaha.
      const pending = token();
      await sql`delete from pos_google_pending where google_sub=${sub} or expires_at<now()`;
      await sql`insert into pos_google_pending values(${await digest(pending)},${sub},${email},${profile.name || email},now()+interval '30 minutes')`;
      setCookie(c, pendingCookie, pending, {
        path: "/", secure: true, httpOnly: true, sameSite: "Lax", maxAge: 1800,
      });
      return c.redirect(c.env.WEB_ORIGIN + "/register?google=baru");
    });
  });
  route(app, s.googleRegister, "public", async (sql, d, _, c) => {
    check(googleOn(c), "Login Google belum dikonfigurasi.", 422);
    const pending = getCookie(c, pendingCookie) || "";
    const [g] = await sql`delete from pos_google_pending where token_hash=${await digest(pending)} and expires_at>now() returning google_sub,email,name`;
    check(g, "Sesi Google kedaluwarsa. Ulangi masuk dengan Google.", 401);
    const [m] = await sql`insert into merchants(name,phone,approval,created_at,updated_at) values(${d.business},${d.phone},'pending',now(),now()) returning id`;
    const [u] = await sql`insert into users(merchant_id,name,username,email,password,active,role,google_sub,google_email,created_at,updated_at) values(${m.id},${g.name},null,${g.email},${await hash(token(), c.env.APP_ENV === "test" ? 4 : 12)},false,'owner',${g.google_sub},${g.email},now(),now()) returning id`;
    deleteCookie(c, pendingCookie, { path: "/", secure: true });
    await audit(sql, m.id, null, "account.register_google", { owner: u.id });
    return { ok: true, email: g.email, business: d.business };
  });

}
