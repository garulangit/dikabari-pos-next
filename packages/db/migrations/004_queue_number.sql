-- Nomor antrian harian per usaha (A001, reset tiap hari WIB).
-- Aditif: kolom nullable, transaksi lama tetap null.
alter table sales add column if not exists queue_number int;
create index if not exists sales_queue_idx on sales (merchant_id, created_at);
