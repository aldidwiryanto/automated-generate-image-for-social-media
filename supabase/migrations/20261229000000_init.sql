-- 1. Tabel konfigurasi per user (3 kredensial + preferensi konten & gambar)
create table if not exists public.user_configs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  meta_access_token text not null default '',
  ig_user_id text not null default '',
  gemini_api_key text not null default '',
  content_topic text not null default 'Tips bisnis digital dan pemasaran online',
  image_style text not null default 'Modern minimalist editorial illustration, clean lighting, high contrast',
  cities text not null default 'Mataram, Mamuju, Denpasar, Makassar, Surabaya',
  city_index integer not null default 0,
  auto_post_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Tabel riwayat posting & limit 1 gambar per hari
create table if not exists public.post_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_date date not null default current_date,
  city text not null,
  caption text not null,
  image_prompt text not null,
  image_url text,
  ig_media_id text,
  status text not null check (status in ('published', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_post_logs_user_date on public.post_logs(user_id, post_date);

-- 3. Row Level Security (RLS)
alter table public.user_configs enable row level security;
alter table public.post_logs enable row level security;

create policy "Users can manage own config"
  on public.user_configs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can view own post logs"
  on public.post_logs for select
  using (auth.uid() = user_id);

-- 4. Storage bucket publik untuk gambar hasil generate (dibutuhkan Meta Graph API)
insert into storage.buckets (id, name, public)
values ('social-images', 'social-images', true)
on conflict (id) do nothing;

create policy "Public read social-images"
  on storage.objects for select
  using (bucket_id = 'social-images');
