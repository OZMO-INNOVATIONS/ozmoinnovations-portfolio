// ==========================================================================
// OZMO INNOVATIONS — COMPANY SERVICES MODULE
// ==========================================================================

import { requireSupabaseClient } from './supabase-client.js';
import { slugify } from './components.js';
import { resolveImageUrls } from './storage.js';

export async function fetchServices({ publishedOnly = false, search = '' } = {}) {
  const supabase = requireSupabaseClient();
  let query = supabase
    .from('services')
    .select(`
      *,
      service_projects (
        project_id,
        projects ( id, title, is_published )
      )
    `)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (publishedOnly) {
    query = query.eq('is_published', true);
  }
  if (search.trim()) {
    const clean = search.replace(/[,()%*]/g, ' ').trim();
    query = query.or(`name.ilike.%${clean}%,short_description.ilike.%${clean}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data || []).map((srv) => {
    const linkedProjects = (srv.service_projects || [])
      .map((sp) => sp.projects)
      .filter((p) => p && (!publishedOnly || p.is_published));
    return {
      ...srv,
      related_projects: linkedProjects,
    };
  });
}

export async function fetchServiceWithProjects(serviceId, { publishedOnly = true } = {}) {
  const supabase = requireSupabaseClient();
  const { data: service, error } = await supabase
    .from('services')
    .select('*')
    .eq('id', serviceId)
    .single();

  if (error || !service) throw new Error(error?.message || 'Service not found.');

  const { data: links, error: linkErr } = await supabase
    .from('service_projects')
    .select(`
      projects (*)
    `)
    .eq('service_id', serviceId);

  if (linkErr) throw new Error(linkErr.message);

  let projects = (links || []).map((l) => l.projects).filter(Boolean);
  if (publishedOnly) {
    projects = projects.filter((p) => p.is_published);
  }

  const signedMap = await resolveImageUrls(projects.map((p) => p.thumbnail_path).filter(Boolean));
  projects = projects.map((p) => ({
    ...p,
    thumbnail_url: p.thumbnail_path ? signedMap[p.thumbnail_path] || null : null,
  }));

  return { service, projects };
}

export async function saveService({ serviceId = null, payload, linkedProjectIds = [] }) {
  const supabase = requireSupabaseClient();
  if (!payload.name || payload.name.trim().length < 2) {
    throw new Error('Service name must be at least 2 characters.');
  }

  const record = {
    name: payload.name.trim(),
    icon: payload.icon || 'layers',
    short_description: payload.short_description?.trim() || null,
    detailed_description: payload.detailed_description?.trim() || null,
    benefits: Array.isArray(payload.benefits) ? payload.benefits : [],
    technologies: Array.isArray(payload.technologies) ? payload.technologies : [],
    is_featured: Boolean(payload.is_featured),
    is_published: Boolean(payload.is_published),
    display_order: Number.isFinite(Number(payload.display_order)) ? Number(payload.display_order) : 0,
  };

  let saved;
  if (serviceId) {
    const { data, error } = await supabase
      .from('services')
      .update(record)
      .eq('id', serviceId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    saved = data;
  } else {
    record.slug = `${slugify(payload.name)}-${Math.random().toString(36).slice(2, 5)}`;
    const { data, error } = await supabase
      .from('services')
      .insert(record)
      .select()
      .single();
    if (error) throw new Error(error.message);
    saved = data;
  }

  await supabase.from('service_projects').delete().eq('service_id', saved.id);
  if (linkedProjectIds.length > 0) {
    const rows = linkedProjectIds.map((pid) => ({
      service_id: saved.id,
      project_id: pid,
    }));
    const { error: spErr } = await supabase.from('service_projects').insert(rows);
    if (spErr) throw new Error(spErr.message);
  }

  return saved;
}

export async function deleteService(serviceId) {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.from('services').delete().eq('id', serviceId);
  if (error) throw new Error(error.message);
}
