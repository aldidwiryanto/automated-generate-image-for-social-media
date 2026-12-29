-- Izinkan status 'draft' untuk hasil Preview Generate (tanpa posting ke IG)
alter table public.post_logs drop constraint if exists post_logs_status_check;
alter table public.post_logs add constraint post_logs_status_check
  check (status in ('published', 'failed', 'draft'));
