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
  prevent_negative: z.boolean().nullable(),
  logo: z.string().nullable(),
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
export const photo = z.string().max(2800000).base64().nullable().optional();
const distinct = (a: { name: string }[]) =>
  new Set(a.map((x) => x.name.toLowerCase())).size === a.length;
const options = z
  .array(z.object({ name: text(40), price: money.max(9999999) }))
  .max(12);
const attrs = z.object({
  name: text(120),
  description: z.string().max(1000).nullable(),
  category: text(60),
  kind: z.enum(["product", "part", "service"]),
  price: money.min(1).max(999999999),
  cost: money.max(999999999),
  flexible_price: z.boolean(),
  sku: text(60).toUpperCase().nullable(),
  barcode: text(60).nullable(),
  track_stock: z.boolean(),
  low_stock_threshold: money.max(999999999),
  available: z.boolean(),
  active: z.boolean(),
  variants: options.refine(distinct),
  modifiers: z
    .array(
      z.object({
        name: text(40),
        multiple: z.boolean(),
        options: options.min(1).refine(distinct),
      }),
    )
    .max(8)
    .refine(distinct),
});
export const saveProduct = endpoint(
  "products/save",
  attrs
    .extend({
      id: id.optional(),
      stock: money.max(999999999).optional(),
      photo,
    })
    .strict(),
  z.object({ id }),
);
export const archive = endpoint(
  "products/archive",
  z.object({ id, archive: z.boolean() }).strict(),
  ok,
);
export const move = endpoint(
  "stock",
  z
    .object({
      id,
      type: z.enum(["restock", "adjustment"]),
      quantity: money.max(999999999),
      note: text(255),
      expected: z.number().int(),
    })
    .strict(),
  ok,
);
export const movements = endpoint(
  "stock/history",
  z.object({ id }).strict(),
  z.array(
    z.object({
      quantity: z.number(),
      balance: z.number(),
      type: z.string(),
      note: z.string().nullable(),
      created_at: stamp,
    }),
  ),
);
export const product = attrs.extend({
  id,
  cost: money.optional(),
  stock: z.number().int(),
  held: money,
  image: z.string().nullable(),
  archived_at: stamp.nullable(),
  catalog_key: z.string(),
});
export type Product = z.output<typeof product>;
export const catalog = endpoint("products", empty, z.array(product));
export const file = z.object({
  kind: z.enum(["products", "qris", "repairs", "logo"]),
  id: z.coerce.number().int().positive(),
});
export const key = z.string().uuid().toLowerCase();
export const method = z.enum(["cash", "qris"]);
export const line = z
  .object({
    product_id: id,
    catalog_key: z.string().length(64),
    quantity: id.max(999),
    variant: money.max(11).optional(),
    service_price: id.max(999999999).optional(),
    modifiers: z
      .array(z.object({ group: money.max(7), option: money.max(11) }).strict())
      .max(96),
    note: z.string().max(150).optional(),
  })
  .strict();
export type Line = z.output<typeof line>;
export const tender = z.object({
  shift_id: id,
  idempotency_key: key,
  payment_method: method,
  paid: money,
  qris_confirmed: z.boolean(),
});
export const payment = tender
  .extend({
    order_type: z.enum(["dine_in", "takeaway"]),
    discount: money,
    items: z.array(line).min(1).max(100),
  })
  .strict();
