-- Tanda pemakaian produk: jual di kasir / pakai di servis / dua-duanya.
-- Aditif: produk lama default 'both' (tampil di kasir dan servis).
alter table products add column if not exists usage text not null default 'both';
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'products_usage_check'
  ) then
    alter table products
      add constraint products_usage_check
      check (usage in ('sale', 'service', 'both'));
  end if;
end $$;
