-- Baris bebas penawaran servis (nama+harga, tanpa katalog).
-- Aditif: item nota jasa tidak menunjuk produk.
alter table sale_items alter column product_id drop not null;
