import { ownedImage } from "./files";
import { Buffer } from "node:buffer";
import { transaction, type Env } from "./db";
const tenantTables = [
  "users",
  "products",
  "pos_option_groups",
  "pos_product_option_groups",
  "shifts",
  "sales",
  "sale_items",
  "stock_movements",
  "audit_logs",
  "repair_customers",
  "repair_technicians",
  "repair_tickets",
  "repair_events",
  "repair_quote_history",
  "repair_deposits",
  "pos_payment_requests",
  "pos_stock_counts",
  "pos_payment_reviews",
] as const;
const utf8 = new TextEncoder();
export async function backup(env: Env) {
  if (!/^[0-9a-f]{64}$/i.test(env.BACKUP_KEY))
    throw Error("Invalid backup key");
  const key = await crypto.subtle.importKey(
    "raw",
    Buffer.from(env.BACKUP_KEY, "hex"),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const prefix =
    env.APP_ENV +
    "/" +
    new Date().toISOString() +
    "-" +
    crypto.randomUUID() +
    "/";
  const parts: string[] = [],
    objects = new Set<string>();
  async function put(path: string, bytes: Uint8Array<ArrayBuffer>) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: utf8.encode(prefix + path) },
      key,
      bytes,
    );
    if (
      !(await env.BACKUPS.put(
        prefix + path,
        Buffer.concat([iv, new Uint8Array(body)]),
      ))
    )
      throw Error("Backup write failed");
    parts.push(path);
  }
  // Cron only. One consistent DB snapshot, including global admin rows separately.
  await transaction(env, async (sql) => {
    await sql`set transaction isolation level repeatable read, read only`;
    const merchants = await sql`select id from merchants order by id`;
    const tables = ["platforms", "merchants", ...tenantTables] as const;
    for (const table of tables) {
      const global = table === "platforms" || table === "merchants";
      const scopes = global
        ? [null]
        : [
            ...(table === "users" || table === "audit_logs" ? [null] : []),
            ...merchants.map((x) => x.id as number),
          ];
      for (const m of scopes) {
        let page = 0;
        const where = global
          ? sql`true`
          : sql`merchant_id is not distinct from ${m}`;
        for await (const rows of sql`select row_to_json(r)::text as entry from ${sql(table)} r where ${where}`.cursor(
          250,
        )) {
          for (const row of rows) {
            if (
              table === "merchants" ||
              table === "products" ||
              table === "repair_tickets"
            ) {
              const data = JSON.parse(row.entry);
              for (const field of ["image", "logo", "qris_image", "photo"]) {
                const path = data[field];
                if (path) {
                  if (
                    !ownedImage(
                      path,
                      m ?? data.id,
                      field === "image"
                        ? "products"
                        : field === "photo"
                          ? "repairs"
                          : field === "logo"
                            ? "logo"
                            : "qris",
                    )
                  )
                    throw Error("Unmapped legacy file");
                  objects.add(path);
                }
              }
            }
          }
          await put(
            `db/${table}/${m ?? "global"}/${page++}.jsonl`,
            utf8.encode(rows.map((x) => x.entry).join("\n") + "\n"),
          );
        }
      }
    }
  });
  for (const name of objects) {
    const obj = await env.FILES.get(name);
    if (!obj) throw Error("Missing backup object");
    await put("files/" + name, new Uint8Array(await obj.arrayBuffer()));
  }
  await put(
    "manifest.json",
    utf8.encode(JSON.stringify({ version: 1, parts })),
  );
  return prefix;
}
