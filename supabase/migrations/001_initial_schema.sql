-- ============================================================================
-- OZMO INNOVATIONS — 001 INITIAL DATABASE SCHEMA
-- ============================================================================

create extension if not exists pgcrypto;

-- Non-exposed schema for security helper functions
create schema if not exists private;

-- ----------------------------------------------------------------------------
-- Shared Trigger Function: auto-update updated_at
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null unique,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  is_active boolean not null default true,
  avatar_url text,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_active_idx on public.profiles (role, is_active);
create index if not exists profiles_email_idx on public.profiles (email);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Prevent non-admin users from altering role, is_active, or email
create or replace function private.guard_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_is_admin boolean;
begin
  -- Allow trusted service_role / postgres migrations (no JWT user)
  if auth.uid() is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and is_active = true
  ) into caller_is_admin;

  if not caller_is_admin then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change user roles.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Only administrators can change account activation status.';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Only administrators can change profile email.';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_profiles_guard_columns
  before update on public.profiles
  for each row execute function private.guard_profile_columns();

-- Auto-create profile when an auth.users record is created
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_role text;
  resolved_name text;
begin
  resolved_role := case
    when (new.raw_app_meta_data ->> 'role') in ('admin', 'staff')
      then (new.raw_app_meta_data ->> 'role')
    else 'staff'
  end;

  resolved_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'user'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, role, is_active)
  values (new.id, resolved_name, lower(new.email), resolved_role, true)
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. PROJECTS
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 2),
  slug text not null unique,
  client_name text,
  short_description text,
  full_description text,
  category text not null check (
    category in (
      'Website Development',
      'Web Application',
      'Mobile Application',
      'Shopify / E-commerce',
      'Digital Marketing',
      'AI Automation',
      'Custom Software',
      'Restaurant & Food',
      'Boutique & Fashion',
      'School & Education',
      'Builders & Real Estate',
      'Hospital & Healthcare',
      'Gym & Fitness',
      'Salon & Wellness',
      'Toys & Retail',
      'Other'
    )
  ),
  status text not null default 'completed' check (status in ('completed', 'ongoing')),
  thumbnail_path text,
  logo_path text,
  technologies text[] not null default '{}',
  completion_date date,
  website_demo_url text,
  app_store_url text,
  play_store_url text,
  video_demo_url text,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  display_order integer not null default 0,
  view_count integer not null default 0 check (view_count >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_published_order_idx
  on public.projects (is_published, is_featured desc, display_order asc, created_at desc);
create index if not exists projects_category_idx on public.projects (category);
create index if not exists projects_status_idx on public.projects (status);
create index if not exists projects_technologies_gin_idx on public.projects using gin (technologies);
create index if not exists projects_created_by_idx on public.projects (created_by);
create index if not exists projects_updated_by_idx on public.projects (updated_by);

create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. PROJECT IMAGES
-- ----------------------------------------------------------------------------
create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  storage_path text not null,
  caption text,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_images_project_order_idx
  on public.project_images (project_id, display_order asc);

create trigger trg_project_images_updated_at
  before update on public.project_images
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. PROJECT LINKS
-- ----------------------------------------------------------------------------
create table if not exists public.project_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  label text not null check (char_length(trim(label)) >= 1),
  url text not null check (url ~* '^https?://'),
  link_type text not null default 'external' check (
    link_type in ('website', 'app_store', 'play_store', 'video', 'figma', 'docs', 'external')
  ),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_links_project_order_idx
  on public.project_links (project_id, display_order asc);

create trigger trg_project_links_updated_at
  before update on public.project_links
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. SERVICES
-- ----------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique,
  icon text not null default 'layers',
  short_description text,
  detailed_description text,
  benefits text[] not null default '{}',
  technologies text[] not null default '{}',
  is_featured boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_published_order_idx
  on public.services (is_published, is_featured desc, display_order asc);

create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. SERVICE_PROJECTS (Many-to-Many)
-- ----------------------------------------------------------------------------
create table if not exists public.service_projects (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (service_id, project_id)
);

create index if not exists service_projects_service_idx on public.service_projects (service_id);
create index if not exists service_projects_project_idx on public.service_projects (project_id);

-- ----------------------------------------------------------------------------
-- 7. PRODUCTS (OZMO Internal SaaS / IP Products)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique,
  tagline text,
  description text,
  logo_path text,
  features text[] not null default '{}',
  website_url text,
  demo_url text,
  video_url text,
  pricing_info text,
  status text not null default 'active' check (status in ('active', 'coming_soon')),
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_published_order_idx
  on public.products (is_published, display_order asc, created_at desc);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. PRODUCT IMAGES
-- ----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  caption text,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists product_images_product_order_idx
  on public.product_images (product_id, display_order asc);

create trigger trg_product_images_updated_at
  before update on public.product_images
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. STAFF ACTIVITY
-- ----------------------------------------------------------------------------
create table if not exists public.staff_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (
    activity_type in (
      'project_opened',
      'project_presented',
      'demo_clicked',
      'product_viewed',
      'service_viewed'
    )
  ),
  project_id uuid references public.projects(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  target_label text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists staff_activity_user_created_idx
  on public.staff_activity (user_id, created_at desc);
create index if not exists staff_activity_project_idx
  on public.staff_activity (project_id);
create index if not exists staff_activity_service_idx
  on public.staff_activity (service_id);
create index if not exists staff_activity_product_idx
  on public.staff_activity (product_id);
create index if not exists staff_activity_created_idx
  on public.staff_activity (created_at desc);

-- ----------------------------------------------------------------------------
-- 10. PROJECT VIEWS
-- ----------------------------------------------------------------------------
create table if not exists public.project_views (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  view_mode text not null default 'details' check (view_mode in ('details', 'presentation')),
  created_at timestamptz not null default now()
);

create index if not exists project_views_project_created_idx
  on public.project_views (project_id, created_at desc);
create index if not exists project_views_viewer_created_idx
  on public.project_views (viewer_id, created_at desc);

-- Automatically increment projects.view_count on view insert
create or replace function private.increment_project_view_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.projects
  set view_count = view_count + 1
  where id = new.project_id;
  return new;
end;
$$;

create trigger trg_project_views_increment
  after insert on public.project_views
  for each row execute function private.increment_project_view_count();
