-- Notifikasi sistem (stok menipis, pengajuan servis, dll) dibuat saat
-- dibaca, bukan tersimpan. Tabel ini mencatat yang sudah ditutup/dibaca
-- per user beserta sidik isinya: kalau isinya berubah (mis. jumlahnya
-- bertambah), notifikasi muncul lagi sebagai belum dibaca. Aditif.
create table if not exists pos_notification_dismissals (
 user_id bigint not null,
 notif_key text not null,
 fingerprint text not null,
 dismissed_at timestamptz not null default now(),
 primary key (user_id, notif_key)
);
alter table pos_notification_dismissals enable row level security;
-- Rollback: DROP TABLE pos_notification_dismissals;
