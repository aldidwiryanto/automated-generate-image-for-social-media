-- Izinkan mode tanpa login sementara menggunakan DEFAULT_USER_ID
alter table public.user_configs drop constraint if exists user_configs_user_id_fkey;
alter table public.post_logs drop constraint if exists post_logs_user_id_fkey;
