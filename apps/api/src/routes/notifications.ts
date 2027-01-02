import * as s from "@pos/shared";
import { route, audit, type API } from "../lib/router";
import type { Tx } from "../lib/db";
type Item = { id: string; kind: string; title: string; body: string; created_at: Date; read: boolean };
type Who = s.User;
// Notifikasi sistem dibuat saat dibaca dari keadaan terkini. Sidik isi
// (judul+isi) dipakai agar yang sudah ditutup tetap tertutup, tapi muncul
// lagi bila isinya berubah.
const fingerprint = (x: Item) => `${x.title}\n${x.body}`;
async function systemItems(sql: Tx, u: Who): Promise<Item[]> {
  const items: Item[] = [];
  const now = new Date();
  if (u.role === "superadmin") {
    const [p] = await sql`select count(*)::int n from merchants where approval='pending'`;
    if (p.n) items.push({ id: "sys-pending", kind: "approval", title: `${p.n} pendaftaran menunggu persetujuan`, body: "Buka menu Platform untuk menyetujui atau menolak usaha baru.", created_at: now, read: false });
  } else if (u.merchant_id) {
    const m = u.merchant_id;
    if (u.enabled && u.repairs_enabled && u.permissions.servis) {
      const [dep] = await sql`select count(*) n, sum(t.total-t.deposit) sisa
        from repair_tickets t where t.merchant_id=${m} and t.sale_id is null
        and t.decision='approved' and t.status not in ('completed','cancelled','unrepairable')
        and t.deposit>0 and t.total>t.deposit
        and exists(select 1 from repair_deposits d where d.merchant_id=t.merchant_id
          and d.ticket_id=t.id and d.amount=t.deposit and d.refunded_at is null and d.sale_id is null)`;
      if (dep.n) items.push({ id: "sys-deposit", kind: "repair", title: `${dep.n} pembayaran belum dilunasi`, body: `Sisa pelunasan Rp${dep.sisa.toLocaleString("id-ID")}. Periksa tiket Servis sebelum menagih.`, created_at: now, read: false });
    }
    const [low] = await sql`select count(*)::int n from products where merchant_id=${m} and track_stock and active and archived_at is null and stock<=low_stock_threshold`;
    if (low.n) items.push({ id: "sys-low", kind: "stock", title: `${low.n} produk stok menipis`, body: "Stok sudah di batas menipis. Periksa menu Produk.", created_at: now, read: false });
    if (u.until) {
      const days = Math.ceil((Date.parse(u.until) - Date.now()) / 86400000);
      if (days <= 7) items.push({ id: "sys-sub", kind: "subscription", title: days < 0 ? "Langganan berakhir" : `Langganan berakhir ${days} hari lagi`, body: "Perpanjang agar kasir tetap bisa dipakai.", created_at: now, read: false });
    }
    const [req] = await sql`select count(*)::int n from repair_tickets where merchant_id=${m} and status='requested'`;
    if (req.n) items.push({ id: "sys-repair-request", kind: "repair", title: `${req.n} pengajuan servis masuk`, body: "Buka menu Servis untuk menerima atau menolak pengajuan pelanggan.", created_at: now, read: false });
    const [rep] = await sql`select count(*)::int n from repair_tickets where merchant_id=${m} and status='ready'`;
    if (rep.n) items.push({ id: "sys-repair", kind: "repair", title: `${rep.n} servis siap diambil`, body: "Hubungi pelanggan untuk pengambilan.", created_at: now, read: false });
  }
  return items;
}
export function notifications(app: API) {
  route(app, s.notifications, "account", async (sql, _d, u) => {
    const items = await systemItems(sql, u);
    if (items.length) {
      const dismissed = await sql`
        select notif_key, fingerprint from pos_notification_dismissals
        where user_id=${u.id}`;
      const byKey = new Map(dismissed.map((r) => [r.notif_key, r.fingerprint]));
      for (const x of items) x.read = byKey.get(x.id) === fingerprint(x);
    }
    const stored = await sql`
      select n.id::text id, n.kind, n.title, n.body, n.created_at,
        exists(select 1 from pos_notification_reads r where r.user_id=${u.id} and r.notification_id=n.id) read
      from pos_notifications n
      where n.merchant_id is null or n.merchant_id=${u.merchant_id}
      order by n.created_at desc limit 50`;
    const all = [...items, ...stored];
    return { unread: all.filter((x) => !x.read).length, items: all };
  });
  route(app, s.notificationsRead, "account", async (sql, d, u) => {
    for (const id of d.ids)
      await sql`insert into pos_notification_reads(user_id,notification_id) values(${u.id},${id}) on conflict do nothing`;
    if (d.keys.length) {
      const current = new Map((await systemItems(sql, u)).map((x) => [x.id, x]));
      for (const key of d.keys) {
        const item = current.get(key);
        if (!item) continue;
        await sql`
          insert into pos_notification_dismissals(user_id,notif_key,fingerprint)
          values(${u.id},${key},${fingerprint(item)})
          on conflict (user_id,notif_key) do update
            set fingerprint=excluded.fingerprint, dismissed_at=now()`;
      }
    }
    return { ok: true as const };
  });
  route(app, s.notify, "admin", async (sql, d, u) => {
    await sql`insert into pos_notifications(merchant_id,kind,title,body,created_by) values(${d.merchant_id},'admin',${d.title},${d.body},${u.id})`;
    await audit(sql, d.merchant_id, u.id, "admin.notify", { title: d.title });
    return { ok: true as const };
  });
}
