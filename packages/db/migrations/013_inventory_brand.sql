alter table merchants add column pos_palette text not null default 'hutan'
 check(pos_palette in ('hutan','laut','nila','anggur','tanah','batu'));
create table pos_stock_counts(
 id bigint generated always as identity primary key,
 merchant_id bigint not null,
 opened_by bigint not null,
 closed_by bigint,
 request_key uuid not null,
 revision integer not null default 0,
 state text not null default 'open' check(state in ('open','closed','cancelled')),
 items jsonb not null,
 matched integer, delta bigint, value bigint, close_hash text,
 opened_at timestamptz not null default now(), closed_at timestamptz,
 unique(merchant_id,request_key),
 foreign key(merchant_id,opened_by) references users(merchant_id,id),
 foreign key(merchant_id,closed_by) references users(merchant_id,id)
);
create unique index pos_one_open_count on pos_stock_counts(merchant_id) where state='open';
alter table pos_stock_counts enable row level security;
-- Rollback after archive and disabling new writes: drop table pos_stock_counts;
-- alter table merchants drop column pos_palette; retain all stock movements.
