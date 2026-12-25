import { Buffer } from "node:buffer";
import { imageSize } from "image-size";
import { file, type z } from "@pos/shared";
import { check, authorize, token, type API, type C } from "./router";
import { transaction } from "./db";
type Kind = z.output<typeof file>["kind"];
export async function upload(c: C, m: number, kind: Kind, photo: string) {
  const bytes = Buffer.from(photo, "base64");
  check(bytes.length <= 2097152, "Maksimum 2 MB.");
  const size = (() => {
    try {
      return imageSize(bytes);
    } catch {
      return null;
    }
  })();
  const qr = kind === "qris";
  check(
    size &&
      ["png", "jpg", ...(qr ? [] : ["webp"])].includes(size.type || "") &&
      Math.min(size.width, size.height) >= (qr ? 192 : 1) &&
      Math.max(size.width, size.height) <= (qr ? 2048 : 3000),
    "Format atau ukuran foto salah.",
  );
  const key = `${m}/${kind}/${token()}.${size.type}`;
  await c.env.FILES.put(key, bytes, {
    httpMetadata: {
      contentType: "image/" + (size.type === "jpg" ? "jpeg" : size.type),
    },
  });
  return key;
}
export function files(app: API) {
  app.get("/api/file/:kind/:id", async (c) => {
    const input = file.safeParse(c.req.param());
    check(input.success);
    const { kind, id } = input.data;
    const key = await transaction(c.env, async (sql) => {
      const u = await authorize(c, sql, "shop"),
        m = u.merchant_id;
      const [row] =
        kind === "products"
          ? await sql`select image from products where merchant_id=${m} and id=${id} and (${u.role === "owner"} or active and available and archived_at is null)`
          : kind === "repairs"
            ? await sql`select photo as image from repair_tickets where merchant_id=${m} and id=${id} and ${u.repairs_enabled}`
            : await sql`select case when ${kind === "logo"} then logo else qris_image end as image from merchants where id=${m} and id=${id}`;
      check(
        m && ownedImage(row?.image, m, kind),
        "Gambar tidak ditemukan.",
        404,
      );
      return String(row.image);
    });
    const obj = await c.env.FILES.get(key);
    check(obj, "Gambar tidak ditemukan.", 404);
    c.header(
      "Content-Type",
      key.endsWith(".png")
        ? "image/png"
        : key.endsWith(".webp")
          ? "image/webp"
          : "image/jpeg",
    );
    c.header("Content-Security-Policy", "default-src 'none'; sandbox");
    return c.body(obj.body);
  });
}
// Legacy UUID file paths can be copied verbatim to private R2.
export function ownedImage(
  path: unknown,
  m: number,
  kind: Kind,
): path is string {
  if (typeof path !== "string") return false;
  const [a, b, name, more] = path.split("/");
  if (!name || more !== undefined) return false;
  if (a === String(m) && b === kind)
    return /^[a-f0-9]{48}\.(png|jpg|webp)$/.test(name);
  return (
    a === (kind === "logo" ? "logos" : kind) &&
    b === String(m) &&
    /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}\.(jpg|png)$/i.test(name)
  );
}
