create table pos_notifications (
 id bigint generated always as identity primary key,
 merchant_id bigint references merchants(id) on delete cascade,
 kind text not null default 'admin',
 title text not null, body text not null default '',
 created_by bigint, created_at timestamptz not null default now()
);
create table pos_notification_reads (
 user_id bigint not null, notification_id bigint not null references pos_notifications(id) on delete cascade,
 read_at timestamptz not null default now(),
 primary key (user_id, notification_id)
);
alter table pos_notifications enable row level security;
alter table pos_notification_reads enable row level security;
-- Rollback: DROP TABLE pos_notification_reads, pos_notifications;
