import { health, ApiError, type Endpoint, type z } from "@pos/shared";
export const base = import.meta.env.VITE_API_ORIGIN ?? "";
export async function ping() {
  return health.parse(
    await (await fetch(base + "/api/health", { cache: "no-store" })).json(),
  );
}
export class Failure extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function call<E extends Endpoint>(
  e: E,
  data: z.input<E["input"]>,
  challenge?: string,
): Promise<z.output<E["output"]>> {
  if (!e.input.safeParse(data).success)
    throw new Failure("Periksa kembali isian.", 422);
  const response = await fetch(base + e.path, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(challenge ? { "X-Turnstile": challenge } : {}),
    },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Failure(ApiError.parse(result).error.message, response.status);
  return e.output.parse(result) as z.output<E["output"]>;
}
export const rp = (amount: number) => "Rp" + amount.toLocaleString("id-ID");
export const date = (s: string) =>
  new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
export function encode(form: FormData, name = "photo") {
  const f = form.get(name);
  if (!(f instanceof File) || !f.size) return;
  if (f.size > 2097152) throw new Failure("Gambar maksimal 2 MB.", 422);
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(f);
  });
}
