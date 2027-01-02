import { Buffer } from "node:buffer";
import type { Context, Hono } from "hono";
import { getCookie } from "hono/cookie";
import { me, type User, type Endpoint, type z } from "@pos/shared";
import { transaction, type Env, type Tx } from "./db";
export type API = Hono<{ Bindings: Env }>;
export type C = Context<{ Bindings: Env }>;
export class Invalid extends Error {
  constructor(
    message: string,
    readonly status: 401 | 403 | 409 | 422 | 404 | 429 = 422,
  ) {
    super(message);
  }
}
export function check(
  value: unknown,
  message = "Periksa isian.",
  status?: Invalid["status"],
): asserts value {
  if (!value) throw new Invalid(message, status);
}
export const digest = async (s: string) =>
  Buffer.from(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
  ).toString("hex");
export const token = () =>
  crypto.randomUUID().replaceAll("-", "") +
  crypto.randomUUID().replaceAll("-", "").slice(0, 16);
export const cookie = "__Host-pos";
export async function audit(
  sql: Tx,
  merchant: number | null,
  user: number | null,
  action: string,
  details: object = {},
) {
  await sql`insert into audit_logs(merchant_id,user_id,action,details,created_at,updated_at) values(${merchant},${user},${action},${JSON.stringify(details)}::json,now(),now())`;
}
type Access = "public" | "account" | "shop" | "owner" | "admin" | `perm:${string}`;
export async function authorize(c: C, sql: Tx, access: Access) {
  const hash = await digest(getCookie(c, cookie) || "");
  const [session] =
    await sql`select u.merchant_id,u.id from pos_sessions s join users u on u.id=s.user_id where s.token_hash=${hash} and s.expires_at>now()`;
  check(session, "Silakan masuk kembali.", 401);
  const m = session.merchant_id;
  if (m) await sql`select id from merchants where id=${m} for update`;
  const [user] =
    await sql`select u.id,u.role,u.name,u.username,u.google_email,u.session_version,u.merchant_id,u.permissions,m.name business,m.logo,m.pos_palette palette,m.prevent_negative,m.repairs_enabled,m.phone,m.address,m.paper_width,m.receipt_footer,m.qris_image,m.cashier_discount,
 coalesce(m.subscription_ends_at,m.trial_ends_at) until,
 coalesce(m.approval='approved' and m.suspended_at is null and coalesce(m.subscription_ends_at,m.trial_ends_at)>now(),false) enabled
 from users u join pos_sessions s on s.user_id=u.id and s.session_version=u.session_version
 left join merchants m on m.id=u.merchant_id
 where u.id=${session.id} and u.merchant_id is not distinct from ${m} and u.active and s.token_hash=${hash} and s.expires_at>now() for update of u,s`;
  check(user, "Sesi tidak berlaku.", 401);
  const u = me.output.parse(user);
  check(u.role === "superadmin" ? m === null : !!m, "Akun tidak valid.", 403);
  if (u.role === "owner")
    u.permissions = { dashboard: true, katalog: true, stok: true, laporan: true, servis: true, diskon: true, refund: true };
  if (access !== "account")
    check(
      access === "admin"
        ? u.role === "superadmin"
        : u.enabled && !!m && (access === "shop" || u.role === "owner" ||
            (access.startsWith("perm:") &&
              access.slice(5).split("|").some((k) => u.permissions[k as keyof typeof u.permissions]))),
      "Akses dibatasi.",
      403,
    );
  return u;
}
export function route<E extends Endpoint, A extends Access>(
  app: API,
  e: E,
  access: A,
  fn: (
    sql: Tx,
    d: z.output<E["input"]>,
    user: A extends "public"
      ? null
      : A extends "shop" | "owner" | `perm:${string}`
        ? User & { merchant_id: number }
        : User,
    c: C,
  ) => Promise<unknown>,
) {
  app.post(e.path, async (c) => {
    check(c.req.header("content-type")?.startsWith("application/json"));
    const parsed = e.input.safeParse(await c.req.json().catch(() => null));
    check(parsed.success, "Periksa format isian.");
    const result = await transaction(c.env, async (sql) => {
      const u = access === "public" ? null : await authorize(c, sql, access);
      return e.output.parse(
        await fn(
          sql,
          parsed.data as z.output<E["input"]>,
          u as Parameters<typeof fn>[2],
          c,
        ),
      );
    });
    return c.json(result);
  });
}
