// ==========================================================================
// OZMO INNOVATIONS — SALES ACTIVITY TRACKING & ADMIN ANALYTICS
// ==========================================================================

import { ACTIVITY_LABELS } from './config.js';
import { getSupabaseClient, requireSupabaseClient } from './supabase-client.js';
import { escapeHtml, formatRelativeTime } from './components.js';

export async function logActivity({
  activityType,
  projectId = null,
  serviceId = null,
  productId = null,
  targetLabel = null,
  metadata = {},
}) {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return;

    await supabase.from('staff_activity').insert({
      user_id: userData.user.id,
      activity_type: activityType,
      project_id: projectId,
      service_id: serviceId,
      product_id: productId,
      target_label: targetLabel,
      metadata,
    });
  } catch (err) {
    console.warn('Activity log skipped:', err);
  }
}

export async function logProjectView({ projectId, viewMode = 'details' }) {
  const supabase = getSupabaseClient();
  if (!supabase || !projectId) return;

  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return;

    await supabase.from('project_views').insert({
      project_id: projectId,
      viewer_id: userData.user.id,
      view_mode: viewMode,
    });
  } catch (err) {
    console.warn('Project view log skipped:', err);
  }
}

export async function fetchAdminDashboardData() {
  const supabase = requireSupabaseClient();

  const [
    totalProjectsRes,
    completedRes,
    ongoingRes,
    publishedRes,
    draftRes,
    servicesRes,
    productsRes,
    staffRes,
    recentAddedRes,
    recentUpdatedRes,
    mostViewedRes,
    recentActivityRes,
    allCategoriesRes,
  ] = await Promise.all([
    supabase.from('projects').select('id', { count: 'exact', head: true }),
    supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
    supabase.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'ongoing'),
    supabase.from('projects').select('id', { count: 'exact', head: true }).eq('is_published', true),
    supabase.from('projects').select('id', { count: 'exact', head: true }).eq('is_published', false),
    supabase.from('services').select('id', { count: 'exact', head: true }),
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'staff'),
    supabase
      .from('projects')
      .select('id, title, client_name, category, status, is_published, thumbnail_path, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('projects')
      .select('id, title, client_name, category, status, is_published, thumbnail_path, updated_at')
      .order('updated_at', { ascending: false })
      .limit(5),
    supabase
      .from('projects')
      .select('id, title, client_name, category, status, view_count, thumbnail_path')
      .order('view_count', { ascending: false })
      .limit(5),
    supabase
      .from('staff_activity')
      .select(`
        id,
        activity_type,
        target_label,
        created_at,
        profiles:user_id ( full_name, email ),
        projects:project_id ( id, title )
      `)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase.from('projects').select('category, status'),
  ]);

  const categoryCounts = {};
  (allCategoriesRes.data || []).forEach((row) => {
    categoryCounts[row.category] = (categoryCounts[row.category] || 0) + 1;
  });

  return {
    stats: {
      totalProjects: totalProjectsRes.count || 0,
      completedProjects: completedRes.count || 0,
      ongoingProjects: ongoingRes.count || 0,
      publishedProjects: publishedRes.count || 0,
      draftProjects: draftRes.count || 0,
      totalServices: servicesRes.count || 0,
      totalProducts: productsRes.count || 0,
      totalStaff: staffRes.count || 0,
    },
    recentAdded: recentAddedRes.data || [],
    recentUpdated: recentUpdatedRes.data || [],
    mostViewed: mostViewedRes.data || [],
    recentActivity: recentActivityRes.data || [],
    categoryCounts,
  };
}

export async function fetchFullActivityLog({ limit = 50, activityType = 'all', userId = 'all' } = {}) {
  const supabase = requireSupabaseClient();
  let query = supabase
    .from('staff_activity')
    .select(`
      id,
      activity_type,
      target_label,
      metadata,
      created_at,
      user_id,
      project_id,
      profiles:user_id ( id, full_name, email, role ),
      projects:project_id ( id, title ),
      services:service_id ( id, name ),
      products:product_id ( id, name )
    `)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (activityType && activityType !== 'all') {
    query = query.eq('activity_type', activityType);
  }
  if (userId && userId !== 'all') {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function fetchStaffRecentViews(userId, limit = 6) {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase
    .from('project_views')
    .select(`
      id,
      view_mode,
      created_at,
      projects:project_id (
        id, title, client_name, category, status, thumbnail_path, is_published
      )
    `)
    .eq('viewer_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}

export function renderCategoryChartHtml(categoryCounts) {
  const entries = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    return `<p class="text-secondary" style="font-size:0.85rem;">No project category data yet.</p>`;
  }
  const max = Math.max(...entries.map((e) => e[1]), 1);

  return `
    <div class="chart-bars">
      ${entries
        .map(([cat, count], idx) => {
          const pct = Math.round((count / max) * 100);
          return `
          <div class="chart-bar-row">
            <div class="chart-bar-label">
              <span>${escapeHtml(cat)}</span>
              <span class="font-mono" style="font-weight:600;">${count}</span>
            </div>
            <div class="chart-bar-track">
              <div class="chart-bar-fill ${idx === 0 ? 'accent' : ''}" style="width:${pct}%"></div>
            </div>
          </div>
        `;
        })
        .join('')}
    </div>
  `;
}

export function formatActivitySentence(item) {
  const staffName = item.profiles?.full_name || 'Staff Member';
  const verb = ACTIVITY_LABELS[item.activity_type] || item.activity_type;
  const target =
    item.projects?.title ||
    item.services?.name ||
    item.products?.name ||
    item.target_label ||
    'Item';
  return {
    staffName,
    verb,
    target,
    timeAgo: formatRelativeTime(item.created_at),
  };
}
