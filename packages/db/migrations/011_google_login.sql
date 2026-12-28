-- Login Google: tautan identitas Google ke user yang ada + pendaftaran
-- tertunda (akun Google baru tetap bikin usaha dan menunggu approval
-- superadmin). Aditif, tidak mengubah data lama.
alter table users add column if not exists google_sub text;
alter table users add column if not exists google_email text;
create unique index if not exists users_google_sub_key on users(google_sub) where google_sub is not null;
create table if not exists pos_google_pending (
 token_hash text primary key,
 google_sub text not null,
 email text not null,
 name text not null,
 expires_at timestamptz not null
);
alter table pos_google_pending enable row level security;
-- Rollback: DROP TABLE pos_google_pending; ALTER TABLE users DROP COLUMN google_sub, DROP COLUMN google_email;
