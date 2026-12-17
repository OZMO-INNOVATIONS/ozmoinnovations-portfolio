-- ============================================================================
-- OZMO INNOVATIONS — 002 ROW LEVEL SECURITY (RLS) POLICIES & GRANTS
-- ============================================================================

-- Grant Data API table access to authenticated role (RLS governs row access)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Helper functions inside non-exposed private schema
create or replace function private.is_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function private.is_active_user()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and is_active = true
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_active_user() to authenticated;

-- Enable RLS on every public table
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.project_links enable row level security;
alter table public.services enable row level security;
alter table public.service_projects enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.staff_activity enable row level security;
alter table public.project_views enable row level security;

-- ----------------------------------------------------------------------------
-- PROFILES POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (
    ((select auth.uid()) = id and is_active = true)
    or (select private.is_admin())
  )
  with check (
    (select auth.uid()) = id
    or (select private.is_admin())
  );

drop policy if exists "profiles_insert_admin_only" on public.profiles;
create policy "profiles_insert_admin_only"
  on public.profiles for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
  on public.profiles for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- PROJECTS POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "projects_select_published_or_admin" on public.projects;
create policy "projects_select_published_or_admin"
  on public.projects for select
  to authenticated
  using (
    (is_published = true and (select private.is_active_user()))
    or (select private.is_admin())
  );

drop policy if exists "projects_insert_admin" on public.projects;
create policy "projects_insert_admin"
  on public.projects for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "projects_update_admin" on public.projects;
create policy "projects_update_admin"
  on public.projects for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "projects_delete_admin" on public.projects;
create policy "projects_delete_admin"
  on public.projects for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- PROJECT IMAGES POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "project_images_select_visible" on public.project_images;
create policy "project_images_select_visible"
  on public.project_images for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      (select private.is_active_user())
      and exists (
        select 1 from public.projects p
        where p.id = project_images.project_id and p.is_published = true
      )
    )
  );

drop policy if exists "project_images_insert_admin" on public.project_images;
create policy "project_images_insert_admin"
  on public.project_images for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "project_images_update_admin" on public.project_images;
create policy "project_images_update_admin"
  on public.project_images for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "project_images_delete_admin" on public.project_images;
create policy "project_images_delete_admin"
  on public.project_images for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- PROJECT LINKS POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "project_links_select_visible" on public.project_links;
create policy "project_links_select_visible"
  on public.project_links for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      (select private.is_active_user())
      and exists (
        select 1 from public.projects p
        where p.id = project_links.project_id and p.is_published = true
      )
    )
  );

drop policy if exists "project_links_insert_admin" on public.project_links;
create policy "project_links_insert_admin"
  on public.project_links for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "project_links_update_admin" on public.project_links;
create policy "project_links_update_admin"
  on public.project_links for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "project_links_delete_admin" on public.project_links;
create policy "project_links_delete_admin"
  on public.project_links for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- SERVICES POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "services_select_published_or_admin" on public.services;
create policy "services_select_published_or_admin"
  on public.services for select
  to authenticated
  using (
    (is_published = true and (select private.is_active_user()))
    or (select private.is_admin())
  );

drop policy if exists "services_insert_admin" on public.services;
create policy "services_insert_admin"
  on public.services for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "services_update_admin" on public.services;
create policy "services_update_admin"
  on public.services for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "services_delete_admin" on public.services;
create policy "services_delete_admin"
  on public.services for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- SERVICE_PROJECTS POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "service_projects_select_visible" on public.service_projects;
create policy "service_projects_select_visible"
  on public.service_projects for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      (select private.is_active_user())
      and exists (
        select 1 from public.services s
        join public.projects p on p.id = service_projects.project_id
        where s.id = service_projects.service_id
          and s.is_published = true
          and p.is_published = true
      )
    )
  );

drop policy if exists "service_projects_insert_admin" on public.service_projects;
create policy "service_projects_insert_admin"
  on public.service_projects for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "service_projects_delete_admin" on public.service_projects;
create policy "service_projects_delete_admin"
  on public.service_projects for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- PRODUCTS & PRODUCT_IMAGES POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "products_select_published_or_admin" on public.products;
create policy "products_select_published_or_admin"
  on public.products for select
  to authenticated
  using (
    (is_published = true and (select private.is_active_user()))
    or (select private.is_admin())
  );

drop policy if exists "products_insert_admin" on public.products;
create policy "products_insert_admin"
  on public.products for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "products_update_admin" on public.products;
create policy "products_update_admin"
  on public.products for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "products_delete_admin" on public.products;
create policy "products_delete_admin"
  on public.products for delete
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "product_images_select_visible" on public.product_images;
create policy "product_images_select_visible"
  on public.product_images for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      (select private.is_active_user())
      and exists (
        select 1 from public.products pr
        where pr.id = product_images.product_id and pr.is_published = true
      )
    )
  );

drop policy if exists "product_images_insert_admin" on public.product_images;
create policy "product_images_insert_admin"
  on public.product_images for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "product_images_update_admin" on public.product_images;
create policy "product_images_update_admin"
  on public.product_images for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "product_images_delete_admin" on public.product_images;
create policy "product_images_delete_admin"
  on public.product_images for delete
  to authenticated
  using ((select private.is_admin()));

-- ----------------------------------------------------------------------------
-- STAFF ACTIVITY & PROJECT VIEWS POLICIES
-- ----------------------------------------------------------------------------
drop policy if exists "staff_activity_select_own_or_admin" on public.staff_activity;
create policy "staff_activity_select_own_or_admin"
  on public.staff_activity for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_admin())
  );

drop policy if exists "staff_activity_insert_own" on public.staff_activity;
create policy "staff_activity_insert_own"
  on public.staff_activity for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.is_active_user())
  );

drop policy if exists "project_views_select_own_or_admin" on public.project_views;
create policy "project_views_select_own_or_admin"
  on public.project_views for select
  to authenticated
  using (
    (select auth.uid()) = viewer_id
    or (select private.is_admin())
  );

drop policy if exists "project_views_insert_own" on public.project_views;
create policy "project_views_insert_own"
  on public.project_views for insert
  to authenticated
  with check (
    (select auth.uid()) = viewer_id
    and (select private.is_active_user())
  );
