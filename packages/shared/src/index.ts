import { z } from "zod";
export { z };
export const ApiError = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export const Role = z.enum(["owner", "cashier", "superadmin"]);
export const empty = z.object({}).strict();
export const ok = z.object({ ok: z.literal(true) });
export const health = ok.extend({
  env: z.string(),
  monthly_price: z.number(),
  trial_days: z.number(),
});
export const endpoint = <I extends z.ZodTypeAny, O extends z.ZodTypeAny>(
  path: string,
  input: I,
  output: O,
) => ({ path: "/api/" + path, input, output });
export type Endpoint = ReturnType<typeof endpoint>;
