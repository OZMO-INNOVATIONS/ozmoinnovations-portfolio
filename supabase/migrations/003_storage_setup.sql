-- ============================================================================
-- OZMO INNOVATIONS — 003 SUPABASE STORAGE BUCKET & ACCESS POLICIES
-- ============================================================================

-- Create private bucket 'ozmo-projects' (protected via signed URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ozmo-projects',
  'ozmo-projects',
  false,
  10485760, -- 10 MB
  array['image/webp', 'image/png', 'image/jpeg', 'image/svg+xml']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Active authenticated staff & admin can read/sign objects in ozmo-projects
drop policy if exists "ozmo_projects_read_active_users" on storage.objects;
create policy "ozmo_projects_read_active_users"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'ozmo-projects'
    and (select private.is_active_user())
  );

-- Only active admins can upload, overwrite (upsert), or delete objects
drop policy if exists "ozmo_projects_insert_admin" on storage.objects;
create policy "ozmo_projects_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'ozmo-projects'
    and (select private.is_admin())
  );

drop policy if exists "ozmo_projects_update_admin" on storage.objects;
create policy "ozmo_projects_update_admin"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'ozmo-projects'
    and (select private.is_admin())
  )
  with check (
    bucket_id = 'ozmo-projects'
    and (select private.is_admin())
  );

drop policy if exists "ozmo_projects_delete_admin" on storage.objects;
create policy "ozmo_projects_delete_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'ozmo-projects'
    and (select private.is_admin())
  );
