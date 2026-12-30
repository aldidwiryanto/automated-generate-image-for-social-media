-- Tambah kolom JSONB poster_meta untuk teks tajam di atas background AI (judul, subjudul, tanggal, jam, lokasi, narasumber, benefit, kontak, penyelenggara)
alter table public.user_configs
  add column if not exists poster_meta jsonb not null default '{}'::jsonb;
