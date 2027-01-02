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
export const googleRegister = endpoint(
  "auth/google/register",
  z.object({ business: text(), phone: z.string().regex(/^\d{9,15}$/) }).strict(),
  ok.extend({ email: z.string().email(), business: text() }),
);
export const login = endpoint(
  "login",
  z.object({ username: text(255).toLowerCase(), password: secret }).strict(),
  ok,
);
export const permKeys = [
  "dashboard",
  "katalog",
  "stok",
  "laporan",
  "servis",
  "diskon",
  "refund",
] as const;
export type PermKey = (typeof permKeys)[number];
export const permissions = z
  .object({
    dashboard: z.boolean().optional(),
    katalog: z.boolean().optional(),
    stok: z.boolean().optional(),
    laporan: z.boolean().optional(),
    servis: z.boolean().optional(),
    diskon: z.boolean().optional(),
    refund: z.boolean().optional(),
  })
  .strict()
  .transform((p) => ({
    dashboard: !!p.dashboard,
    katalog: !!p.katalog,
    stok: !!p.stok,
    laporan: !!p.laporan,
    servis: !!p.servis,
    diskon: p.diskon !== false,
    refund: !!p.refund,
  }));
export type Permissions = z.output<typeof permissions>;
export const palette = z.enum(["hutan","laut","nila","anggur","tanah","batu"]);
const profile = z.object({
  palette: palette.nullish().transform(p=>p??"hutan"),
  permissions: permissions
    .nullable()
    .transform((p) => p ?? permissions.parse({})),
  prevent_negative: z.boolean().nullable(),
  logo: z.string().nullable(),
  id,
  name: z.string(),
  username: z.string().nullable(),
  google_email: z.string().email().nullable(),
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
export const heartbeat = endpoint("heartbeat", empty, ok);
export const change = endpoint(
  "password",
  z.object({ current: secret, password }).strict(),
  ok,
);
export const googleUnlink = endpoint(
  "auth/google/unlink",
  z.object({ current: secret }).strict(),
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
      email: z.string().nullable(),
      username: z.string().nullable(),
      permissions: permissions
        .nullable()
        .transform((p) => p ?? permissions.parse({})),
    }),
  ),
);
export const hire = endpoint(
  "staff/add",
  account
    .extend({
      permissions: permissions.optional(),
      current: secret,
      username: z.union([username, z.string().email().toLowerCase()]),
    })
    .strict(),
  ok,
);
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
// Grup topping usaha nyata bisa puluhan opsi (mis. topping seblak).
const groupOptions = z
  .array(
    z.object({
      name: text(40),
      price: money.max(9999999),
      // Foto opsi (mis. topping): produk berfoto milik usaha yang sama,
      // ditampilkan kotak-kotak bergambar di dialog pilihan kasir.
      image_product_id: id.optional(),
    }),
  )
  .max(48);
const attrs = z.object({
  name: text(120),
  description: z.string().max(1000).nullable(),
  category: text(60),
  kind: z.enum(["product", "part", "service"]),
  // Tanda pemakaian: jual di kasir, pakai di servis, atau dua-duanya.
  // Default "both" supaya produk lama (sebelum kolom ada) tetap tampil di keduanya.
  usage: z.enum(["sale", "service", "both"]).default("both"),
  // Menu selera: ketuk di kasir langsung membuka pilihan (topping dll).
  // Menu biasa (false) langsung masuk pesanan dengan bawaan; pilihan
  // diubah lewat ikon pensil di baris pesanan.
  choose_on_click: z.boolean().default(false),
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
        // Grup wajib (mis. Ukuran/Kemanisan/Level): kasir harus memilih
        // sebelum item masuk pesanan. Grup lama tanpa tanda = opsional.
        required: z.boolean().default(false),
        options: groupOptions.min(1).refine(distinct),
      }),
    )
    .max(8)
    .refine(distinct),
  // Grup pilihan template (tab Grup Pilihan) yang ditempel ke produk ini.
  // Isinya digabung API ke modifiers; selisih harga nempel di grup.
  option_group_ids: z.array(id).max(8).default([]),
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
// Grup pilihan template: dibuat sekali, ditempel ke banyak produk.
export const optionGroup = z.object({
  id,
  name: text(40),
  multiple: z.boolean(),
  required: z.boolean(),
  options: groupOptions.min(1).refine(distinct),
  product_count: money,
});
export type OptionGroup = z.output<typeof optionGroup>;
export const optionGroups = endpoint(
  "option-groups",
  empty,
  z.array(optionGroup),
);
export const saveOptionGroup = endpoint(
  "option-groups/save",
  z
    .object({
      id: id.optional(),
      name: text(40),
      multiple: z.boolean(),
      required: z.boolean(),
      options: groupOptions.min(1).refine(distinct),
    })
    .strict(),
  z.object({ id }),
);
export const deleteOptionGroup = endpoint(
  "option-groups/delete",
  z.object({ id }).strict(),
  ok,
);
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
      .array(z.object({ group: money.max(7), option: money.max(47) }).strict())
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
  const chosen = new Map<number, number>();
  for (const { group, option } of l.modifiers) {
    chosen.set(group, (chosen.get(group) || 0) + 1);
    const g = p.modifiers[group],
      o = g?.options[option],
      k = g?.multiple ? group + ":" + option : group;
    if (!o || seen.has(k)) return null;
    seen.add(k);
    total += o.price;
    options.push(g.name + " · " + o.name);
  }
  // Grup wajib tidak boleh kosong; pilih-satu wajib tepat satu.
  for (const [i, g] of p.modifiers.entries()) {
    if (!g.required) continue;
    const n = chosen.get(i) || 0;
    if (g.multiple ? n < 1 : n !== 1) return null;
  }
  return { price: total, options };
}
// Pilihan bawaan kasir: opsi pertama tiap grup wajib pilih-satu,
// supaya pesanan standar cukup satu ketuk.
export function defaultModifiers(p: Product) {
  return p.modifiers.flatMap((g, group) =>
    g.required && !g.multiple ? [{ group, option: 0 }] : [],
  );
}
export const queueLabel = (n: number | null | undefined) =>
  n ? "A" + String(n).padStart(3, "0") : null;
