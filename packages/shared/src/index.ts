import { z } from "zod";
export { z };
export const ApiError = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export const Role = z.enum(["owner", "cashier", "superadmin"]);
export const empty = z.object({}).strict();
export const ok = z.object({ ok: z.literal(true) });
export const health = ok.extend({
  env: z.string(),
  monthly_price: z.number(),
  trial_days: z.number(),
});
export const endpoint = <I extends z.ZodTypeAny, O extends z.ZodTypeAny>(
  path: string,
  input: I,
  output: O,
) => ({ path: "/api/" + path, input, output });
export type Endpoint = ReturnType<typeof endpoint>;
export const id = z.number().int().positive().safe();
export const text = (n = 100) => z.string().trim().min(1).max(n);
export const money = z.number().int().min(0).max(999999999999);
export const stamp = z.coerce.date().transform((d) => d.toISOString());
const username = z
  .string()
  .regex(/^[a-zA-Z0-9_]{4,40}$/)
  .toLowerCase();
const secret = z
  .string()
  .min(1)
  .refine((s) => !s.includes("\0") && new TextEncoder().encode(s).length <= 72);
const password = secret.refine(
  (s) => Array.from(s).length >= 10 && /\p{L}/u.test(s) && /\d/.test(s),
);
const account = z.object({ username, password, name: text(80) });
export const register = endpoint(
  "register",
  account
    .extend({ business: text(), phone: z.string().regex(/^\d{9,15}$/) })
    .strict(),
  ok,
);
export const login = endpoint(
  "login",
  z.object({ username: text(255).toLowerCase(), password: secret }).strict(),
  ok,
);
const profile = z.object({
  id,
  name: z.string(),
  role: Role,
  merchant_id: id.nullable(),
  session_version: id,
  business: z.string().nullable(),
  enabled: z.boolean(),
  repairs_enabled: z.boolean().nullable(),
  until: stamp.nullable(),
  paper_width: z.number().nullable(),
  receipt_footer: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  qris_image: z.string().nullable(),
  cashier_discount: z.number().nullable(),
});
export type User = z.output<typeof profile>;
export const me = endpoint("me", empty, profile);
export const logout = endpoint("logout", empty, ok);
export const change = endpoint(
  "password",
  z.object({ current: secret, password }).strict(),
  ok,
);
export const staff = endpoint(
  "staff",
  empty,
  z.array(
    z.object({
      id,
      name: z.string(),
      active: z.boolean(),
      username: z.string().nullable(),
    }),
  ),
);
export const hire = endpoint("staff/add", account.strict(), ok);
export const toggle = endpoint(
  "staff/toggle",
  z.object({ id, active: z.boolean() }).strict(),
  ok,
);
export const logs = endpoint(
  "audit",
  empty,
  z.array(
    z.object({
      action: z.string(),
      created_at: stamp,
      user_id: id.nullable(),
      details: z.unknown(),
    }),
  ),
);
export const businesses = endpoint(
  "admin",
  empty,
  z.array(
    z.object({
      id,
      name: z.string(),
      approval: z.string(),
      phone: z.string().nullable(),
      username: z.string().nullable(),
      until: stamp.nullable(),
      suspended: z.boolean(),
      revision: z.string(),
    }),
  ),
);
export const approve = endpoint(
  "admin/approval",
  z
    .object({ id, revision: text(), action: z.enum(["trial", "reject"]) })
    .strict(),
  ok,
);
