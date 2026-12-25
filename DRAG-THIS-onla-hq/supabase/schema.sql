-- ONLA HQ Phase 1 schema. Run once in Supabase > SQL Editor.
create table public.uploads (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  status text not null default 'processing',
  rows_saved int default 0,
  from_date date,
  to_date date,
  errors text,
  uploaded_at timestamptz not null default now()
);

create table public.sales (
  id bigint generated always as identity primary key,
  upload_id uuid references public.uploads(id) on delete set null,
  sale_date date not null,
  bill_no text not null,
  amount numeric(12,2) not null,
  unique (sale_date, bill_no, amount)
);

create table public.expenses (
  id bigint generated always as identity primary key,
  expense_date date not null,
  description text not null,
  category text,
  amount numeric(12,2) not null,
  method text default 'cash',
  status text default 'Paid',
  paid_to text,
  notes text,
  created_at timestamptz default now()
);

create table public.ingredients (
  id bigint generated always as identity primary key,
  name text not null,
  unit text not null,
  price numeric(12,2) not null,
  qty numeric(12,3) not null,
  updated_at timestamptz default now()
);

create table public.recipes (
  id bigint generated always as identity primary key,
  name text not null,
  selling_price numeric(12,2) not null,
  packaging_cost numeric(12,2) default 0
);

create table public.recipe_items (
  id bigint generated always as identity primary key,
  recipe_id bigint references public.recipes(id) on delete cascade,
  ingredient_id bigint references public.ingredients(id) on delete cascade,
  used_qty numeric(12,3) not null
);

create table public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  done boolean default false,
  done_at timestamptz,
  created_at timestamptz default now()
);

-- Row-level security: only logged-in users can read or write.
-- Turn off public signups in Supabase (Authentication > Providers > Email),
-- so the only logged-in user is the owner.
do $$
declare t text;
begin
  foreach t in array array['uploads','sales','expenses','ingredients','recipes','recipe_items','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner_all" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;
