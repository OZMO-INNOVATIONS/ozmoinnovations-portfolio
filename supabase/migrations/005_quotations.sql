-- ============================================================================
-- OZMO INNOVATIONS — 005 CLIENT QUOTATIONS TABLE & RLS POLICIES
-- ============================================================================

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  client_name text not null,
  client_company text,
  client_email text,
  client_phone text,
  project_type text not null default 'Website Development',
  project_title text not null,
  currency text not null default 'INR',
  tax_percent numeric(5,2) not null default 18,
  discount_percent numeric(5,2) not null default 0,
  timeline text,
  payment_terms text,
  notes text,
  items jsonb not null default '[]',
  subtotal numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  status text not null default 'sent' check (status in ('draft', 'sent', 'approved')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists quotations_created_by_idx on public.quotations (created_by, created_at desc);

create trigger trg_quotations_updated_at
  before update on public.quotations
  for each row execute function public.set_updated_at();

grant select, insert, update, delete on public.quotations to authenticated;

alter table public.quotations enable row level security;

drop policy if exists "quotations_select_own_or_admin" on public.quotations;
create policy "quotations_select_own_or_admin"
  on public.quotations for select
  to authenticated
  using (
    (select auth.uid()) = created_by
    or (select private.is_admin())
  );

drop policy if exists "quotations_insert_active_users" on public.quotations;
create policy "quotations_insert_active_users"
  on public.quotations for insert
  to authenticated
  with check (
    (select auth.uid()) = created_by
    and (select private.is_active_user())
  );

drop policy if exists "quotations_update_own_or_admin" on public.quotations;
create policy "quotations_update_own_or_admin"
  on public.quotations for update
  to authenticated
  using (
    (select auth.uid()) = created_by
    or (select private.is_admin())
  )
  with check (
    (select auth.uid()) = created_by
    or (select private.is_admin())
  );

drop policy if exists "quotations_delete_own_or_admin" on public.quotations;
create policy "quotations_delete_own_or_admin"
  on public.quotations for delete
  to authenticated
  using (
    (select auth.uid()) = created_by
    or (select private.is_admin())
  );
