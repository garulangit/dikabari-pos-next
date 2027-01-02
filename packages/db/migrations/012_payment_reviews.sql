-- Apply before upgrading clients. Never drop while unresolved requests exist.
create table pos_payment_reviews (
 id bigint generated always as identity primary key,
 merchant_id bigint not null,
 user_id bigint not null,
 shift_id bigint not null,
 idempotency_key uuid not null,
 request_hash char(64) not null,
 method text not null check(method in ('cash','qris')),
 created_at timestamptz not null default now(),
 resolved_at timestamptz,
 cancelled boolean not null default false,
 unique(merchant_id,idempotency_key),
 foreign key (merchant_id,user_id) references users(merchant_id,id),
 foreign key (merchant_id,shift_id) references shifts(merchant_id,id)
);
create index pos_review_open on pos_payment_reviews(merchant_id,shift_id) where resolved_at is null;
alter table pos_payment_reviews enable row level security;
-- Rollback after reconciliation and retiring old clients: archive then drop table pos_payment_reviews.
