-- Grup pilihan template (submenu/varian): Ukuran, Kemanisan, Level, Topping.
-- Dibuat sekali per usaha, ditempel ke banyak produk. Selisih harga nempel
-- di grup (options jsonb: [{name, price}]), bukan per produk. Aditif.
create table if not exists pos_option_groups (
  id bigint generated always as identity primary key,
  merchant_id bigint not null references merchants(id) on delete cascade,
  name text not null,
  multiple boolean not null default false,
  required boolean not null default false,
  options jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (merchant_id, id),
  unique (merchant_id, name)
);
create table if not exists pos_product_option_groups (
  merchant_id bigint not null,
  product_id bigint not null,
  group_id bigint not null,
  sort integer not null default 0,
  primary key (product_id, group_id),
  foreign key (merchant_id, product_id) references products(merchant_id, id) on delete cascade,
  foreign key (merchant_id, group_id) references pos_option_groups(merchant_id, id) on delete cascade
);
create index if not exists pos_product_option_groups_product_idx
  on pos_product_option_groups (merchant_id, product_id, sort);
alter table pos_option_groups enable row level security;
alter table pos_product_option_groups enable row level security;
-- Rollback: DROP TABLE pos_product_option_groups, pos_option_groups;
-- (snapshot varian di sale_items.options tidak ikut hilang.)
