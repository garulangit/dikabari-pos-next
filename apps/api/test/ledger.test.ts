import { it, expect } from "vitest";
import { remaining, replay } from "../src/lib/ledger";
it("respects reservations even when negative balances are allowed", () => {
  expect(remaining(5, 3, 2, true, "item")).toBe(3);
  expect(() => remaining(5, 3, 3, false, "item")).toThrow("Stok");
  expect(() => remaining(1, 0, 2, true, "item")).toThrow("Stok");
  expect(remaining(1, 0, 2, false, "item")).toBe(-1);
});
it("requires the original actor and exact payload hash on a replay", () => {
  expect(() => replay(5, "a", 5, "a")).not.toThrow();
  expect(() => replay(5, "a", 5, "b")).toThrow("Kunci");
  expect(() => replay(5, "a", 4, "a")).toThrow("Kunci");
});
