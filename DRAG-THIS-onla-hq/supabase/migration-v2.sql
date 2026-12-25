-- ONLA HQ v2 migration. Run once in Supabase > SQL Editor after schema.sql.
create table if not exists public.settings (
  key text primary key,
  value text not null
);
insert into public.settings (key, value) values
  ('sales_target_month', '300000'),
  ('reserve_target', '600000'),
  ('reserve_balance', '0')
on conflict (key) do nothing;

alter table public.tasks add column if not exists category text default 'general';

create table if not exists public.sops (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  created_at timestamptz default now()
);

alter table public.settings enable row level security;
alter table public.sops enable row level security;
drop policy if exists "owner_all" on public.settings;
drop policy if exists "owner_all" on public.sops;
create policy "owner_all" on public.settings for all to authenticated using (true) with check (true);
create policy "owner_all" on public.sops for all to authenticated using (true) with check (true);
