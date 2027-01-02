import { remaining, replay } from "../lib/ledger";
import * as s from "@pos/shared";
import { route, check, digest, audit, token, type API } from "../lib/router";
import type { Tx } from "../lib/db";
import { movement, products } from "./catalog";
import { verify } from "./auth";
import { upload } from "../lib/files";
export type Actor = s.User & { merchant_id: number };
export async function requireShift(sql: Tx, u: Actor, id: number) {
  const [r] =
    await sql`select id from shifts where merchant_id=${u.merchant_id} and user_id=${u.id} and id=${id} and closed_at is null for update`;
  check(r, "Buka sif Anda dahulu.");
}
export async function receipt(sql: Tx, u: Actor, id: number) {
  const [r] =
    await sql`select * from sales where merchant_id=${u.merchant_id} and id=${id} and (${u.role === "owner"} or user_id=${u.id})`;
  check(r, "Struk tidak ditemukan.", 404);
  const items =
    await sql`select name,price,quantity,options,note from sale_items where merchant_id=${u.merchant_id} and sale_id=${id} order by id`;
  return { ...r, items };
}
type Repair = {
  id: number;
  number: string;
  total: number;
  deposit: number;
  method: "cash" | "qris" | null;
  prices: number[];
  free?: { name: string; price: number }[];
};
export async function checkout(sql: Tx, u: Actor, d: s.Payment, t?: Repair) {
  const m = u.merchant_id,
    key = d.idempotency_key;
  const data = JSON.stringify({ payment: d, repair: t?.id });
  const hash = await digest(data);
  // The merchant row lock serializes checkout, adjustments, reservations and shift closure.
  const [prior] =
    await sql`select id,user_id,request_hash from sales where merchant_id=${m} and idempotency_key=${key}`;
  if (prior) {
    replay(u.id, hash, prior.user_id, prior.request_hash);
    return prior.id as number;
  }
  const [intent] = await sql`select * from pos_payment_reviews where merchant_id=${m} and idempotency_key=${key}`;
  if (intent) {
    replay(u.id, hash, intent.user_id, intent.request_hash);
    check(!intent.cancelled, "Permintaan ditutup oleh pemilik.",409);
  }
  await requireShift(sql, u, d.shift_id);
  await sql`insert into pos_payment_requests(merchant_id,user_id,idempotency_key,request_hash,payload) values(${m},${u.id},${key},${hash},${data}::jsonb)`;
  const catalog = d.items.length
    ? await products(
        sql,
        m,
        true,
        t?.id,
        d.items.map((i) => i.product_id),
      )
    : [];
  let subtotal = 0;
  const rows: {
    merchant_id: number;
    product_id: number | null;
    kind: string;
    track_stock: boolean;
    name: string;
    price: number;
    options: ReturnType<typeof sql.json>;
    cost: number;
    note: string | null;
    quantity: number;
    created_at: Date;
    updated_at: Date;
  }[] = d.items.map((item, i) => {
    const p = catalog.find((x) => x.id === item.product_id);
    check(
      p &&
        p.active &&
        p.available &&
        !p.archived_at &&
        p.catalog_key === item.catalog_key,
      "Katalog berubah. Tinjau pesanan.",
    );
    // Tanda pemakaian: kasir hanya item jual, pelunasan servis hanya item servis.
    check(
      t ? p.usage !== "sale" : p.usage !== "service",
      t
        ? "Item ini ditandai jual di kasir saja, bukan untuk servis."
        : "Item ini ditandai untuk servis saja, bukan dijual di kasir.",
    );
    check(
      t || u.role === "owner" || (item.service_price ?? p.price) >= p.price,
      "Harga di bawah katalog memerlukan pemilik.",
    );
    const value = s.price(p, item);
    check(
      value && (!t || t.prices[i] === value.price),
      "Pilihan atau harga berubah.",
    );
    subtotal += value.price * item.quantity;
    if (p.track_stock) {
      p.stock = remaining(
        p.stock,
        p.held,
        item.quantity,
        u.prevent_negative !== false,
        p.name,
      );
    }
    return {
      merchant_id: m,
      product_id: p.id,
      kind: p.kind,
      track_stock: p.track_stock,
      name: p.name,
      price: value.price,
      options: sql.json(value.options),
      cost: p.cost!,
      note: item.note || null,
      quantity: item.quantity,
      created_at: new Date(),
      updated_at: new Date(),
    };
  });
  for (const f of t?.free ?? []) {
    subtotal += f.price;
    rows.push({
      merchant_id: m,
      product_id: null,
      kind: "service",
      track_stock: false,
      name: f.name,
      price: f.price,
      options: sql.json([]),
      cost: 0,
      note: null,
      quantity: 1,
      created_at: new Date(),
      updated_at: new Date(),
    });
  }
  const total = subtotal - d.discount,
    deposit = t?.deposit ?? 0,
    due = total - deposit;
  check(
    total >= 1 &&
      total <= 999999999999 &&
      due >= 0 &&
      (!t || total === t.total),
    "Total tidak sah.",
  );
  check(
    d.discount === 0 || u.role === "owner" || (u.permissions.diskon && d.discount * 100 <= subtotal * u.cashier_discount!),
    "Diskon melebihi izin kasir.",
  );
  const method = due ? d.payment_method : t?.method;
  check(
    method && (method !== "qris" || !due || d.qris_confirmed),
    "Verifikasi QRIS dahulu.",
  );
  const paid = due && method === "cash" ? d.paid : due;
  check(paid >= due, "Uang tunai kurang.");
  const number =
    "DK-" +
    new Date(Date.now() + 25200000)
      .toISOString()
      .slice(2, 10)
      .replaceAll("-", "") +
    "-" +
    token().slice(0, 12).toUpperCase();
  const [q] =
    await sql`select coalesce(max(queue_number),0)+1 as n from sales where merchant_id=${m} and (created_at+interval '7 hours')::date=(now()+interval '7 hours')::date`;
  const [sale] =
    await sql`insert into sales ${sql({ merchant_id: m, user_id: u.id, shift_id: d.shift_id, number, queue_number: q.n, idempotency_key: key, request_hash: hash, cashier_name: u.name, order_type: d.order_type, subtotal, discount: d.discount, total, paid, change: paid - due, payment_method: method, deposit, deposit_method: t?.method ?? null, repair_reference: t?.number ?? null, created_at: new Date(), updated_at: new Date() })} returning id`;
  await sql`insert into sale_items ${sql(rows.map((r) => ({ ...r, sale_id: sale.id })))}`;
  for (const r of rows)
    if (r.track_stock)
      await movement(
        sql,
        m,
        u.id,
        r.product_id!,
        -r.quantity,
        "sale",
        number,
        sale.id,
      );
  await audit(sql, m, u.id, "sale.completed", {
    id: sale.id,
    shift: d.shift_id,
    discount: d.discount,
  });
  return sale.id as number;
}
async function drawers(sql: Tx, u: Actor, id?: number) {
  const m = u.merchant_id;
  return sql`with balances as (
 select h.*,u.name,
 coalesce((select sum(total-deposit) from sales where merchant_id=${m} and shift_id=h.id and payment_method='cash'),0)+coalesce((select sum(amount) from repair_deposits where merchant_id=${m} and shift_id=h.id and payment_method='cash'),0) received,
 coalesce((select sum(total-deposit) from sales where merchant_id=${m} and refund_shift_id=h.id and payment_method='cash'),0)+coalesce((select sum(amount) from repair_deposits where merchant_id=${m} and refund_shift_id=h.id and payment_method='cash'),0) returned
 from shifts h join users u on u.merchant_id=h.merchant_id and u.id=h.user_id where h.merchant_id=${m} and (${u.role === "owner"} or h.user_id=${u.id}) and (${!id} or h.id=${id ?? 0}) order by h.closed_at desc nulls first,h.id desc limit 100)
 select *,coalesce(expected_cash,opening_cash+received-returned) expected from balances order by closed_at desc nulls first,id desc`;
}
export function sales(app: API) {
  route(app, s.shifts, "shop", (sql, _, u) => drawers(sql, u));
  route(app, s.open, "shop", async (sql, d, u) => {
    const [r] =
      await sql`insert into shifts(merchant_id,user_id,opening_cash,opened_at,created_at,updated_at) values(${u.merchant_id},${u.id},${d.cash},now(),now(),now()) returning id`;
    await audit(sql, u.merchant_id, u.id, "shift.opened", { id: r.id });
    return r;
  });
  route(app, s.close, "shop", async (sql, d, u) => {
    const [r] = await drawers(sql, u, d.id);
    check(
      r && !r.closed_at && r.expected === d.expected,
      "Sif atau saldo berubah. Muat ulang.",
    );
    const open = await sql`select id from pos_payment_reviews where merchant_id=${u.merchant_id} and shift_id=${d.id} and resolved_at is null order by id`;
    check(JSON.stringify(open.map(x=>x.id)) === JSON.stringify(d.carry ?? []),
      "Ada perubahan pembayaran belum pasti. Muat ulang dan periksa sif.",409);
    await sql`update shifts set closed_at=now(),expected_cash=${d.expected},actual_cash=${d.actual},discrepancy=${d.actual - d.expected},updated_at=now() where merchant_id=${u.merchant_id} and id=${d.id}`;
    await audit(sql, u.merchant_id, u.id, "shift.closed", d);
    return { ok: true };
  });
  route(app, s.terminal, "shop", async (sql, _, u, c) => {
    const m = u.merchant_id;
    const [r] =
      await sql`select id from shifts where merchant_id=${m} and user_id=${u.id} and closed_at is null`;
    check(r, "Buka sif dahulu.");
    const frequent =
      await sql`select i.product_id from sale_items i join sales a on i.sale_id=a.id and i.merchant_id=a.merchant_id where a.merchant_id=${m} and a.user_id=${u.id} and a.status='completed' and i.product_id is not null group by i.product_id order by sum(i.quantity) desc limit 24`;
    check(c.env.DRAFT_SECRET?.length >= 32, "Kunci draf belum dikonfigurasi.");
    return {
      shift: r.id,
      unresolved: (await sql`select count(*) n from pos_payment_reviews where merchant_id=${m} and resolved_at is null`)[0].n,
      scope: await digest(
        [c.env.DRAFT_SECRET, m, u.id, u.session_version, r.id].join(":"),
      ),
      products: (await products(sql, m)).filter((p) => p.usage !== "service"),
      frequent: frequent.map((f) => f.product_id),
      next_queue: (
        await sql`select coalesce(max(queue_number),0)+1 as n from sales where merchant_id=${m} and (created_at+interval '7 hours')::date=(now()+interval '7 hours')::date`
      )[0].n,
    };
  });
  // Register first so even a POST /pay that never reaches the Worker leaves a warning.
  route(app,s.preparePay,"shop",async(sql,d,u)=>{
    const m=u.merchant_id, key=d.idempotency_key;
    const hash=await digest(JSON.stringify({payment:d}));
    const [old]=await sql`select * from pos_payment_reviews where merchant_id=${m} and idempotency_key=${key}`;
    if(old){
      replay(u.id,hash,old.user_id,old.request_hash);
      check(!old.cancelled,"Permintaan ditutup oleh pemilik.",422);
      return old;
    }
    await requireShift(sql,u,d.shift_id);
    const [prior]=await sql`select user_id,request_hash from sales where merchant_id=${m} and idempotency_key=${key}`;
    if(prior) replay(u.id,hash,prior.user_id,prior.request_hash);
    const [row]=await sql`insert into pos_payment_reviews(merchant_id,user_id,shift_id,idempotency_key,request_hash,method)
      values(${m},${u.id},${d.shift_id},${key},${hash},${d.payment_method}) returning id`;
    await audit(sql,m,u.id,"payment.prepared",{id:row.id,shift:d.shift_id});
    return row;
  });
  route(app,s.reviews,"shop",async(sql,_,u)=>{
    const rows=await sql`select r.id,r.shift_id,r.user_id,r.created_at,r.method,a.number,a.total
      from pos_payment_reviews r left join sales a on a.merchant_id=r.merchant_id and a.idempotency_key=r.idempotency_key::text
      where r.merchant_id=${u.merchant_id} and r.resolved_at is null order by r.id`;
    return rows.map(r=>u.role==="owner"||r.user_id===u.id?r:{id:r.id,shift_id:r.shift_id});
  });
  route(app,s.acknowledge,"shop",async(sql,d,u)=>{
    const [r]=await sql`update pos_payment_reviews r set resolved_at=now()
      where r.merchant_id=${u.merchant_id} and r.user_id=${u.id} and r.idempotency_key=${d.key} and resolved_at is null
      and exists(select 1 from sales where merchant_id=r.merchant_id and user_id=r.user_id and idempotency_key=r.idempotency_key::text) returning r.id`;
    if(r) await audit(sql,u.merchant_id,u.id,"payment.received",{id:r.id});
    return {ok:true};
  });
  route(app,s.review,"owner",async(sql,d,u)=>{
    const [r]=await sql`select r.id,a.id sale from pos_payment_reviews r
      left join sales a on a.merchant_id=r.merchant_id and a.idempotency_key=r.idempotency_key::text
      where r.merchant_id=${u.merchant_id} and r.id=${d.id} and r.resolved_at is null`;
    check(r,"Pemeriksaan tidak ditemukan.",404);
    check(Boolean(r.sale)===d.recorded,"Status berubah. Periksa lagi.",409);
    await sql`update pos_payment_reviews set resolved_at=now(),cancelled=${!r.sale} where merchant_id=${u.merchant_id} and id=${d.id}`;
    await audit(sql,u.merchant_id,u.id,"payment.reviewed",{...d,sale:r.sale});
    return {ok:true};
  });
  route(app, s.pay, "shop", async (sql, d, u) =>
    receipt(sql, u, await checkout(sql, u, d)),
  );
  route(app, s.status, "shop", async (sql, d, u) => {
    const [r] =
      await sql`select id from sales where merchant_id=${u.merchant_id} and user_id=${u.id} and idempotency_key=${d.key}`;
    return r ? receipt(sql, u, r.id) : null;
  });
  route(app, s.readSale, "shop", (sql, d, u) => receipt(sql, u, d.id));
  route(
    app,
    s.history,
    "shop",
    (sql, d, u) =>
      sql`select * from sales where merchant_id=${u.merchant_id} and (${u.role === "owner"} or user_id=${u.id}) and (number ilike ${"%" + d.q + "%"} or ('A'||lpad(queue_number::text,3,'0')) ilike ${"%" + d.q + "%"}) and (${!d.method} or payment_method=${d.method ?? ""}) and (${!d.day} or (created_at+interval '7 hours')::date=${d.day ?? null}::date) and id<${d.before ?? Number.MAX_SAFE_INTEGER} order by id desc limit 100`,
  );
  route(app, s.reverse, "perm:refund", async (sql, d, u) => {
    const m = u.merchant_id;
    const [r] =
      await sql`select * from sales where merchant_id=${m} and id=${d.id} for update`;
    check(r, "Tidak ditemukan.", 404);
    if (r.status !== "completed") {
      check(
        r.status === d.status &&
          r.refunded_by === u.id &&
          r.refund_reason === d.reason &&
          r.refund_shift_id === d.shift_id,
        "Sudah dikoreksi.",
      );
      return { ok: true };
    }
    await requireShift(sql, u, d.shift_id);
    await sql`update sales set status=${d.status},refunded_at=now(),refunded_by=${u.id},refund_shift_id=${d.shift_id},refund_reason=${d.reason},updated_at=now() where merchant_id=${m} and id=${r.id}`;
    if (r.repair_reference) {
      const [ticket] =
        await sql`update repair_tickets set status='cancelled',deposit=0,completed_at=null,warranty_until=null,updated_at=now() where merchant_id=${m} and sale_id=${r.id} returning id`;
      check(ticket);
      if (r.deposit)
        check(
          (
            await sql`update repair_deposits set refunded_at=now(),refund_shift_id=${d.shift_id},refunded_by=${u.id},reason=${d.reason},updated_at=now() where merchant_id=${m} and ticket_id=${ticket.id} and sale_id=${r.id} and refunded_at is null`
          ).count,
        );
      await sql`insert into repair_events(merchant_id,ticket_id,status,message,created_at,updated_at) values(${m},${ticket.id},'cancelled','Pembayaran dikembalikan.',now(),now())`;
      await audit(sql, m, u.id, "repair.reversed", { id: ticket.id });
    }
    for (const line of await sql`select product_id,quantity from sale_items where merchant_id=${m} and sale_id=${r.id} and track_stock order by product_id`)
      await movement(
        sql,
        m,
        u.id,
        line.product_id,
        line.quantity,
        d.status === "refunded" ? "refund" : "cancel",
        r.number,
        r.id,
      );
    await audit(sql, m, u.id, "sale." + d.status, d);
    return { ok: true };
  });
  route(
    app,
    s.settings,
    "owner",
    async (sql, { logo, qris, current, ...settings }, u, c) => {
      const m = u.merchant_id;
      if (qris !== undefined) await verify(sql, u, current || "");
      const data = {
        ...settings,
        logo: logo
          ? await upload(c, m, "logo", logo)
          : logo === null
            ? null
            : u.logo,
        qris_image: qris
          ? await upload(c, m, "qris", qris)
          : qris === null
            ? null
            : u.qris_image,
        updated_at: new Date(),
      };
      await sql`update merchants set ${sql(data)} where id=${m}`;
      await audit(sql, m, u.id, "settings.updated", {
        qris: qris !== undefined,
      });
      return { ok: true };
    },
  );
}
