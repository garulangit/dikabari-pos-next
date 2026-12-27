-- Menu selera: ketuk di kasir langsung membuka pilihan (topping dll).
-- Menu biasa langsung masuk pesanan dengan bawaan, diubah lewat pensil.
-- Foto opsi topping disimpan di options jsonb grup (image_product_id),
-- tanpa kolom baru. Aditif.
alter table products
  add column if not exists choose_on_click boolean not null default false;
-- Rollback: ALTER TABLE products DROP COLUMN choose_on_click;
