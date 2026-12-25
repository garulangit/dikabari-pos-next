import { it, expect } from "vitest";
import { rp } from "./api";
it("uses rupiah with no cents", () => expect(rp(35000)).toBe("Rp35.000"));
import { price, type Product } from "@pos/shared";
it("requires variant, rejects double option and calculates additions in rupiah", () => {
  const p = {
    price: 5000,
    variants: [{ price: 1000, name: "L" }],
    modifiers: [
      { name: "A", multiple: false, options: [{ name: "B", price: 100 }] },
    ],
  } as Product;
  const l = {
    product_id: 1,
    catalog_key: "",
    quantity: 1,
    modifiers: [{ group: 0, option: 0 }],
  };
  expect(price(p, l)).toBeNull();
  expect(price(p, { ...l, variant: 0 })?.price).toBe(6100);
  expect(
    price(p, { ...l, variant: 0, modifiers: [...l.modifiers, ...l.modifiers] }),
  ).toBeNull();
});
import { csv } from "../routes/Reports";
import type { Report } from "@pos/shared";
it("neutralizes CSV formulas", () => {
  expect(
    csv([
      {
        created_at: new Date().toISOString(),
        number: "DK",
        cashier_name: " =1",
        status: "completed",
        payment_method: "cash",
        subtotal: 10,
        total: 10,
        discount: 0,
        cost: 4,
      } as Report["rows"][number],
    ]),
  ).toContain("' =1");
});
