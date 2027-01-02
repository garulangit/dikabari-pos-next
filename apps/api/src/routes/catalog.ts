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
  // Grup pilihan template yang ditempel: digabung ke modifiers produk,
  // urutan tempel dipertahankan. Snapshot transaksi tidak terpengaruh.
  const attached = rows.length
    ? await sql`select a.product_id,g.id,g.name,g.multiple,g.required,g.options
        from pos_product_option_groups a
        join pos_option_groups g on g.merchant_id=a.merchant_id and g.id=a.group_id
        where a.merchant_id=${m} and a.product_id in ${sql(rows.map((r) => r.id))}
        order by a.sort,a.group_id`
    : [];
  type AttachedGroup = {
    product_id: number;
    id: number;
    name: string;
    multiple: boolean;
    required: boolean;
    options: { name: string; price: number; image_product_id?: number }[];
  };
  const byProduct = new Map<number, AttachedGroup[]>();
  for (const g of attached as AttachedGroup[])
    byProduct.set(g.product_id, [...(byProduct.get(g.product_id) || []), g]);
  return Promise.all(
    rows.map(async (p) => {
      const groups = byProduct.get(p.id) || [];
      const modifiers = [
        ...(p.modifiers || []),
        ...groups.map((g) => ({
          name: g.name,
          multiple: g.multiple,
          required: g.required,
          options: g.options,
        })),
      ];
      // Match PHP json_encode, including UTF-16 escapes and slashes.
      const key = JSON.stringify([
        p.name,
        p.price,
        p.variants,
        modifiers,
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
        modifiers,
        option_group_ids: groups.map((g) => g.id),
        choose_on_click: p.choose_on_click ?? false,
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
    async (sql, { id, photo, stock, option_group_ids, ...d }, u, c) => {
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
      check(
        new Set(option_group_ids).size === option_group_ids.length &&
          d.modifiers.length + option_group_ids.length <= 8,
        "Grup pilihan melebihi batas 8 per produk.",
      );
      const groups = option_group_ids.length
        ? await sql`select id,name from pos_option_groups where merchant_id=${m} and id in ${sql(option_group_ids)}`
        : [];
      check(
        groups.length === option_group_ids.length &&
          !groups.some((g) =>
            d.modifiers.some(
              (x) => x.name.toLowerCase() === g.name.toLowerCase(),
            ),
          ),
        "Grup pilihan tidak ditemukan atau namanya bentrok.",
      );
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
      await sql`delete from pos_product_option_groups where merchant_id=${m} and product_id=${saved.id}`;
      for (const [sort, group_id] of option_group_ids.entries())
        await sql`insert into pos_product_option_groups(merchant_id,product_id,group_id,sort) values(${m},${saved.id},${group_id},${sort})`;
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

  route(app, s.optionGroups, "perm:katalog", async (sql, _, u) =>
    sql`select g.id,g.name,g.multiple,g.required,g.options,
        (select count(*)::int from pos_product_option_groups a where a.merchant_id=g.merchant_id and a.group_id=g.id) product_count
      from pos_option_groups g where g.merchant_id=${u.merchant_id} order by g.name,g.id`,
  );
  route(app, s.saveOptionGroup, "perm:katalog", async (sql, d, u) => {
    const m = u.merchant_id;
    check(
      !d.required || !d.multiple || d.options.length >= 1,
      "Grup wajib perlu pilihan.",
    );
    const imageIds = [
      ...new Set(
        d.options.flatMap((o) =>
          o.image_product_id ? [o.image_product_id] : [],
        ),
      ),
    ];
    if (imageIds.length)
      check(
        (
          await sql`select id from products where merchant_id=${m} and id in ${sql(imageIds)} and image is not null`
        ).length === imageIds.length,
        "Foto opsi tidak ditemukan.",
      );
    if (d.id) {
      const linked = await sql`select p.modifiers from pos_product_option_groups a
        join products p on p.id=a.product_id and p.merchant_id=a.merchant_id
        where a.merchant_id=${m} and a.group_id=${d.id}`;
      check(!linked.some(p => p.modifiers?.some((x: {name:string}) =>
        x.name.trim().toLowerCase() === d.name.toLowerCase())),
        "Nama grup bentrok dengan pilihan lokal produk. Gunakan nama lain.", 409);
    }
    const [clash] =
      await sql`select id from pos_option_groups where merchant_id=${m} and lower(name)=lower(${d.name}) and id is distinct from ${d.id ?? null}`;
    check(!clash, "Nama grup sudah dipakai.");
    const row = {
      name: d.name,
      multiple: d.multiple,
      required: d.required,
      options: sql.json(d.options),
      updated_at: new Date(),
    };
    const [saved] = d.id
      ? await sql`update pos_option_groups set ${sql(row)} where merchant_id=${m} and id=${d.id} returning id`
      : await sql`insert into pos_option_groups ${sql({ ...row, merchant_id: m, created_at: new Date() })} returning id`;
    check(saved, "Grup tidak ditemukan.", 404);
    await audit(sql, m, u.id, d.id ? "option_group.updated" : "option_group.created", {
      id: saved.id,
    });
    return saved;
  });
  route(app, s.deleteOptionGroup, "perm:katalog", async (sql, d, u) => {
    const m = u.merchant_id;
    // Lepas tempelan dulu; snapshot struk lama tetap utuh.
    await sql`delete from pos_product_option_groups where merchant_id=${m} and group_id=${d.id}`;
    check(
      (await sql`delete from pos_option_groups where merchant_id=${m} and id=${d.id}`).count,
      "Grup tidak ditemukan.",
      404,
    );
    await audit(sql, m, u.id, "option_group.deleted", d);
    return { ok: true };
  });
}
