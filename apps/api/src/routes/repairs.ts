import * as s from "@pos/shared";
import { route, check, token, digest, audit, type API } from "../lib/router";
import type { Tx } from "../lib/db";
import { upload } from "../lib/files";
import { products } from "./catalog";
import { checkout, requireShift, receipt, type Actor } from "./sales";
const labels = ["Diterima", "Dikerjakan", "Siap diambil", "Selesai"];
function enabled(u: Actor) {
  check(u.repairs_enabled, "Servis belum aktif.", 403);
  return u.merchant_id;
}
async function event(
  sql: Tx,
  m: number,
  id: number,
  status: string,
  message: string | null = null,
) {
  await sql`insert into repair_events(merchant_id,ticket_id,status,message,created_at,updated_at) values(${m},${id},${status},${message},now(),now())`;
}
async function tickets(sql: Tx, m: number, id?: number) {
  return sql`select t.*,t.expected_date::text expected_date,t.warranty_until::text warranty_until,
 (select max(e.id) from repair_events e where e.merchant_id=${m} and e.ticket_id=t.id) revision,
 (select d.id from repair_deposits d where d.merchant_id=${m} and d.ticket_id=t.id and d.refunded_at is null) deposit_id
 from repair_tickets t where t.merchant_id=${m} and (${!id} or t.id=${id || 0}) order by t.priority desc,t.id desc`;
}
async function current(sql: Tx, u: Actor, id: number, revision?: number) {
  const [r] = await tickets(sql, enabled(u), id);
  check(r, "Tiket tidak ditemukan.", 404);
  const t = s.workshop.output.shape.tickets.element.parse(r);
  if (revision)
    check(
      !s.terminalStates.includes(t.status) && t.revision === revision,
      "Tiket berubah atau ditutup.",
      409,
    );
  return t;
}
function ticketNumber(prefix: string) {
  const today = new Date(Date.now() + 25200000).toISOString().slice(0, 10);
  return (
    prefix +
    "-" +
    today.slice(2).replaceAll("-", "") +
    "-" +
    token().slice(0, 8).toUpperCase()
  );
}
async function technician(sql: Tx, m: number, id: number | null) {
  if (id)
    check(
      (
        await sql`select id from repair_technicians where merchant_id=${m} and id=${id} and active`
      ).length,
      "Teknisi tidak aktif.",
    );
}
export function repairs(app: API) {
  route(app, s.repairConfig, "perm:servis", async (sql, _, u) => {
    const [m] = await sql`select * from merchants where id=${u.merchant_id}`;
    return {
      ...m,
      repair_fields: m.repair_fields ?? [],
      repair_categories: m.repair_categories ?? [],
      repair_labels: labels,
    };
  });
  route(app, s.configure, "owner", async (sql, d, u) => {
    const m = u.merchant_id;
    check(!d.repairs_enabled || d.repair_slug, "Isi alamat pelacakan.");
    const [prior] = await sql`select repair_slug from merchants where id=${m}`;
    const [r] =
      await sql`select count(*) n,count(*) filter(where status not in ('completed','cancelled','unrepairable')) pending from repair_tickets where merchant_id=${m}`;
    check(
      !r.n || prior.repair_slug === d.repair_slug,
      "Alamat sudah digunakan.",
    );
    check(!r.pending || d.repairs_enabled, "Selesaikan tiket dahulu.");
    for (const list of [d.repair_fields, d.repair_categories, d.repair_labels])
      check(
        new Set(list.map((v) => v.toLowerCase())).size === list.length,
        "Nama harus unik.",
      );
    const patch = {
      ...d,
      repair_fields: sql.json(d.repair_fields),
      repair_categories: sql.json(d.repair_categories),
      repair_labels: sql.json(labels),
    };
    await sql`update merchants set ${sql(patch)},updated_at=now() where id=${m}`;
    await audit(sql, m, u.id, "repair.settings", {
      enabled: d.repairs_enabled,
    });
    return { ok: true };
  });
  route(app, s.tech, "owner", async (sql, d, u) => {
    const m = enabled(u);
    if (d.id)
      check(
        (
          await sql`update repair_technicians set name=${d.name},active=${d.active},updated_at=now() where merchant_id=${m} and id=${d.id}`
        ).count,
      );
    else
      await sql`insert into repair_technicians(merchant_id,name,created_at,updated_at) values(${m},${d.name},now(),now())`;
    await audit(sql, m, u.id, "repair.technician", { id: d.id });
    return { ok: true };
  });
  route(app, s.workshop, "perm:servis", async (sql, _, u) => {
    const m = enabled(u);
    return {
      tickets: await tickets(sql, m),
      customers:
        await sql`select * from repair_customers where merchant_id=${m} order by name`,
      techs:
        await sql`select * from repair_technicians where merchant_id=${m} order by name`,
    };
  });
  route(app, s.events, "perm:servis", async (sql, d, u) => {
    const m = enabled(u);
    return {
      events:
        await sql`select status,message,created_at from repair_events where merchant_id=${m} and ticket_id=${d.id} order by id desc`,
      versions:
        await sql`select version,snapshot from repair_quote_history where merchant_id=${m} and ticket_id=${d.id} order by version desc`,
    };
  });
  route(
    app,
    s.updateCustomer,
    "perm:servis",
    async (sql, { id, ...patch }, u) => {
      const m = enabled(u);
      check(
        (
          await sql`update repair_customers set ${sql(patch)},updated_at=now() where merchant_id=${m} and id=${id}`
        ).count,
      );
      await audit(sql, m, u.id, "repair.customer", { id });
      return { ok: true };
    },
  );
  route(app, s.intake, "perm:servis", async (sql, d, u, c) => {
    const m = enabled(u),
      fingerprint = await digest(JSON.stringify(d));
    const [prior] =
      await sql`select id,user_id,intake_hash from repair_tickets where merchant_id=${m} and intake_key=${d.intake_key}`;
    if (prior) {
      check(
        prior.user_id === u.id && prior.intake_hash === fingerprint,
        "Penerimaan sudah digunakan.",
        409,
      );
      return prior;
    }
    const [cfg] =
      await sql`select repair_prefix,repair_fields from merchants where id=${m}`;
    const { customer_id, name, phone, address, photo, extra, ...item } = d;
    check(Object.keys(extra).every((k) => cfg.repair_fields?.includes(k)));
    await technician(sql, m, item.technician_id);
    const today = new Date(Date.now() + 25200000).toISOString().slice(0, 10);
    check(
      !item.expected_date || item.expected_date >= today,
      "Estimasi sudah lewat.",
    );
    let customer = customer_id;
    if (customer)
      check(
        (
          await sql`select id from repair_customers where merchant_id=${m} and id=${customer}`
        ).length,
      );
    else {
      check(name && phone, "Nama dan WhatsApp diperlukan.");
      const [r] =
        await sql`insert into repair_customers(merchant_id,name,phone,address,created_at,updated_at) values(${m},${name},${phone},${address ?? null},now(),now()) returning id`;
      customer = r.id;
    }
    const number = ticketNumber(cfg.repair_prefix);
    const row = {
      ...item,
      customer_id: customer!,
      extra: sql.json(extra),
      intake_hash: fingerprint,
      number,
      merchant_id: m,
      user_id: u.id,
      token: token(),
      photo: photo ? await upload(c, m, "repairs", photo) : null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    const [t] = await sql`insert into repair_tickets ${sql(row)} returning id`;
    await event(sql, m, t.id, "received", d.public_note);
    await audit(sql, m, u.id, "repair.intake", { id: t.id });
    return t;
  });
  route(
    app,
    s.progress,
    "perm:servis",
    async (sql, { id, revision, ...patch }, u) => {
      const m = enabled(u),
        t = await current(sql, u, id, revision);
      check(t.status !== "requested", "Terima pengajuan dahulu.");
      const status = patch.status,
        done = status === "completed",
        closed = s.terminalStates.includes(status);
      check(
        status === t.status || s.next(t).includes(status),
        "Transisi ditolak.",
      );
      if (patch.technician_id !== t.technician_id)
        await technician(sql, m, patch.technician_id);
      if (done)
        check(
          (
            await sql`select id from sales where merchant_id=${m} and id=${t.sale_id} and status='completed'`
          ).length,
          "Lunasi dahulu.",
        );
      await sql`update repair_tickets set ${sql(patch)},updated_at=now(),completed_at=case when ${done} then now() end,
 warranty_until=case when ${done} and warranty_days>0 then (now()+interval '7 hours')::date+warranty_days::int end,
 approval_token=case when ${closed} then null else approval_token end,decision=case when ${closed} and decision='pending' then null else decision end where merchant_id=${m} and id=${id}`;
      await event(
        sql,
        m,
        id,
        status,
        patch.public_note !== t.public_note ? patch.public_note : null,
      );
      await audit(sql, m, u.id, "repair.progress", { id, status });
      return { ok: true };
    },
  );
  route(app, s.quote, "perm:servis", async (sql, d, u) => {
    const m = enabled(u),
      t = await current(sql, u, d.id, d.revision);
    check(t.status !== "requested", "Terima pengajuan dahulu.");
    const catalogIds = d.lines.flatMap((l) =>
      "product_id" in l ? [l.product_id] : [],
    );
    check(!t.sale_id && new Set(catalogIds).size === catalogIds.length);
    check(d.approval || (!t.approval_expires_at && t.decision !== "pending" && t.decision !== "rejected"),
      "Revisi perlu persetujuan pelanggan melalui tautan.");
    const catalog = await products(sql, m, false, t.id);
    let total = 0;
    const lines = d.lines.map((l) => {
      if (!("product_id" in l)) {
        total += l.price;
        return {
          product_id: null,
          catalog_key: null,
          name: l.name,
          kind: "service",
          flexible_price: true,
          quantity: 1,
          price: l.price,
        };
      }
      const p = catalog.find((x) => x.id === l.product_id);
      check(
        p && !p.variants.length && !p.modifiers.length,
        "Pilih item tanpa opsi.",
      );
      check(
        p.usage !== "sale",
        "Item ini ditandai jual di kasir saja, bukan untuk servis.",
      );
      check(
        (p.flexible_price &&
          p.kind === "service" &&
          (u.role === "owner" || l.price >= p.price)) ||
          p.price === l.price,
        "Harga tidak diizinkan.",
      );
      if (!d.approval && p.track_stock)
        check(p.stock - p.held >= l.quantity, "Stok sudah dipesan atau tidak cukup.");
      total += l.quantity * l.price;
      return {
        ...l,
        name: p.name,
        kind: p.kind,
        catalog_key: p.catalog_key,
        flexible_price: p.flexible_price,
      };
    });
    check(total >= t.deposit && total <= 999999999999, "Periksa total dan DP.");
    if (t.quote_version)
      await sql`insert into repair_quote_history(merchant_id,ticket_id,version,snapshot,created_at,updated_at) select merchant_id,id,quote_version,json_build_object('diagnosis',diagnosis,'lines',lines,'total',total,'decision',decision,'decided_at',decided_at,'approval_expires_at',approval_expires_at),now(),now() from repair_tickets where merchant_id=${m} and id=${t.id}`;
    const approval = d.approval ?? false;
    await sql`update repair_tickets set diagnosis=${d.diagnosis},lines=${sql.json(lines)},total=${total},decision=${approval ? "pending" : "approved"},status=${approval ? "approval" : t.status},quote_version=quote_version+1,approval_token=${approval ? token() : null},approval_expires_at=${approval ? new Date(Date.now() + 3 * 864e5) : null},decided_at=${approval ? null : new Date()},updated_at=now() where merchant_id=${m} and id=${t.id}`;
    await event(
      sql,
      m,
      t.id,
      approval ? "approval" : t.status,
      approval ? "Penawaran baru tersedia." : "Penawaran disimpan.",
    );
    await audit(sql, m, u.id, "repair.quote", { id: t.id, total });
    return { ok: true };
  });
  route(app, s.deposit, "perm:servis", async (sql, d, u) => {
    const m = enabled(u),
      t = await current(sql, u, d.id);
    const [old] =
      await sql`select * from repair_deposits where merchant_id=${m} and idempotency_key=${d.idempotency_key}`;
    if (old) {
      check(
        old.ticket_id === d.id &&
          old.user_id === u.id &&
          old.amount === d.amount &&
          old.payment_method === d.payment_method &&
          old.shift_id === d.shift_id &&
          !old.refunded_at,
      );
      return { ok: true };
    }
    await requireShift(sql, u, d.shift_id);
    check(
      t.status !== "requested" &&
        !s.terminalStates.includes(t.status) &&
        !t.sale_id &&
        !t.deposit &&
        t.decision !== "rejected" &&
        t.quote_version === d.quote_version &&
        (!t.total || t.total >= d.amount),
      "DP tidak sesuai.",
    );
    check(d.payment_method !== "qris" || d.qris_confirmed, "Periksa QRIS.");
    await sql`insert into repair_deposits(merchant_id,ticket_id,user_id,shift_id,idempotency_key,amount,payment_method,created_at,updated_at) values(${m},${d.id},${u.id},${d.shift_id},${d.idempotency_key},${d.amount},${d.payment_method},now(),now())`;
    await sql`update repair_tickets set deposit=${d.amount},updated_at=now() where merchant_id=${m} and id=${d.id}`;
    await audit(sql, m, u.id, "repair.deposit", { id: d.id, amount: d.amount });
    return { ok: true };
  });
  route(app, s.refund, "perm:refund", async (sql, d, u) => {
    const m = enabled(u),
      t = await current(sql, u, d.id);
    const [r] =
      await sql`select * from repair_deposits where merchant_id=${m} and ticket_id=${d.id} and id=${d.deposit_id}`;
    check(r && !r.sale_id);
    if (r.refunded_at) {
      check(
        r.refunded_by === u.id &&
          r.refund_shift_id === d.shift_id &&
          r.reason === d.reason,
      );
      return { ok: true };
    }
    check(!t.sale_id && t.deposit_id === d.deposit_id);
    await requireShift(sql, u, d.shift_id);
    await sql`update repair_deposits set refunded_at=now(),refund_shift_id=${d.shift_id},refunded_by=${u.id},reason=${d.reason},updated_at=now() where merchant_id=${m} and id=${d.deposit_id}`;
    await sql`update repair_tickets set deposit=0,updated_at=now() where merchant_id=${m} and id=${d.id}`;
    await audit(sql, m, u.id, "repair.deposit_refunded", d);
    return { ok: true };
  });
  route(
    app,
    s.settle,
    "perm:servis",
    async (sql, { id, quote_version, deposit_id, ...payment }, u) => {
      const m = enabled(u),
        t = await current(sql, u, id);
      check(
        t.lines &&
          t.decision === "approved" &&
          t.quote_version === quote_version &&
          t.deposit_id === deposit_id,
        "Penawaran atau DP berubah.",
      );
      if (t.sale_id)
        check(
          (
            await sql`select id from sales where merchant_id=${m} and id=${t.sale_id} and status='completed' and idempotency_key=${payment.idempotency_key}`
          ).length,
          "Tiket sudah lunas.",
        );
      else check(t.status === "ready", "Barang belum siap.");
      const [dp] =
        await sql`select * from repair_deposits where merchant_id=${m} and ticket_id=${id} and refunded_at is null`;
      check((dp?.amount ?? 0) === t.deposit);
      const catalogLines = t.lines.filter((l) => l.product_id);
      const items = catalogLines.map((l) => ({
        product_id: l.product_id!,
        quantity: l.quantity,
        catalog_key: l.catalog_key!,
        service_price: l.flexible_price ? l.price : undefined,
        modifiers: [],
      }));
      const sale = await checkout(
        sql,
        u,
        { ...payment, discount: 0, order_type: "takeaway", items },
        {
          id,
          number: t.number,
          total: t.total,
          deposit: t.deposit,
          method: dp?.payment_method ?? null,
          prices: catalogLines.map((l) => l.price),
          free: t.lines
            .filter((l) => !l.product_id)
            .map((l) => ({ name: l.name, price: l.price })),
        },
      );
      if (!t.sale_id) {
        await sql`update repair_tickets set sale_id=${sale},updated_at=now() where merchant_id=${m} and id=${id}`;
        if (dp)
          await sql`update repair_deposits set sale_id=${sale},updated_at=now() where merchant_id=${m} and id=${dp.id}`;
        await audit(sql, m, u.id, "repair.paid", { id, sale });
      }
      return receipt(sql, u, sale);
    },
  );
  route(app, s.requestDecision, "perm:servis", async (sql, d, u) => {
    const m = enabled(u),
      t = await current(sql, u, d.id, d.revision);
    check(t.status === "requested", "Pengajuan sudah diproses.", 409);
    if (!d.accept) {
      await sql`update repair_tickets set status='request_rejected',updated_at=now() where merchant_id=${m} and id=${d.id}`;
      await event(sql, m, d.id, "request_rejected", "Pengajuan ditolak toko.");
      await audit(sql, m, u.id, "repair.request_rejected", { id: d.id });
      return { ok: true as const, number: null };
    }
    const [cfg] =
      await sql`select repair_prefix from merchants where id=${m}`;
    const number = ticketNumber(cfg.repair_prefix);
    await sql`update repair_tickets set status='received',number=${number},user_id=${u.id},updated_at=now() where merchant_id=${m} and id=${d.id}`;
    await event(sql, m, d.id, "received", "Pengajuan diterima toko.");
    await audit(sql, m, u.id, "repair.request_accepted", { id: d.id, number });
    return { ok: true as const, number };
  });
  publicRoutes(app);
}
async function store(sql: Tx, slug: string) {
  const [shop] =
    await sql`select id,name,repair_labels,repair_phone,repair_prefix,repair_warranty_days,repair_categories from merchants where repair_slug=${slug} and repairs_enabled and approval='approved' and suspended_at is null and coalesce(subscription_ends_at,trial_ends_at)>now() for update`;
  check(shop, "Toko tidak ditemukan.", 404);
  return shop;
}
async function proposal(sql: Tx, m: number, secret: string) {
  const [t] =
    await sql`select * from repair_tickets where merchant_id=${m} and approval_token=${secret} and decision='pending' and status='approval' and approval_expires_at>now() and sale_id is null for update`;
  check(t, "Penawaran kedaluwarsa atau sudah diproses.", 404);
  return t;
}
function publicRoutes(app: API) {
  route(app, s.publicShop, "public", async (sql, d) => {
    const shop = await store(sql, d.slug);
    return {
      shop: shop.name,
      phone: shop.repair_phone,
      categories: shop.repair_categories ?? [],
    };
  });
  route(app, s.publicRequest, "public", async (sql, d) => {
    const shop = await store(sql, d.slug),
      m = shop.id;
    const fingerprint = await digest(
      JSON.stringify([d.name, d.phone, d.device, d.complaint]),
    );
    const [prior] =
      await sql`select id,number,token,status,intake_hash from repair_tickets where merchant_id=${m} and intake_key=${d.request_key}`;
    if (prior) {
      check(prior.intake_hash === fingerprint, "Pengajuan sudah digunakan.", 409);
      return prior;
    }
    // Rem spam: maks 3 pengajuan menunggu dan 5 pengajuan/24 jam per nomor WA.
    const [spam] =
      await sql`select count(*) filter(where t.status='requested')::int pending,count(*) filter(where t.created_at>now()-interval '24 hours')::int recent from repair_tickets t join repair_customers r on r.merchant_id=t.merchant_id and r.id=t.customer_id where t.merchant_id=${m} and r.phone=${d.phone}`;
    check(
      spam.pending < 3 && spam.recent < 5,
      "Terlalu banyak pengajuan dari nomor ini. Hubungi toko langsung.",
      429,
    );
    let [customer] =
      await sql`select id from repair_customers where merchant_id=${m} and phone=${d.phone} order by id limit 1`;
    if (!customer)
      [customer] =
        await sql`insert into repair_customers(merchant_id,name,phone,created_at,updated_at) values(${m},${d.name},${d.phone},now(),now()) returning id`;
    const row = {
      merchant_id: m,
      user_id: null,
      customer_id: customer.id,
      technician_id: null,
      intake_key: d.request_key,
      intake_hash: fingerprint,
      number: "REQ-" + token().slice(0, 8).toUpperCase(),
      token: token(),
      device: d.device,
      complaint: d.complaint,
      brand: null,
      model: null,
      serial: null,
      photo: null,
      accessories: null,
      condition: null,
      internal_note: null,
      public_note: null,
      extra: sql.json({}),
      priority: false,
      expected_date: null,
      warranty_days: shop.repair_warranty_days ?? 0,
      status: "requested",
      created_at: new Date(),
      updated_at: new Date(),
    };
    const [t] =
      await sql`insert into repair_tickets ${sql(row)} returning id,number,token,status`;
    await event(sql, m, t.id, "requested", "Pengajuan dari pelanggan.");
    await audit(sql, m, null, "repair.requested", { id: t.id });
    return t;
  });
  route(app, s.track, "public", async (sql, d) => {
    const shop = await store(sql, d.slug),
      m = shop.id;
    const detail = "token" in d;
    const [t] =
      await sql`select t.*,t.expected_date::text expected_date,t.warranty_until::text warranty_until from repair_tickets t join repair_customers r on r.merchant_id=t.merchant_id and r.id=t.customer_id where t.merchant_id=${m} and ${detail ? sql`t.token=${d.token}` : sql`t.number=${d.number.toUpperCase()} and right(r.phone,4)=${d.suffix}`}`;
    check(t, "Tiket tidak ditemukan.", 404);
    const times =
      await sql`select status,created_at from repair_events where merchant_id=${m} and ticket_id=${t.id} order by id`;
    return {
      shop: shop.name,
      phone: shop.repair_phone,
      labels,
      number: t.number,
      device: t.device,
      status: t.status,
      expected_date: t.expected_date,
      completed_at: t.completed_at,
      times,
      ...(detail
        ? {
            brand: t.brand,
            model: t.model,
            public_note: t.public_note,
            warranty_until: t.warranty_until,
            ...(!["cancelled", "unrepairable"].includes(t.status)
              ? {
                  deposit: t.deposit,
                  paid: !!t.sale_id,
                  total: t.decision === "rejected" ? undefined : t.total,
                }
              : {}),
          }
        : {}),
    };
  });
  route(app, s.offer, "public", async (sql, d) => {
    const shop = await store(sql, d.slug);
    return { ...(await proposal(sql, shop.id, d.token)), shop: shop.name };
  });
  route(app, s.decide, "public", async (sql, d) => {
    const m = (await store(sql, d.slug)).id,
      t = await proposal(sql, m, d.token);
    const yes = d.decision === "approved",
      status = yes ? "repairing" : "rejected";
    if (yes) {
      const catalog = await products(sql, m, false, t.id);
      for (const l of t.lines) {
        if (!l.product_id) continue;
        const p = catalog.find((x) => x.id === l.product_id);
        check(
          p &&
            p.usage !== "sale" && p.catalog_key === l.catalog_key &&
            (!p.track_stock || p.stock - p.held >= l.quantity),
          "Stok atau harga berubah. Hubungi toko.",
        );
      }
    }
    await sql`update repair_tickets set status=${status},approval_token=null,decision=${d.decision},decided_at=now(),updated_at=now() where merchant_id=${m} and id=${t.id}`;
    await event(
      sql,
      m,
      t.id,
      status,
      yes ? "Biaya disetujui." : "Penawaran ditolak.",
    );
    await audit(sql, m, null, "repair." + d.decision, {
      id: t.id,
      version: t.quote_version,
    });
    return { ok: true };
  });
}
