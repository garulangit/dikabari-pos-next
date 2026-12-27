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
import type { Tx } from "../lib/db";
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
}
