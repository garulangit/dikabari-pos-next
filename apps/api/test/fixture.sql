-- Only loaded by the ephemeral PostgreSQL test process. Not a migration.
create table platforms(id bigserial primary key,monthly_price integer default 35000,trial_days integer default 14,created_at timestamp,updated_at timestamp);
insert into platforms(id) values (1);
