// ==========================================================================
// OZMO INNOVATIONS — PROJECTS DATA & CRUD MODULE
// ==========================================================================

import { requireSupabaseClient } from './supabase-client.js';
import { isValidHttpUrl, slugify } from './components.js';
import { deleteStoragePaths, resolveImageUrls } from './storage.js';

function sanitizeSearchToken(str) {
  return String(str || '').replace(/[,()%*]/g, ' ').trim();
}

export async function fetchProjects({
  page = 1,
  pageSize = 12,
  search = '',
  category = 'all',
  status = 'all',
  publishedOnly = false,
  visibility = 'all',
  featuredOnly = false,
  sort = 'order',
} = {}) {
  const supabase = requireSupabaseClient();

  let query = supabase
    .from('projects')
    .select('*', { count: 'exact' });

  if (publishedOnly) {
    query = query.eq('is_published', true);
  } else if (visibility === 'published') {
    query = query.eq('is_published', true);
  } else if (visibility === 'draft') {
    query = query.eq('is_published', false);
  }

  if (category && category !== 'all') {
    query = query.eq('category', category);
  }
  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (featuredOnly) {
    query = query.eq('is_featured', true);
  }

  const cleanQ = sanitizeSearchToken(search);
  if (cleanQ) {
    query = query.or(
      `title.ilike.%${cleanQ}%,client_name.ilike.%${cleanQ}%,category.ilike.%${cleanQ}%,short_description.ilike.%${cleanQ}%`
    );
  }

  switch (sort) {
    case 'newest':
      query = query.order('created_at', { ascending: false });
      break;
    case 'featured':
      query = query.order('is_featured', { ascending: false }).order('display_order', { ascending: true });
      break;
    case 'alpha':
      query = query.order('title', { ascending: true });
      break;
    case 'views':
      query = query.order('view_count', { ascending: false });
      break;
    case 'order':
    default:
      query = query.order('display_order', { ascending: true }).order('created_at', { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const projects = data || [];
  const imagePaths = projects.flatMap((p) => [p.thumbnail_path, p.logo_path]).filter(Boolean);
  const signedMap = await resolveImageUrls(imagePaths);

  const enriched = projects.map((p) => ({
    ...p,
    thumbnail_url: p.thumbnail_path ? signedMap[p.thumbnail_path] || null : null,
    logo_url: p.logo_path ? signedMap[p.logo_path] || null : null,
  }));

  return {
    projects: enriched,
    total: count || 0,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil((count || 0) / pageSize)),
  };
}

export async function fetchProjectById(projectId) {
  const supabase = requireSupabaseClient();

  const [projectRes, imagesRes, linksRes, servicesRes] = await Promise.all([
    supabase.from('projects').select('*').eq('id', projectId).single(),
    supabase
      .from('project_images')
      .select('*')
      .eq('project_id', projectId)
      .order('display_order', { ascending: true }),
    supabase
      .from('project_links')
      .select('*')
      .eq('project_id', projectId)
      .order('display_order', { ascending: true }),
    supabase
      .from('service_projects')
      .select('service_id, services ( id, name, slug, icon )')
      .eq('project_id', projectId),
  ]);

  if (projectRes.error || !projectRes.data) {
    throw new Error(projectRes.error?.message || 'Project not found.');
  }

  const project = projectRes.data;
  const images = imagesRes.data || [];
  const links = linksRes.data || [];
  const services = (servicesRes.data || []).map((row) => row.services).filter(Boolean);

  const allPaths = [
    project.thumbnail_path,
    project.logo_path,
    ...images.map((img) => img.storage_path),
  ].filter(Boolean);

  const signedMap = await resolveImageUrls(allPaths);

  return {
    ...project,
    thumbnail_url: project.thumbnail_path ? signedMap[project.thumbnail_path] || null : null,
    logo_url: project.logo_path ? signedMap[project.logo_path] || null : null,
    images: images.map((img) => ({
      ...img,
      url: signedMap[img.storage_path] || null,
    })),
    links,
    services,
  };
}

export async function fetchPresentationSequence({ includeDrafts = false } = {}) {
  const supabase = requireSupabaseClient();
  let query = supabase
    .from('projects')
    .select('id, title, category, status')
    .order('is_featured', { ascending: false })
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (!includeDrafts) {
    query = query.eq('is_published', true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export function validateProjectPayload(payload, extraLinks = []) {
  if (!payload.title || payload.title.trim().length < 2) {
    throw new Error('Project title must be at least 2 characters.');
  }
  if (!payload.category) {
    throw new Error('Please select a project category.');
  }

  const urlFields = [
    ['Website Demo URL', payload.website_demo_url],
    ['App Store URL', payload.app_store_url],
    ['Play Store URL', payload.play_store_url],
    ['Video Demo URL', payload.video_demo_url],
  ];

  for (const [label, val] of urlFields) {
    if (val && !isValidHttpUrl(val)) {
      throw new Error(`${label} must start with http:// or https://`);
    }
  }

  for (const link of extraLinks) {
    if (!link.label?.trim()) {
      throw new Error('Every additional external link must have a label.');
    }
    if (!isValidHttpUrl(link.url)) {
      throw new Error(`External link "${link.label}" must have a valid http:// or https:// URL.`);
    }
  }
}

export async function createOrUpdateProject({
  projectId = null,
  payload,
  extraLinks = [],
  serviceIds = [],
  userId,
}) {
  const supabase = requireSupabaseClient();
  validateProjectPayload(payload, extraLinks);

  const baseSlug = slugify(payload.title);
  const record = {
    title: payload.title.trim(),
    client_name: payload.client_name?.trim() || null,
    short_description: payload.short_description?.trim() || null,
    full_description: payload.full_description?.trim() || null,
    category: payload.category,
    status: payload.status || 'completed',
    thumbnail_path: payload.thumbnail_path || null,
    logo_path: payload.logo_path || null,
    technologies: Array.isArray(payload.technologies) ? payload.technologies : [],
    completion_date: payload.completion_date || null,
    website_demo_url: payload.website_demo_url?.trim() || null,
    app_store_url: payload.app_store_url?.trim() || null,
    play_store_url: payload.play_store_url?.trim() || null,
    video_demo_url: payload.video_demo_url?.trim() || null,
    is_featured: Boolean(payload.is_featured),
    is_published: Boolean(payload.is_published),
    display_order: Number.isFinite(Number(payload.display_order)) ? Number(payload.display_order) : 0,
    updated_by: userId || null,
  };

  let savedProject;

  if (projectId) {
    const { data, error } = await supabase
      .from('projects')
      .update(record)
      .eq('id', projectId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    savedProject = data;
  } else {
    record.slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    record.created_by = userId || null;

    const { data, error } = await supabase
      .from('projects')
      .insert(record)
      .select()
      .single();

    if (error) throw new Error(error.message);
    savedProject = data;
  }

  // Sync extra links
  await supabase.from('project_links').delete().eq('project_id', savedProject.id);
  if (extraLinks.length > 0) {
    const linkRows = extraLinks.map((lnk, idx) => ({
      project_id: savedProject.id,
      label: lnk.label.trim(),
      url: lnk.url.trim(),
      link_type: lnk.link_type || 'external',
      display_order: idx,
    }));
    const { error: linkErr } = await supabase.from('project_links').insert(linkRows);
    if (linkErr) throw new Error(linkErr.message);
  }

  // Sync linked services
  await supabase.from('service_projects').delete().eq('project_id', savedProject.id);
  if (serviceIds.length > 0) {
    const spRows = serviceIds.map((sid) => ({
      service_id: sid,
      project_id: savedProject.id,
    }));
    const { error: spErr } = await supabase.from('service_projects').insert(spRows);
    if (spErr) throw new Error(spErr.message);
  }

  return savedProject;
}

export async function addProjectGalleryImages(projectId, items = []) {
  if (!items.length) return [];
  const supabase = requireSupabaseClient();
  const rows = items.map((item, idx) => ({
    project_id: projectId,
    storage_path: item.path,
    caption: item.caption || null,
    display_order: item.display_order ?? idx,
  }));
  const { data, error } = await supabase.from('project_images').insert(rows).select();
  if (error) throw new Error(error.message);
  return data || [];
}

export async function removeProjectGalleryImage(imageRecord) {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('project_images').delete().eq('id', imageRecord.id);
  if (error) throw new Error(error.message);
  if (imageRecord.storage_path) {
    try {
      await deleteStoragePaths([imageRecord.storage_path]);
    } catch (err) {
      console.warn('Storage cleanup note:', err.message);
    }
  }
}

export async function toggleProjectBoolean(projectId, field, value) {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .update({ [field]: Boolean(value) })
    .eq('id', projectId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function duplicateProject(projectId, userId) {
  const supabase = requireSupabaseClient();
  const source = await fetchProjectById(projectId);

  const cloneRecord = {
    title: `${source.title} (Copy)`,
    slug: `${slugify(source.title)}-copy-${Math.random().toString(36).slice(2, 6)}`,
    client_name: source.client_name,
    short_description: source.short_description,
    full_description: source.full_description,
    category: source.category,
    status: source.status,
    thumbnail_path: source.thumbnail_path,
    logo_path: source.logo_path,
    technologies: source.technologies || [],
    completion_date: source.completion_date,
    website_demo_url: source.website_demo_url,
    app_store_url: source.app_store_url,
    play_store_url: source.play_store_url,
    video_demo_url: source.video_demo_url,
    is_featured: false,
    is_published: false,
    display_order: (source.display_order || 0) + 1,
    created_by: userId || null,
    updated_by: userId || null,
  };

  const { data: created, error } = await supabase
    .from('projects')
    .insert(cloneRecord)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (source.links?.length) {
    await supabase.from('project_links').insert(
      source.links.map((l, idx) => ({
        project_id: created.id,
        label: l.label,
        url: l.url,
        link_type: l.link_type,
        display_order: idx,
      }))
    );
  }

  if (source.services?.length) {
    await supabase.from('service_projects').insert(
      source.services.map((s) => ({
        service_id: s.id,
        project_id: created.id,
      }))
    );
  }

  return created;
}

export async function deleteProject(projectId) {
  const supabase = requireSupabaseClient();
  const existing = await fetchProjectById(projectId);

  const storagePaths = [
    existing.thumbnail_path,
    existing.logo_path,
    ...(existing.images || []).map((i) => i.storage_path),
  ].filter(Boolean);

  const { error } = await supabase.from('projects').delete().eq('id', projectId);
  if (error) throw new Error(error.message);

  if (storagePaths.length > 0) {
    try {
      await deleteStoragePaths(storagePaths);
    } catch (err) {
      console.warn('Non-fatal storage cleanup error:', err.message);
    }
  }
}

export async function saveProjectsOrder(orderedIds = []) {
  const supabase = requireSupabaseClient();
  const updates = orderedIds.map((id, index) =>
    supabase.from('projects').update({ display_order: index + 1 }).eq('id', id)
  );
  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed) throw new Error(failed.error.message);
}
