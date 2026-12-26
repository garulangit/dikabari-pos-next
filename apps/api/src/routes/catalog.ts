import * as s from "@pos/shared";
import { route, check, digest, audit, type API } from "../lib/router";
import type { Tx } from "../lib/db";
import { upload } from "../lib/files";
export async function holds(sql: Tx, m: number, except?: number) {
  const rows =
    await sql`select lines from repair_tickets where merchant_id=${m} and decision='approved' and sale_id is null and status not in ('completed','cancelled','unrepairable') and id is distinct from ${except ?? null}`;
  const map = new Map<number, number>();
  for (const row of rows)
    for (const line of row.lines ?? [])
      if (line.product_id)
        map.set(line.product_id, (map.get(line.product_id) || 0) + line.quantity);
  return map;
}
export async function products(
  sql: Tx,
  m: number,
  owner = false,
  except?: number,
  ids?: number[],
) {
  const reserved = await holds(sql, m, except);
  const rows =
    await sql`select * from products where merchant_id=${m} ${ids ? sql`and id in ${sql(ids)}` : sql``} and (${owner} or active and available and archived_at is null) order by name,id`;
  return Promise.all(
    rows.map(async (p) => {
      // Match PHP json_encode, including UTF-16 escapes and slashes.
      const key = JSON.stringify([
        p.name,
        p.price,
        p.variants,
        p.modifiers,
        p.kind,
        p.flexible_price,
        p.track_stock,
      ])
        .replaceAll("/", "\\/")
        .replace(
          /[\u0080-\uffff]/g,
          (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
        );
      return s.product.parse({
        ...p,
        held: reserved.get(p.id) || 0,
        variants: p.variants || [],
        modifiers: p.modifiers || [],
        catalog_key: await digest(key),
        cost: owner ? p.cost : undefined,
      });
    }),
  );
}
export async function movement(
  sql: Tx,
  m: number,
  user: number,
  id: number,
  quantity: number,
  type: string,
  note: string,
  sale: number | null = null,
) {
  const [p] =
    await sql`update products set stock=stock+${quantity},updated_at=now() where merchant_id=${m} and id=${id} returning stock`;
  check(p && p.stock <= 999999999, "Saldo stok di luar batas.");
  await sql`insert into stock_movements(merchant_id,user_id,product_id,sale_id,type,quantity,balance,note,created_at,updated_at) values(${m},${user},${id},${sale},${type},${quantity},${p.stock},${note},now(),now())`;
}
export function catalog(app: API) {
  route(app, s.catalog, "shop", (sql, _, u) =>
    products(sql, u.merchant_id, u.role === "owner" || u.permissions.katalog || u.permissions.stok),
  );
  route(
    app,
    s.saveProduct,
    "perm:katalog",
    async (sql, { id, photo, stock, ...d }, u, c) => {
      const m = u.merchant_id;
      check(
        d.kind === "service" ? !d.track_stock : !d.flexible_price,
        "Periksa jenis item dan stok.",
      );
      check(!stock || d.track_stock);
      const [p] = id
        ? await sql`select * from products where merchant_id=${m} and id=${id} and archived_at is null for update`
        : [];
      if (id) {
        check(
          p && stock === undefined,
          "Produk tidak ditemukan atau saldo diubah.",
        );
        check(
          !p.stock || !p.track_stock || d.track_stock,
          "Nolkan saldo lebih dahulu.",
        );
        if (d.kind === "service" && p.kind !== "service")
          check(
            !p.stock &&
              !(
                await sql`select id from stock_movements where merchant_id=${m} and product_id=${id} limit 1`
              ).length,
            "Riwayat stok tidak boleh menjadi jasa.",
          );
        check(!(await holds(sql, m)).has(id), "Dipesan untuk servis.");
      }
      const image = photo
        ? await upload(c, m, "products", photo)
        : photo === null
          ? null
          : (p?.image ?? null);
      const row = {
        ...d,
        variants: sql.json(d.variants),
        modifiers: sql.json(d.modifiers),
        image,
        updated_at: new Date(),
      };
      const [saved] = id
        ? await sql`update products set ${sql(row)} where merchant_id=${m} and id=${id} returning id`
        : await sql`insert into products ${sql({ ...row, merchant_id: m, created_at: new Date() })} returning id`;
      if (stock)
        await movement(sql, m, u.id, saved.id, stock, "initial", "Stok awal");
      await audit(sql, m, u.id, id ? "product.updated" : "product.created", {
        id: saved.id,
      });
      return saved;
    },
  );
  route(app, s.archive, "perm:katalog", async (sql, d, u) => {
    const m = u.merchant_id;
    check(
      !d.archive || !(await holds(sql, m)).has(d.id),
      "Dipesan untuk servis.",
    );
    check(
      (
        await sql`update products set archived_at=case when ${d.archive} then now() end,updated_at=now() where merchant_id=${m} and id=${d.id}`
      ).count,
    );
    await audit(sql, m, u.id, "product.archive", d);
    return { ok: true };
  });
  route(app, s.move, "perm:stok", async (sql, d, u) => {
    const m = u.merchant_id;
    const [p] =
      await sql`select stock from products where merchant_id=${m} and id=${d.id} and track_stock and archived_at is null for update`;
    check(p && p.stock === d.expected, "Saldo berubah. Muat ulang.");
    const delta = d.type === "restock" ? d.quantity : d.quantity - p.stock;
    check(
      delta && p.stock + delta >= ((await holds(sql, m)).get(d.id) || 0),
      "Saldo sama atau stok dipesan.",
    );
    await movement(sql, m, u.id, d.id, delta, d.type, d.note);
    await audit(sql, m, u.id, "stock.changed", d);
    return { ok: true };
  });
  route(
    app,
    s.movements,
    "perm:stok|katalog",
    async (sql, d, u) =>
      sql`select * from stock_movements where merchant_id=${u.merchant_id} and product_id=${d.id} order by id desc limit 100`,
  );
}
