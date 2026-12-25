create table pos_sessions (
 token_hash char(64) primary key, user_id bigint not null references users(id),
 session_version integer not null, expires_at timestamptz not null
);
create index pos_sessions_expiry on pos_sessions(expires_at);
alter table pos_sessions enable row level security;
-- Rollback after stopping Workers: DROP TABLE pos_sessions;
