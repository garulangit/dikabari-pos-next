-- Pengajuan servis mandiri pelanggan: tiket status 'requested' dibuat publik
-- sebelum merchant menerima, jadi belum ada user merchant yang mencatatnya.
alter table repair_tickets alter column user_id drop not null;
