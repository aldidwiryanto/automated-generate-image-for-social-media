-- Tambah kolom jam auto-post harian (0-23 WIB, default 09:00 WIB)
alter table public.user_configs
  add column if not exists schedule_hour integer not null default 9;
