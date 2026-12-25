-- Only loaded by the ephemeral PostgreSQL test process. Not a migration.
create table platforms(id bigserial primary key,monthly_price integer default 35000,trial_days integer default 14,created_at timestamp,updated_at timestamp);
insert into platforms(id) values (1);
create table merchants(id bigserial primary key,name text not null,address text,phone text,logo text,receipt_footer text,paper_width integer default 58,prevent_negative boolean default true,trial_ends_at timestamp,subscription_ends_at timestamp,suspended_at timestamp,approval text default 'approved',cashier_discount integer default 10,qris_image text,repairs_enabled boolean default false,created_at timestamp,updated_at timestamp);
create table users(id bigserial primary key, merchant_id bigint references merchants,role text,name text,username text unique,email text unique,password text,active boolean default true,session_version integer default 1,created_at timestamp,updated_at timestamp,unique(merchant_id,id));
create table audit_logs(id bigserial primary key,merchant_id bigint references merchants,user_id bigint references users,action text,details json,created_at timestamp,updated_at timestamp);