export type Payment = z.output<typeof payment>;
export function price(p: Product, l: Line) {
  const options: string[] = [];
  let total = l.service_price ?? p.price;
  if (
    l.service_price !== undefined &&
    !(p.kind === "service" && p.flexible_price)
  )
    return null;
  if (p.variants.length || l.variant !== undefined) {
    const v = p.variants[l.variant ?? -1];
    if (!v) return null;
    total += v.price;
    options.push(v.name);
  }
  const seen = new Set();
  for (const { group, option } of l.modifiers) {
    const g = p.modifiers[group],
      o = g?.options[option],
      k = g?.multiple ? group + ":" + option : group;
    if (!o || seen.has(k)) return null;
    seen.add(k);
    total += o.price;
    options.push(g.name + " · " + o.name);
  }
  return { price: total, options };
}
export const sale = z.object({
  id,
  number: z.string(),
  cashier_name: z.string(),
  payment_method: method,
  order_type: z.string(),
  subtotal: money,
  discount: money,
  total: money,
  deposit: money,
  deposit_method: method.nullable(),
  paid: money,
  change: money,
  status: z.string(),
  created_at: stamp,
  refund_reason: z.string().nullable(),
  repair_reference: z.string().nullable(),
});
export const receipt = sale.extend({
  items: z.array(
    z.object({
      name: z.string(),
      quantity: id,
      price: money,
      options: z.array(z.string()).nullable(),
      note: z.string().nullable(),
    }),
  ),
});
export type Receipt = z.output<typeof receipt>;
export const pay = endpoint("pay", payment, receipt);
export const status = endpoint(
  "pay/status",
  z.object({ key }).strict(),
  receipt.nullable(),
);
export const history = endpoint(
  "sales",
  z
    .object({
      q: z.string().max(40),
      day: z.string().date().optional(),
      method: method.optional(),
      before: id.optional(),
    })
    .strict(),
  z.array(sale),
);
export const readSale = endpoint("receipt", z.object({ id }).strict(), receipt);
export const reverse = endpoint(
  "reverse",
  z
    .object({
      id,
      shift_id: id,
      status: z.enum(["refunded", "cancelled"]),
      reason: text(200),
      returned: z.literal(true),
    })
    .strict(),
  ok,
);
export const shift = z.object({
  id,
  user_id: id,
  name: z.string(),
  opened_at: stamp,
  closed_at: stamp.nullable(),
  opening_cash: money,
  expected: z.number(),
  actual_cash: money.nullable(),
  discrepancy: z.number().nullable(),
  received: money,
  returned: money,
});
export const shifts = endpoint("shifts", empty, z.array(shift));
export const open = endpoint(
  "shifts/open",
  z.object({ cash: money }).strict(),
  z.object({ id }),
);
export const close = endpoint(
  "shifts/close",
  z.object({ id, actual: money, expected: z.number().safe().int() }).strict(),
  ok,
);
export const terminal = endpoint(
  "terminal",
  empty,
  z.object({
    shift: id,
    scope: z.string(),
    products: z.array(product),
    frequent: z.array(id),
  }),
);
export const settings = endpoint(
  "settings",
  z
    .object({
      name: text(),
      phone: z.string().max(30),
      address: z.string().max(500),
      receipt_footer: z.string().max(500),
      paper_width: z.union([z.literal(58), z.literal(80)]),
      cashier_discount: money.max(100),
      prevent_negative: z.boolean(),
      logo: photo,
      qris: photo,
      current: secret.optional(),
    })
    .strict(),
  ok,
);
export const plan = endpoint(
  "admin/plan",
  z
    .object({ monthly_price: id.max(1000000000), trial_days: money.max(365) })
    .strict(),
  ok,
);
export const manage = endpoint(
  "admin/manage",
  z
    .object({
      id,
      revision: text(),
      action: z.enum(["renew", "suspend", "resume"]),
      months: id.max(12),
      note: z.string().max(200),
      amount: money.max(12000000000).optional(),
    })
    .strict(),
  ok,
);
export const changes = endpoint(
  "admin/history",
  z.object({ id }).strict(),
  logs.output,
);
export const report = endpoint(
  "reports",
  z
    .object({ from: z.string().date(), to: z.string().date() })
    .strict()
    .refine((d) => d.from <= d.to),
  z.object({
    rows: z.array(sale.extend({ cost: money, refunded_at: stamp.nullable() })),
    flows: z.array(
      z.object({
        payment_method: method,
        deposits: money,
        returns: money,
        refunds: money,
      }),
    ),
    top: z.array(z.object({ name: z.string(), units: money })),
    low: z.array(z.object({ name: z.string(), stock: z.number() })),
  }),
);
export type Report = z.output<typeof report.output>;
export function totals(rows: Report["rows"]) {
  const done = rows.filter((x) => x.status === "completed");
  const revenue = done.reduce((a, x) => a + x.total, 0),
    cost = done.reduce((a, x) => a + x.cost, 0);
  return {
    revenue,
    cost,
    profit: revenue - cost,
    count: done.length,
    average: done.length ? Math.round(revenue / done.length) : 0,
  };
}
