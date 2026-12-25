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
): Promise<z.output<E["output"]>> {
  if (!e.input.safeParse(data).success)
    throw new Failure("Periksa kembali isian.", 422);
  const response = await fetch(base + e.path, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Failure(ApiError.parse(result).error.message, response.status);
  return e.output.parse(result);
}
export const rp = (amount: number) => "Rp" + amount.toLocaleString("id-ID");
export const date = (s: string) =>
  new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });
