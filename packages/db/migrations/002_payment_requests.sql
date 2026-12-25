create table pos_payment_requests (
 merchant_id bigint not null, user_id bigint not null,
 idempotency_key uuid not null, request_hash char(64) not null,
 payload jsonb not null, created_at timestamptz not null default now(),
 primary key (merchant_id,idempotency_key),
 foreign key (merchant_id,user_id) references users(merchant_id,id)
);
alter table pos_payment_requests enable row level security;
-- Rollback after stopping Workers and archiving receipts: DROP TABLE pos_payment_requests;
-- sales retains its existing unique key and request_hash.
