import { it, expect } from "vitest";
import { rp } from "./api";
it("uses rupiah with no cents", () => expect(rp(35000)).toBe("Rp35.000"));
import { price, defaultModifiers, type Product } from "@pos/shared";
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

it("grup wajib harus dipilih, topping boleh banyak, harga = dasar + selisih", () => {
  const p = {
    price: 18000,
    variants: [],
    modifiers: [
      { name: "Ukuran", multiple: false, required: true, options: [{ name: "Reguler", price: 0 }, { name: "Large", price: 5000 }] },
      { name: "Kemanisan", multiple: false, required: true, options: [{ name: "Normal", price: 0 }, { name: "Less Sugar", price: 0 }] },
      { name: "Topping", multiple: true, required: false, options: [{ name: "Extra Shot", price: 8000 }, { name: "Jelly", price: 3000 }] },
    ],
  } as unknown as Product;
  const l = { product_id: 1, catalog_key: "", quantity: 1, modifiers: [] as { group: number; option: number }[] };
  // Tanpa pilihan wajib: ditolak.
  expect(price(p, l)).toBeNull();
  // Bawaan kasir: opsi pertama grup wajib, harga dasar.
  expect(defaultModifiers(p)).toEqual([{ group: 0, option: 0 }, { group: 1, option: 0 }]);
  expect(price(p, { ...l, modifiers: defaultModifiers(p) })?.price).toBe(18000);
  // Large + Less Sugar + dua topping.
  const full = price(p, { ...l, modifiers: [
    { group: 0, option: 1 }, { group: 1, option: 1 },
    { group: 2, option: 0 }, { group: 2, option: 1 },
  ] });
  expect(full?.price).toBe(18000 + 5000 + 8000 + 3000);
  expect(full?.options).toEqual([
    "Ukuran · Large", "Kemanisan · Less Sugar",
    "Topping · Extra Shot", "Topping · Jelly",
  ]);
  // Dua pilihan di grup pilih-satu: ditolak.
  expect(price(p, { ...l, modifiers: [
    { group: 0, option: 0 }, { group: 0, option: 1 }, { group: 1, option: 0 },
  ] })).toBeNull();
});

import { formatRupiahInput, pastedRupiah } from "./Rupiah";
it("formats loaded rupiah and accepts only whole pasted amounts", () => {
  for(const [digits,display] of [["",""],["0","0"],["1000","1.000"],["12000","12.000"],["999999999999","999.999.999.999"]]){
    expect(formatRupiahInput(digits)).toBe(display);
    if(digits) expect(pastedRupiah("Rp "+display)).toBe(digits);
  }
  for(const value of ["12,50","1.5","-1000","1e4"]) expect(pastedRupiah(value)).toBeNull();
});