export const sale = z.object({
  id,
  number: z.string(),
  queue_number: z.number().int().positive().nullable(),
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
  z.object({ id, actual: money, carry: z.array(id).optional(), expected: z.number().safe().int() }).strict(),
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
    next_queue: id,
    unresolved: money.default(0),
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
export const reason = z.enum(["rusak", "hilang", "salah catat", "kedaluwarsa"]);
export const countSummary = z.object({
  id, state:z.enum(["open","closed","cancelled"]), opened_at:stamp, closed_at:stamp.nullable(),
  revision:money, matched:money.nullable(), delta:z.number().int().nullable(), value:z.number().int().nullable(),
  opened_by:id, closed_by:id.nullable()
});
const countLine=z.object({id,actual:money.max(999999999).nullable(),reason:reason.optional()}).strict();
export const countDetail=countSummary.extend({items:z.array(countLine.extend({
  name:z.string(), expected:z.number().int(), cost:money
}).strip())});
export type Count = z.output<typeof countDetail>;
const countEdit=z.object({id,revision:money}).strict();
const countWrite=countEdit.extend({items:z.array(countLine).min(1)});
export const counts=endpoint("counts",empty,z.array(countSummary));
export const readCount=endpoint("counts/read",z.object({id}).strict(),countDetail);
export const openCount=endpoint("counts/open",z.object({key}).strict(),countDetail);
export const saveCount=endpoint("counts/save",countWrite,countDetail);
export const closeCount=endpoint("counts/close",countWrite,countDetail);
export const cancelCount=endpoint("counts/cancel",countEdit,ok);
export const setBrand=endpoint("brand",z.object({palette,logo:photo}).strict(),ok);

export const report = endpoint(
  "reports",
  z
    .object({ from: z.string().date(), to: z.string().date() })
    .strict()
    .refine((d) => d.from <= d.to),
  z.object({
    count: countSummary.nullable().default(null),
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
// Empat tahap sederhana; status lama tetap diterima demi tiket yang sudah ada.
export const stages = {
  requested: "Pengajuan",
  request_rejected: "Pengajuan ditolak",
  received: "Diterima",
  queued: "Diterima",
  inspecting: "Dikerjakan",
  approval: "Menunggu persetujuan",
  rejected: "Biaya ditolak",
  waiting_parts: "Dikerjakan",
  repairing: "Dikerjakan",
  testing: "Dikerjakan",
  ready: "Siap diambil",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  unrepairable: "Tidak dapat diperbaiki",
};
const state = z.enum(
  Object.keys(stages) as [keyof typeof stages, ...(keyof typeof stages)[]],
);
export const terminalStates = ["completed", "cancelled", "unrepairable", "request_rejected"];
export function next(t: {
  status: keyof typeof stages;
  sale_id: number | null;
  decision: string | null;
  deposit: number;
}) {
  if (terminalStates.includes(t.status) || t.status === "requested") return [];
  if (t.sale_id) return t.status === "ready" ? ["completed"] : [];
  const map: Record<string, string[]> = {
    received: ["repairing"],
    queued: ["repairing"],
    rejected: ["repairing"],
    inspecting: ["repairing"],
    approval: ["repairing"],
    waiting_parts: ["repairing"],
    testing: ["repairing", "ready"],
    repairing: ["ready"],
    ready: ["repairing"],
  };
  return [
    ...(t.decision === "approved" ? map[t.status] || [] : []),
    ...(t.deposit ? [] : ["cancelled", "unrepairable"]),
  ];
}
const slug = text(48)
  .min(3)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const names = z.array(text(50));
const cfg = z.object({
  repairs_enabled: z.boolean(),
  repair_slug: slug.nullable(),
  repair_prefix: z.string().regex(/^[A-Z0-9]{1,8}$/),
  repair_phone: z
    .string()
    .regex(/^628\d{7,12}$/)
    .nullable(),
  repair_show_logo: z.boolean(),
  repair_terms: z.string().max(3000).nullable(),
  repair_message: z.string().max(1000).nullable(),
  repair_warranty_days: money.max(3650),
  repair_labels: z.array(text(32)).length(4),
  repair_fields: names.max(10),
  repair_categories: names.max(30),
});
export const repairConfig = endpoint("repairs/config", empty, cfg);
export const configure = endpoint("repairs/configure", cfg.strict(), ok);
export const tech = endpoint(
  "repairs/technician",
  z.object({ id: id.optional(), name: text(80), active: z.boolean() }).strict(),
  ok,
);
const customer = z.object({
  id,
  name: text(),
  phone: z.string(),
  address: z.string().nullable(),
});
const phone = z
  .string()
  .transform((v) => v.replace(/[ ()-]/g, "").replace(/^(\+?62|0)?(?=8)/, "62"))
  .pipe(z.string().regex(/^628[1-9][0-9]{6,11}$/));
export const updateCustomer = endpoint(
  "repairs/customer",
  customer.extend({ phone, address: z.string().max(500) }).strict(),
  ok,
);
const notes = z.object({
  technician_id: id.nullable(),
  expected_date: z.string().date().nullable(),
  internal_note: z.string().max(1000).nullable(),
  public_note: z.string().max(500).nullable(),
});
const device = notes.extend({
  device: text(80),
  brand: z.string().max(80).nullable(),
  model: z.string().max(100).nullable(),
  serial: z.string().max(100).nullable(),
  complaint: text(1000),
  condition: z.string().max(500).nullable(),
  accessories: z.string().max(500).nullable(),
  priority: z.boolean(),
  warranty_days: money.max(3650),
});
export const intake = endpoint(
  "repairs/intake",
  device
    .extend({
      intake_key: key,
      customer_id: id.optional(),
      name: text().optional(),
      phone: phone.optional(),
      address: z.string().max(500).optional(),
      photo,
      extra: z.record(text(50), z.string().max(200)),
    })
    .strict(),
  z.object({ id }),
);
const quoteLine = z.union([
  z.object({
    product_id: id,
    price: id.max(999999999),
    quantity: id.max(999),
  }),
  z.object({ name: text(120), price: money.max(999999999) }),
]);
const lines = z.array(
  z.object({
    product_id: id.nullable(),
    catalog_key: z.string().nullable(),
    name: z.string(),
    kind: z.string(),
    flexible_price: z.boolean(),
    price: money.max(999999999),
    quantity: id.max(999),
  }),
);
const ticket = device.extend({
  id,
  revision: id,
  customer_id: id,
  photo: z.string().nullable(),
  extra: z
    .union([z.record(z.string(), z.string()), z.array(z.string())])
    .nullable(),
  number: z.string(),
  status: state,
  sale_id: id.nullable(),
  token: z.string(),
  total: money,
  deposit: money,
  deposit_id: id.nullable(),
  decision: z.string().nullable(),
  quote_version: money,
  lines: lines.nullable(),
  approval_token: z.string().nullable(),
  approval_expires_at: stamp.nullable(),
  warranty_until: z.string().nullable(),
  diagnosis: z.string().nullable(),
  created_at: stamp,
});
export type Ticket = z.output<typeof ticket>;
export const workshop = endpoint(
  "repairs",
  empty,
  z.object({
    tickets: z.array(ticket),
    customers: z.array(customer),
    techs: z.array(z.object({ id, name: z.string(), active: z.boolean() })),
  }),
);
export const events = endpoint(
  "repairs/events",
  z.object({ id }).strict(),
  z.object({
    events: z.array(
      z.object({
        status: state,
        message: z.string().nullable(),
        created_at: stamp,
      }),
    ),
    versions: z.array(
      z.object({
        version: id,
        snapshot: z.object({
          diagnosis: z.string().nullable(),
          total: money,
          lines: lines.nullable(),
          decision: z.string().nullable(),
        }),
      }),
    ),
  }),
);
export const progress = endpoint(
  "repairs/progress",
  notes.extend({ id, revision: id, status: state }).strict(),
  ok,
);
export const quote = endpoint(
  "repairs/quote",
  z
    .object({
      id,
      revision: id,
      diagnosis: text(1500),
      // Tautan persetujuan opsional; tanpa ini harga dianggap disepakati di tempat.
      approval: z.boolean().optional(),
      lines: z.array(quoteLine).min(1).max(50),
    })
    .strict(),
  ok,
);
export const deposit = endpoint(
  "repairs/deposit",
  tender
    .omit({ paid: true })
    .extend({ id, quote_version: money, amount: id.max(999999999999) })
    .strict(),
  ok,
);
export const refund = endpoint(
  "repairs/refund",
  z
    .object({
      id,
      shift_id: id,
      deposit_id: id,
      reason: text(255),
      confirmed: z.literal(true),
    })
    .strict(),
  ok,
);
export const settle = endpoint(
  "repairs/settle",
  tender.extend({ id, quote_version: id, deposit_id: id.nullable() }).strict(),
  receipt,
);
const link = z
  .object({ slug, token: z.string().regex(/^[a-zA-Z0-9]{48}$/) })
  .strict();
const portal = z.object({
  shop: z.string(),
  labels: z.array(z.string()),
  phone: z.string().nullable(),
  number: z.string(),
  device: z.string(),
  status: state,
  expected_date: z.string().nullable(),
  completed_at: stamp.nullable(),
  public_note: z.string().nullable().optional(),
  warranty_until: z.string().nullable().optional(),
  total: money.optional(),
  deposit: money.optional(),
  paid: z.boolean().optional(),
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  times: z.array(z.object({ status: state, created_at: stamp })),
});
export const track = endpoint(
  "public/track",
  z.union([
    link,
    z
      .object({ slug, number: text(48), suffix: z.string().regex(/^\d{4}$/) })
      .strict(),
  ]),
  portal,
);
export const offer = endpoint(
  "public/offer",
  link,
  z.object({
    shop: z.string(),
    device: z.string(),
    number: z.string(),
    diagnosis: z.string(),
    total: money,
    deposit: money,
    approval_expires_at: stamp,
    lines: z.array(z.object({ name: z.string(), price: money, quantity: id })),
  }),
);
export const decide = endpoint(
  "public/decide",
  link.extend({
    decision: z.enum(["approved", "rejected"]),
    confirmed: z.literal(true),
  }),
  ok,
);
export const publicShop = endpoint(
  "public/shop",
  z.object({ slug }).strict(),
  z.object({
    shop: z.string(),
    phone: z.string().nullable(),
    categories: z.array(z.string()),
  }),
);
// Pengajuan servis mandiri pelanggan lewat QR toko; masuk sebagai status
// "requested" dan baru jadi tiket resmi setelah merchant menerima.
export const publicRequest = endpoint(
  "public/request",
  z
    .object({
      slug,
      request_key: key,
      name: text(80),
      phone,
      device: text(80),
      complaint: text(1000),
    })
    .strict(),
  z.object({ number: z.string(), token: z.string(), status: state }),
);
export const requestDecision = endpoint(
  "repairs/request-decision",
  z.object({ id, revision: id, accept: z.boolean() }).strict(),
  ok.extend({ number: z.string().nullable() }),
);
const email = z.string().email().max(254).toLowerCase();
export const forgot = endpoint("forgot", z.object({ email }).strict(), ok);
export const reset = endpoint(
  "reset",
  z.object({ email, token: z.string().length(48), password }).strict(),
  ok,
);
export const changeStaff = endpoint(
  "staff/change",
  z
    .object({
      id,
      name: text(80),
      permissions: permissions.optional(),
      current: secret,
      password: password.optional(),
    })
    .strict(),
  ok,
);
export const notifications = endpoint(
  "notifications",
  empty,
  z.object({
    unread: z.number().int().min(0),
    items: z.array(
      z.object({
        id: z.string(),
        kind: z.string(),
        title: z.string(),
        body: z.string(),
        created_at: stamp,
        read: z.boolean(),
      }),
    ),
  }),
);
export const notificationsRead = endpoint(
  "notifications/read",
  z
    .object({
      ids: z.array(id).max(100).default([]),
      keys: z.array(z.string().max(80)).max(100).default([]),
    })
    .strict(),
  ok,
);
export const notify = endpoint(
  "admin/notify",
  z
    .object({
      title: text(120),
      body: z.string().trim().max(500).default(""),
      merchant_id: id.nullable().default(null),
    })
    .strict(),
  ok,
);

export const preparePay = endpoint("pay/prepare", payment, z.object({ id }));
export const reviews = endpoint("pay/reviews",empty,z.array(z.object({
  id, shift_id:id, method:method.optional(), created_at:stamp.optional(),
  number:z.string().nullable().optional(), total:money.nullable().optional()
})));
export const review = endpoint("pay/review",z.object({id, recorded:z.boolean()}).strict(),ok);
export const acknowledge = endpoint("pay/ack",z.object({key}).strict(),ok);
