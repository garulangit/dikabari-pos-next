import { check } from "./router";
export function replay(
  userId: number,
  hash: string,
  priorUser: number,
  priorHash: string,
) {
  check(
    priorUser === userId && priorHash === hash,
    "Kunci sudah digunakan. Periksa riwayat.",
    409,
  );
}
export function remaining(
  stock: number,
  held: number,
  quantity: number,
  strict: boolean,
  name: string,
) {
  const balance = stock - quantity;
  check(
    (!strict && !held) || balance >= held,
    "Stok " + name + " tidak cukup.",
  );
  return balance;
}
