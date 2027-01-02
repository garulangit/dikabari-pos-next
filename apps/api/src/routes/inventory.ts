import * as s from "@pos/shared";
import { route, check, audit, digest, type API } from "../lib/router";
import type { Tx } from "../lib/db";
import { upload } from "../lib/files";
import { movement, holds } from "./catalog";

async function session(sql: Tx, m: number, id: number) {
  const [row] =
    await sql`select * from pos_stock_counts where merchant_id=${m} and id=${id} for update`;
  check(row, "Sesi opname tidak ditemukan.", 404);
  return row;
}

async function snapshot(sql: Tx, m: number) {
  return sql`select p.id,p.name,p.stock as expected,p.cost,null::integer as actual,
    coalesce(max(s.id),0) as last_move
    from products p left join stock_movements s on s.merchant_id=p.merchant_id and s.product_id=p.id
    where p.merchant_id=${m} and p.track_stock and p.archived_at is null group by p.id order by p.id`;
}

export function inventory(app: API) {
  route(app, s.setBrand, "owner", async (sql, d, u, c) => {
    const m = u.merchant_id;
    const logo = d.logo
      ? await upload(c, m, "logo", d.logo)
      : d.logo === null
        ? null
        : u.logo;
    await sql`update merchants set logo=${logo},pos_palette=${d.palette},updated_at=now() where id=${m}`;
    await audit(sql, m, u.id, "brand.updated", {
      palette: d.palette,
      logoChanged: d.logo !== undefined,
    });
    return { ok: true };
  });
  route(
    app,
    s.counts,
    "perm:stok",
    async (sql, _, u) => sql`
    select id,state,revision,opened_at,closed_at,opened_by,closed_by,matched,delta,value
    from pos_stock_counts where merchant_id=${u.merchant_id} order by id desc limit 100`,
  );
  route(app, s.readCount, "perm:stok", (sql, d, u) =>
    session(sql, u.merchant_id, d.id),
  );
  route(app, s.openCount, "perm:stok", async (sql, d, u) => {
    const m = u.merchant_id;
    const [prior] =
      await sql`select * from pos_stock_counts where merchant_id=${m} and request_key=${d.key}`;
    if (prior) {
      check(prior.opened_by === u.id, "Kunci sudah digunakan.", 409);
      return prior;
    }
    const [existing] =
      await sql`select id from pos_stock_counts where merchant_id=${m} and state='open'`;
    check(!existing, "Lanjutkan sesi yang masih terbuka.", 409);
    const items = await snapshot(sql, m);
    check(items.length, "Belum ada produk dengan pelacakan stok.");
    const [row] =
      await sql`insert into pos_stock_counts(merchant_id,opened_by,request_key,items)
      values(${m},${u.id},${d.key},${sql.json(items.map((x) => ({ ...x })))}) returning *`;
    await audit(sql, m, u.id, "count.opened", { id: row.id });
    return row;
  });
  route(app, s.cancelCount, "perm:stok", async (sql, d, u) => {
    const m = u.merchant_id;
    const row = await session(sql, m, d.id);
    check(
      row.state === "open" && row.revision === d.revision,
      "Sesi berubah.",
      409,
    );
    await sql`update pos_stock_counts set state='cancelled',closed_by=${u.id},closed_at=now() where merchant_id=${m} and id=${d.id}`;
    await audit(sql, m, u.id, "count.cancelled", d);
    return { ok: true };
  });
  for (const endpoint of [s.saveCount, s.closeCount]) {
    route(app, endpoint, "perm:stok", async (sql, d, u) => {
      const m = u.merchant_id,
        closing = endpoint === s.closeCount;
      const row = await session(sql, m, d.id);
      const hash = await digest(JSON.stringify(d));
      if (
        closing &&
        row.state === "closed" &&
        row.close_hash === hash &&
        row.closed_by === u.id
      )
        return row;
      check(
        row.state === "open" && row.revision === d.revision,
        "Sesi berubah. Muat ulang.",
        409,
      );
      const frozen = row.items as (s.Count["items"][number] & {
        last_move: number;
      })[];
      check(frozen.length === d.items.length, "Daftar produk tidak lengkap.");
      const items = frozen.map((p, i) => {
        const line = d.items[i];
        check(line.id === p.id, "Urutan barang berubah.");
        return {
          ...p,
          actual: line.actual,
          reason: line.actual === p.expected ? undefined : line.reason,
        };
      });
      let matched = 0,
        delta = 0,
        value = 0;
      if (closing) {
        const live = await snapshot(sql, m),
          reserved = await holds(sql, m);
        check(
          live.length === items.length &&
            items.every((p, i) => {
              const now = live[i];
              return (
                now.id === p.id &&
                now.expected === p.expected &&
                now.last_move === p.last_move &&
                now.cost === p.cost
              );
            }),
          "Stok atau katalog berubah. Batalkan sesi dan hitung kembali.",
          409,
        );
        for (const p of items) {
          check(
            p.actual !== null && p.actual >= (reserved.get(p.id) ?? 0),
            "Lengkapi hitungan dan periksa reservasi servis.",
          );
          const diff = p.actual - p.expected;
          if (!diff) {
            matched++;
            continue;
          }
          check(p.reason, "Berikan alasan untuk setiap selisih.");
          const amount = diff * p.cost;
          check(
            Number.isSafeInteger(amount) &&
              Number.isSafeInteger(value + amount),
            "Nilai di luar batas rupiah.",
          );
          delta += diff;
          value += amount;
          await movement(
            sql,
            m,
            u.id,
            p.id,
            diff,
            "adjustment",
            "Opname #" + d.id + " · " + p.reason,
          );
        }
      }
      const changes = closing
        ? {
            state: "closed",
            closed_by: u.id,
            closed_at: new Date(),
            close_hash: hash,
            matched,
            delta,
            value,
          }
        : {};
      const [out] =
        await sql`update pos_stock_counts set ${sql({ ...changes, revision: d.revision + 1, items: sql.json(JSON.parse(JSON.stringify(items))) })} where merchant_id=${m} and id=${d.id} returning *`;
      await audit(sql, m, u.id, closing ? "count.closed" : "count.saved", {
        id: d.id,
        revision: out.revision,
        delta,
        value,
      });
      return out;
    });
  }
}
