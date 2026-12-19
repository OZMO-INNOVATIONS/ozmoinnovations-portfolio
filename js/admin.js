// ==========================================================================
// OZMO INNOVATIONS — ADMIN PORTAL CONTROLLER
// ==========================================================================

import {
  ACTIVITY_LABELS,
  PROJECT_CATEGORIES,
  SERVICE_ICON_OPTIONS,
  STORAGE_BUCKET,
} from './config.js';
import { requireSupabaseClient } from './supabase-client.js';
import { requireAuth } from './permissions.js';
import { signOut, updatePassword } from './auth.js';
import {
  bindMobileSidebar,
  closeModal,
  confirmDialog,
  debounce,
  escapeHtml,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getInitials,
  openModal,
  refreshIcons,
  renderEmptyState,
  renderErrorState,
  renderSkeletonCards,
  renderStatusBadge,
  showToast,
} from './components.js';
import {
  deleteStoragePaths,
  resolveImageUrls,
  uploadStorageAsset,
  validateImageFile,
} from './storage.js';
import {
  fetchAdminDashboardData,
  fetchFullActivityLog,
  formatActivitySentence,
  renderCategoryChartHtml,
} from './analytics.js';
import {
  addProjectGalleryImages,
  createOrUpdateProject,
  deleteProject,
  duplicateProject,
  fetchProjectById,
  fetchProjects,
  removeProjectGalleryImage,
  saveProjectsOrder,
  toggleProjectBoolean,
} from './projects.js';
import { deleteService, fetchServices, saveService } from './services.js';
import {
  addProductImages,
  deleteProduct,
  fetchProductById,
  fetchProducts,
  removeProductImage,
  saveProduct,
} from './products.js';
import { bindGlobalCommandPalette } from './command-palette.js';
import { renderQuotationsView } from './quotations.js';

let currentUser = null;
let currentProfile = null;
let currentView = 'dashboard';

const projectListState = {
  page: 1,
  pageSize: 12,
  search: '',
  category: 'all',
  status: 'all',
  visibility: 'all',
  sort: 'order',
  reorderMode: false,
  items: [],
};

const viewTitles = {
  dashboard: 'Admin Overview',
  projects: 'Projects Portfolio',
  'add-project': 'Add New Project',
  services: 'Company Services',
  products: 'OZMO Products',
  quotations: 'Client Quotations',
  staff: 'Staff Management',
  analytics: 'Activity & Analytics',
  settings: 'Platform Settings',
};

function setActiveNav(view) {
  currentView = view;
  document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  const heading = document.getElementById('page-heading');
  if (heading) heading.textContent = viewTitles[view] || 'Admin Portal';
}

function getViewContainer() {
  return document.getElementById('admin-view-root');
}

export async function initAdminApp() {
  const authResult = await requireAuth({ allowedRoles: ['admin'] });
  if (!authResult) return;

  currentUser = authResult.user;
  currentProfile = authResult.profile;

  bindMobileSidebar();
  hydrateSidebarProfile();
  bindGlobalCommandPalette({ isAdmin: true });

  document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateAdminView(btn.dataset.view);
    });
  });

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Sign out',
      message: 'Are you sure you want to sign out of OZMO Innovations Admin?',
      confirmText: 'Sign out',
    });
    if (ok) await signOut();
  });

  document.getElementById('quick-add-project-btn')?.addEventListener('click', () => {
    navigateAdminView('add-project');
  });

  const urlParams = new URLSearchParams(window.location.search);
  const initialView = urlParams.get('view');
  const editProjectId = urlParams.get('editProject');
  if (editProjectId) {
    await renderProjectFormView(editProjectId);
  } else if (initialView && viewTitles[initialView]) {
    await navigateAdminView(initialView);
  } else {
    await navigateAdminView('dashboard');
  }
}

function hydrateSidebarProfile() {
  const avatarEl = document.getElementById('sidebar-user-avatar');
  const nameEl = document.getElementById('sidebar-user-name');
  const roleEl = document.getElementById('sidebar-user-role');
  if (avatarEl) avatarEl.textContent = getInitials(currentProfile.full_name);
  if (nameEl) nameEl.textContent = currentProfile.full_name;
  if (roleEl) roleEl.textContent = 'Administrator';
}

export async function navigateAdminView(view, param = null) {
  setActiveNav(view);
  switch (view) {
    case 'dashboard':
      return renderDashboardView();
    case 'projects':
      return renderProjectsView();
    case 'add-project':
      return renderProjectFormView(param);
    case 'services':
      return renderServicesView();
    case 'products':
      return renderProductsView();
    case 'quotations':
      return renderQuotationsView(getViewContainer(), { currentUser, currentProfile });
    case 'staff':
      return renderStaffView();
    case 'analytics':
      return renderAnalyticsView();
    case 'settings':
      return renderSettingsView();
    default:
      return renderDashboardView();
  }
}

/* ==========================================================================
   1. ADMIN DASHBOARD
   ========================================================================== */
async function renderDashboardView() {
  const root = getViewContainer();
  root.innerHTML = renderSkeletonCards(3);

  try {
    const data = await fetchAdminDashboardData();
    const { stats, recentAdded, recentUpdated, mostViewed, recentActivity, categoryCounts } = data;

    const allThumbs = [...recentAdded, ...recentUpdated, ...mostViewed]
      .map((p) => p.thumbnail_path)
      .filter(Boolean);
    const signedThumbs = await resolveImageUrls(allThumbs);

    const kpiCards = [
      { label: 'Total Projects', value: stats.totalProjects, icon: 'folder-kanban', accent: true, sub: 'All portfolio entries' },
      { label: 'Completed Projects', value: stats.completedProjects, icon: 'check-circle-2', sub: 'Delivered to clients' },
      { label: 'Ongoing Projects', value: stats.ongoingProjects, icon: 'clock-3', sub: 'Currently in progress' },
      { label: 'Published Projects', value: stats.publishedProjects, icon: 'eye', sub: 'Live for BDEs' },
      { label: 'Draft Projects', value: stats.draftProjects, icon: 'file-edit', sub: 'Internal staging' },
      { label: 'Total Services', value: stats.totalServices, icon: 'layers', sub: 'Company capabilities' },
      { label: 'OZMO Products', value: stats.totalProducts, icon: 'cpu', sub: 'Proprietary platforms' },
      { label: 'Staff / BDEs', value: stats.totalStaff, icon: 'users', sub: 'Sales team accounts' },
    ];

    const renderMiniProjectList = (items, dateField = 'created_at', showViews = false) => {
      if (!items.length) {
        return `<div style="padding:24px;text-align:center;color:var(--color-text-secondary);font-size:0.85rem;">No project records yet.</div>`;
      }
      return `
        <div class="list-stack">
          ${items
            .map((p) => {
              const thumb = p.thumbnail_path ? signedThumbs[p.thumbnail_path] : null;
              return `
              <div class="list-row">
                <div class="list-row-main">
                  ${
                    thumb
                      ? `<img src="${escapeHtml(thumb)}" alt="" class="list-thumb" loading="lazy">`
                      : `<div class="list-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--color-text-muted);"><i data-lucide="image" style="width:16px;height:16px;"></i></div>`
                  }
                  <div style="min-width:0;">
                    <div class="list-title truncate">${escapeHtml(p.title)}</div>
                    <div class="list-sub truncate">${escapeHtml(p.category)}${p.client_name ? ` · ${escapeHtml(p.client_name)}` : ''}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                  ${
                    showViews
                      ? `<span class="badge badge-neutral font-mono">${p.view_count || 0} views</span>`
                      : renderStatusBadge(p.status)
                  }
                  <button type="button" class="btn btn-ghost btn-icon btn-sm" data-edit-project="${p.id}" title="Edit project">
                    <i data-lucide="pencil"></i>
                  </button>
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      `;
    };

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">Executive Dashboard</h2>
          <p class="section-subtitle">Real-time overview of OZMO Innovations projects, services, products, and BDE sales activity.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="staff.html" class="btn btn-secondary"><i data-lucide="presentation"></i> Open Sales Library</a>
          <button type="button" class="btn btn-primary" id="dash-add-project"><i data-lucide="plus"></i> Add Project</button>
        </div>
      </div>

      <div class="stats-grid animate-fade-in">
        ${kpiCards
          .map(
            (kpi) => `
          <div class="stat-card">
            <div class="stat-card-top">
              <span class="stat-label">${escapeHtml(kpi.label)}</span>
              <div class="stat-icon ${kpi.accent ? 'accent' : ''}">
                <i data-lucide="${kpi.icon}" style="width:15px;height:15px;"></i>
              </div>
            </div>
            <div class="stat-value">${kpi.value}</div>
            <div class="stat-meta">${escapeHtml(kpi.sub)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Portfolio by Category</div>
              <div class="card-subtitle">Live distribution across service lines</div>
            </div>
          </div>
          <div class="card-body">
            ${renderCategoryChartHtml(categoryCounts)}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Most Viewed Projects</div>
              <div class="card-subtitle">Highest BDE & presentation engagement</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav-go="analytics">View all</button>
          </div>
          ${renderMiniProjectList(mostViewed, 'updated_at', true)}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Recently Added Projects</div>
              <div class="card-subtitle">Newest portfolio entries</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav-go="projects">Manage</button>
          </div>
          ${renderMiniProjectList(recentAdded, 'created_at')}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Recently Updated Projects</div>
              <div class="card-subtitle">Latest edits & published updates</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav-go="projects">Manage</button>
          </div>
          ${renderMiniProjectList(recentUpdated, 'updated_at')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Recent Staff Activity</div>
            <div class="card-subtitle">Live sales presentations, project views, and demo launches</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav-go="analytics">Full log</button>
        </div>
        ${
          recentActivity.length
            ? `<div class="list-stack">
                ${recentActivity
                  .map((act) => {
                    const info = formatActivitySentence(act);
                    return `
                    <div class="list-row">
                      <div class="list-row-main">
                        <div class="user-avatar" style="width:30px;height:30px;">${escapeHtml(getInitials(info.staffName))}</div>
                        <div>
                          <div class="list-title" style="font-weight:500;">
                            <strong>${escapeHtml(info.staffName)}</strong> ${escapeHtml(info.verb.toLowerCase())}
                            <span style="font-weight:600;">${escapeHtml(info.target)}</span>
                          </div>
                          <div class="list-sub">${escapeHtml(info.timeAgo)}</div>
                        </div>
                      </div>
                      <span class="badge badge-neutral">${escapeHtml(ACTIVITY_LABELS[act.activity_type] || act.activity_type)}</span>
                    </div>
                  `;
                  })
                  .join('')}
              </div>`
            : `<div style="padding:24px;text-align:center;color:var(--color-text-secondary);font-size:0.85rem;">No staff activity recorded yet.</div>`
        }
      </div>
    `;

    refreshIcons();
    root.querySelector('#dash-add-project')?.addEventListener('click', () => navigateAdminView('add-project'));
    root.querySelectorAll('[data-nav-go]').forEach((b) =>
      b.addEventListener('click', () => navigateAdminView(b.dataset.navGo))
    );
    root.querySelectorAll('[data-edit-project]').forEach((b) =>
      b.addEventListener('click', () => navigateAdminView('add-project', b.dataset.editProject))
    );
  } catch (err) {
    root.innerHTML = renderErrorState({
      title: 'Failed to load dashboard',
      message: err.message,
      retryBtnId: 'dash-retry-btn',
    });
    refreshIcons();
    document.getElementById('dash-retry-btn')?.addEventListener('click', renderDashboardView);
  }
}

/* ==========================================================================
   2. PROJECTS MANAGEMENT & DRAG-DROP REORDER
   ========================================================================== */
async function renderProjectsView() {
  const root = getViewContainer();

  root.innerHTML = `
    <div class="section-header animate-fade-in">
      <div>
        <h2 class="section-title">Project Management</h2>
        <p class="section-subtitle">Create, organize, reorder, preview, and publish client & internal projects.</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn ${projectListState.reorderMode ? 'btn-accent' : 'btn-secondary'}" id="toggle-reorder-btn">
          <i data-lucide="arrow-up-down"></i> ${projectListState.reorderMode ? 'Save Reorder' : 'Reorder Projects'}
        </button>
        <button type="button" class="btn btn-primary" id="proj-add-btn">
          <i data-lucide="plus"></i> Add New Project
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-filters">
        <div class="search-input-wrap">
          <i data-lucide="search"></i>
          <input type="search" class="form-control" id="admin-proj-search" placeholder="Search title, client, or category..." value="${escapeHtml(projectListState.search)}">
        </div>
        <select class="form-control" id="admin-proj-category" style="width:auto;min-width:170px;">
          <option value="all">All Categories</option>
          ${PROJECT_CATEGORIES.map(
            (c) => `<option value="${escapeHtml(c)}" ${projectListState.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
          ).join('')}
        </select>
        <select class="form-control" id="admin-proj-status" style="width:auto;min-width:130px;">
          <option value="all" ${projectListState.status === 'all' ? 'selected' : ''}>All Statuses</option>
          <option value="completed" ${projectListState.status === 'completed' ? 'selected' : ''}>Completed</option>
          <option value="ongoing" ${projectListState.status === 'ongoing' ? 'selected' : ''}>Ongoing</option>
        </select>
        <select class="form-control" id="admin-proj-visibility" style="width:auto;min-width:130px;">
          <option value="all" ${projectListState.visibility === 'all' ? 'selected' : ''}>All Visibility</option>
          <option value="published" ${projectListState.visibility === 'published' ? 'selected' : ''}>Published</option>
          <option value="draft" ${projectListState.visibility === 'draft' ? 'selected' : ''}>Drafts</option>
        </select>
        <select class="form-control" id="admin-proj-sort" style="width:auto;min-width:140px;">
          <option value="order" ${projectListState.sort === 'order' ? 'selected' : ''}>Display Order</option>
          <option value="newest" ${projectListState.sort === 'newest' ? 'selected' : ''}>Newest First</option>
          <option value="featured" ${projectListState.sort === 'featured' ? 'selected' : ''}>Featured First</option>
          <option value="alpha" ${projectListState.sort === 'alpha' ? 'selected' : ''}>Alphabetical</option>
          <option value="views" ${projectListState.sort === 'views' ? 'selected' : ''}>Most Viewed</option>
        </select>
      </div>
    </div>

    <div id="admin-projects-table-wrap">${renderSkeletonCards(3)}</div>
  `;

  refreshIcons();

  document.getElementById('proj-add-btn')?.addEventListener('click', () => navigateAdminView('add-project'));

  const searchInput = document.getElementById('admin-proj-search');
  searchInput?.addEventListener(
    'input',
    debounce((e) => {
      projectListState.search = e.target.value;
      projectListState.page = 1;
      loadProjectsTable();
    }, 260)
  );

  ['admin-proj-category', 'admin-proj-status', 'admin-proj-visibility', 'admin-proj-sort'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', (e) => {
      if (id === 'admin-proj-category') projectListState.category = e.target.value;
      if (id === 'admin-proj-status') projectListState.status = e.target.value;
      if (id === 'admin-proj-visibility') projectListState.visibility = e.target.value;
      if (id === 'admin-proj-sort') projectListState.sort = e.target.value;
      projectListState.page = 1;
      loadProjectsTable();
    });
  });

  document.getElementById('toggle-reorder-btn')?.addEventListener('click', async () => {
    if (projectListState.reorderMode) {
      try {
        const rows = [...document.querySelectorAll('#projects-tbody tr[data-project-id]')];
        const orderedIds = rows.map((r) => r.dataset.projectId);
        await saveProjectsOrder(orderedIds);
        projectListState.reorderMode = false;
        showToast({ title: 'Order saved', message: 'Project display order updated.', type: 'success' });
        renderProjectsView();
      } catch (err) {
        showToast({ title: 'Failed to save order', message: err.message, type: 'error' });
      }
    } else {
      projectListState.reorderMode = true;
      projectListState.sort = 'order';
      projectListState.pageSize = 100;
      renderProjectsView();
    }
  });

  await loadProjectsTable();
}

async function loadProjectsTable() {
  const wrap = document.getElementById('admin-projects-table-wrap');
  if (!wrap) return;

  try {
    const res = await fetchProjects({
      page: projectListState.page,
      pageSize: projectListState.reorderMode ? 100 : projectListState.pageSize,
      search: projectListState.search,
      category: projectListState.category,
      status: projectListState.status,
      visibility: projectListState.visibility,
      sort: projectListState.sort,
    });

    projectListState.items = res.projects;

    if (!res.projects.length) {
      wrap.innerHTML = renderEmptyState({
        icon: 'folder-plus',
        title: 'No matching projects',
        description: 'Adjust your filters or add a new OZMO project record.',
        actionHtml: `<button type="button" class="btn btn-primary btn-sm" id="empty-add-proj"><i data-lucide="plus"></i> Add Project</button>`,
      });
      refreshIcons();
      document.getElementById('empty-add-proj')?.addEventListener('click', () => navigateAdminView('add-project'));
      return;
    }

    wrap.innerHTML = `
      ${
        projectListState.reorderMode
          ? `<div class="config-banner" style="margin-bottom:14px;background:var(--color-accent-soft);border-color:rgba(43,238,52,0.4);color:var(--color-text);">
               <i data-lucide="grip-vertical" style="width:18px;height:18px;flex-shrink:0;"></i>
               <span>Drag rows to change project presentation order, then click <strong>Save Reorder</strong> above.</span>
             </div>`
          : ''
      }
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                ${projectListState.reorderMode ? '<th style="width:42px;">Order</th>' : ''}
                <th>Project</th>
                <th>Category</th>
                <th>Status</th>
                <th>Visibility</th>
                <th>Featured</th>
                <th>Demo</th>
                <th>Views</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="projects-tbody">
              ${res.projects
                .map(
                  (p) => `
                <tr data-project-id="${p.id}" class="${projectListState.reorderMode ? 'reorder-row' : ''}" ${projectListState.reorderMode ? 'draggable="true"' : ''}>
                  ${
                    projectListState.reorderMode
                      ? `<td><span class="drag-handle" title="Drag to reorder"><i data-lucide="grip-vertical" style="width:16px;height:16px;"></i></span></td>`
                      : ''
                  }
                  <td>
                    <div class="list-row-main">
                      ${
                        p.thumbnail_url
                          ? `<img src="${escapeHtml(p.thumbnail_url)}" alt="" class="list-thumb" loading="lazy">`
                          : `<div class="list-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--color-text-muted);"><i data-lucide="image" style="width:16px;height:16px;"></i></div>`
                      }
                      <div style="min-width:0;">
                        <div class="list-title">${escapeHtml(p.title)}</div>
                        <div class="list-sub">${escapeHtml(p.client_name || 'Internal / Unspecified client')}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="badge badge-neutral">${escapeHtml(p.category)}</span></td>
                  <td>${renderStatusBadge(p.status)}</td>
                  <td>
                    <button type="button" class="badge ${p.is_published ? 'badge-published' : 'badge-draft'}" data-toggle-publish="${p.id}" data-val="${!p.is_published}" title="Click to toggle visibility" style="cursor:pointer;">
                      <span class="badge-dot"></span>${p.is_published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td>
                    <button type="button" class="btn btn-ghost btn-icon btn-sm" data-toggle-featured="${p.id}" data-val="${!p.is_featured}" title="Toggle featured">
                      <i data-lucide="star" style="width:15px;height:15px;${p.is_featured ? 'fill:#2BEE34;color:#141414;' : 'color:var(--color-text-muted);'}"></i>
                    </button>
                  </td>
                  <td>
                    ${
                      p.website_demo_url
                        ? `<a href="${escapeHtml(p.website_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><i data-lucide="external-link"></i> Demo</a>`
                        : `<span class="text-muted" style="font-size:0.75rem;">None</span>`
                    }
                  </td>
                  <td class="font-mono" style="font-size:0.8rem;">${p.view_count || 0}</td>
                  <td style="text-align:right;">
                    <div style="display:inline-flex;align-items:center;gap:4px;">
                      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-preview-proj="${p.id}" title="Preview before publishing">
                        <i data-lucide="eye"></i>
                      </button>
                      <a href="presentation.html?id=${p.id}" class="btn btn-ghost btn-icon btn-sm" title="Presentation Mode">
                        <i data-lucide="presentation"></i>
                      </a>
                      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-edit-proj="${p.id}" title="Edit project">
                        <i data-lucide="pencil"></i>
                      </button>
                      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-dup-proj="${p.id}" title="Duplicate project">
                        <i data-lucide="copy"></i>
                      </button>
                      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-del-proj="${p.id}" data-title="${escapeHtml(p.title)}" title="Delete project" style="color:var(--color-danger);">
                        <i data-lucide="trash-2"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${
        !projectListState.reorderMode
          ? `<div class="pagination-bar">
              <span>Showing ${res.projects.length} of ${res.total} projects (Page ${res.page} of ${res.totalPages})</span>
              <div class="pagination-controls">
                <button type="button" class="btn btn-secondary btn-sm" id="proj-prev-page" ${res.page <= 1 ? 'disabled' : ''}>Previous</button>
                <button type="button" class="btn btn-secondary btn-sm" id="proj-next-page" ${res.page >= res.totalPages ? 'disabled' : ''}>Next</button>
              </div>
            </div>`
          : ''
      }
    `;

    refreshIcons();
    bindProjectTableEvents();
    if (projectListState.reorderMode) bindDragDropReorder();
  } catch (err) {
    wrap.innerHTML = renderErrorState({ title: 'Could not load projects', message: err.message });
    refreshIcons();
  }
}

function bindProjectTableEvents() {
  document.getElementById('proj-prev-page')?.addEventListener('click', () => {
    if (projectListState.page > 1) {
      projectListState.page -= 1;
      loadProjectsTable();
    }
  });
  document.getElementById('proj-next-page')?.addEventListener('click', () => {
    projectListState.page += 1;
    loadProjectsTable();
  });

  document.querySelectorAll('[data-toggle-publish]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const nextVal = btn.dataset.val === 'true';
        await toggleProjectBoolean(btn.dataset.togglePublish, 'is_published', nextVal);
        showToast({
          title: nextVal ? 'Project published' : 'Moved to drafts',
          message: nextVal ? 'Now visible in the Staff Project Library.' : 'Hidden from Staff.',
          type: 'success',
        });
        loadProjectsTable();
      } catch (err) {
        showToast({ title: 'Update failed', message: err.message, type: 'error' });
      }
    });
  });

  document.querySelectorAll('[data-toggle-featured]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const nextVal = btn.dataset.val === 'true';
        await toggleProjectBoolean(btn.dataset.toggleFeatured, 'is_featured', nextVal);
        showToast({ title: nextVal ? 'Marked as featured' : 'Removed featured badge', type: 'success' });
        loadProjectsTable();
      } catch (err) {
        showToast({ title: 'Update failed', message: err.message, type: 'error' });
      }
    });
  });

  document.querySelectorAll('[data-edit-proj]').forEach((btn) => {
    btn.addEventListener('click', () => navigateAdminView('add-project', btn.dataset.editProj));
  });

  document.querySelectorAll('[data-preview-proj]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectPreviewModal(btn.dataset.previewProj));
  });

  document.querySelectorAll('[data-dup-proj]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await duplicateProject(btn.dataset.dupProj, currentUser.id);
        showToast({ title: 'Project duplicated', message: 'Saved as a Draft copy.', type: 'success' });
        loadProjectsTable();
      } catch (err) {
        showToast({ title: 'Duplicate failed', message: err.message, type: 'error' });
      }
    });
  });

  document.querySelectorAll('[data-del-proj]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const confirmed = await confirmDialog({
        title: 'Delete project',
        message: `Delete "${btn.dataset.title}"? This removes the project, its links, and uploaded images permanently.`,
        confirmText: 'Delete permanently',
        danger: true,
      });
      if (!confirmed) return;
      try {
        await deleteProject(btn.dataset.delProj);
        showToast({ title: 'Project deleted', type: 'success' });
        loadProjectsTable();
      } catch (err) {
        showToast({ title: 'Delete failed', message: err.message, type: 'error' });
      }
    });
  });
}

function bindDragDropReorder() {
  const tbody = document.getElementById('projects-tbody');
  if (!tbody) return;
  let draggedRow = null;

  tbody.querySelectorAll('tr.reorder-row').forEach((row) => {
    row.addEventListener('dragstart', () => {
      draggedRow = row;
      row.classList.add('dragging');
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      tbody.querySelectorAll('tr').forEach((r) => r.classList.remove('drag-over'));
      draggedRow = null;
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (row !== draggedRow) row.classList.add('drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('drag-over');
      if (!draggedRow || draggedRow === row) return;
      const allRows = [...tbody.children];
      const dragIdx = allRows.indexOf(draggedRow);
      const dropIdx = allRows.indexOf(row);
      if (dragIdx < dropIdx) {
        row.after(draggedRow);
      } else {
        row.before(draggedRow);
      }
    });
  });
}

async function openProjectPreviewModal(projectId) {
  try {
    const project = await fetchProjectById(projectId);
    openModal({
      title: `Preview: ${project.title}`,
      size: 'lg',
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${
            project.thumbnail_url
              ? `<img src="${escapeHtml(project.thumbnail_url)}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;border:1px solid var(--color-border);">`
              : ''
          }
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="badge badge-neutral">${escapeHtml(project.category)}</span>
            ${renderStatusBadge(project.status)}
            <span class="badge ${project.is_published ? 'badge-published' : 'badge-draft'}">${project.is_published ? 'Published' : 'Draft'}</span>
            ${project.is_featured ? '<span class="badge badge-featured">Featured</span>' : ''}
          </div>
          <div>
            <h4 style="font-size:1.25rem;font-weight:700;">${escapeHtml(project.title)}</h4>
            ${project.client_name ? `<p class="text-secondary" style="font-size:0.875rem;">Client: ${escapeHtml(project.client_name)}</p>` : ''}
          </div>
          <p style="font-size:0.9rem;line-height:1.6;color:#333;">${escapeHtml(project.full_description || project.short_description || 'No description added yet.')}</p>
          ${
            project.technologies?.length
              ? `<div class="chip-list">${project.technologies.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</div>`
              : ''
          }
        </div>
      `,
      footerHtml: `
        <a href="project-details.html?id=${project.id}" class="btn btn-secondary">Open Details Page</a>
        <a href="presentation.html?id=${project.id}" class="btn btn-accent">Launch Presentation Mode</a>
      `,
    });
  } catch (err) {
    showToast({ title: 'Preview failed', message: err.message, type: 'error' });
  }
}

/* ==========================================================================
   3. ADD / EDIT PROJECT FORM
   ========================================================================== */
async function renderProjectFormView(projectId = null) {
  setActiveNav(projectId ? 'projects' : 'add-project');
  const heading = document.getElementById('page-heading');
  if (heading) heading.textContent = projectId ? 'Edit Project' : 'Add New Project';

  const root = getViewContainer();
  root.innerHTML = renderSkeletonCards(2);

  try {
    const [services, existing] = await Promise.all([
      fetchServices(),
      projectId ? fetchProjectById(projectId) : Promise.resolve(null),
    ]);

    const formState = {
      thumbnailFile: null,
      thumbnailPath: existing?.thumbnail_path || null,
      thumbnailPreviewUrl: existing?.thumbnail_url || null,
      logoFile: null,
      logoPath: existing?.logo_path || null,
      logoPreviewUrl: existing?.logo_url || null,
      existingGallery: existing?.images ? [...existing.images] : [],
      removedGallery: [],
      queuedGalleryFiles: [], // { file, previewUrl }
      extraLinks: existing?.links?.length ? existing.links.map((l) => ({ ...l })) : [],
      selectedServiceIds: new Set((existing?.services || []).map((s) => s.id)),
    };

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">${existing ? `Edit: ${escapeHtml(existing.title)}` : 'Add New Project'}</h2>
          <p class="section-subtitle">Manage project narrative, media assets in ozmo-projects storage, demo URLs, and visibility.</p>
        </div>
        <div style="display:flex;gap:10px;">
          <button type="button" class="btn btn-secondary" id="pf-cancel-btn"><i data-lucide="arrow-left"></i> Back to Projects</button>
        </div>
      </div>

      <form id="project-editor-form" style="display:flex;flex-direction:column;gap:22px;">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Core Information</div>
              <div class="card-subtitle">Essential details presented to BDEs and customers</div>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="pf-title">Project Title <span class="required">*</span></label>
                <input type="text" id="pf-title" class="form-control" required value="${escapeHtml(existing?.title || '')}" placeholder="e.g., AMA Garage">
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-client">Client / Company Name</label>
                <input type="text" id="pf-client" class="form-control" value="${escapeHtml(existing?.client_name || '')}" placeholder="Client organization">
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-category">Category <span class="required">*</span></label>
                <select id="pf-category" class="form-control" required>
                  ${PROJECT_CATEGORIES.map(
                    (c) => `<option value="${escapeHtml(c)}" ${existing?.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-status">Project Status</label>
                <select id="pf-status" class="form-control">
                  <option value="completed" ${existing?.status === 'completed' || !existing ? 'selected' : ''}>Completed</option>
                  <option value="ongoing" ${existing?.status === 'ongoing' ? 'selected' : ''}>Ongoing</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-completion-date">Completion Date</label>
                <input type="date" id="pf-completion-date" class="form-control" value="${escapeHtml(existing?.completion_date || '')}">
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-display-order">Display Order</label>
                <input type="number" id="pf-display-order" class="form-control" value="${existing?.display_order ?? 0}" min="0">
              </div>
              <div class="form-group full-width">
                <label class="form-label" for="pf-tech">Technologies Used</label>
                <input type="text" id="pf-tech" class="form-control" value="${escapeHtml((existing?.technologies || []).join(', '))}" placeholder="Comma-separated (e.g., React, Flutter, Supabase, Shopify)">
              </div>
              <div class="form-group full-width">
                <label class="form-label" for="pf-short-desc">Short Description</label>
                <textarea id="pf-short-desc" class="form-control" rows="2" placeholder="Concise summary displayed on project cards...">${escapeHtml(existing?.short_description || '')}</textarea>
              </div>
              <div class="form-group full-width">
                <label class="form-label" for="pf-full-desc">Full Project Description</label>
                <textarea id="pf-full-desc" class="form-control" rows="5" placeholder="Detailed project scope, solution architecture, and deliverables for customer presentation...">${escapeHtml(existing?.full_description || '')}</textarea>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Media & Gallery Assets</div>
              <div class="card-subtitle">Optimized automatically to WebP and stored securely in Supabase Storage (ozmo-projects)</div>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Project Thumbnail</label>
                <input type="file" id="pf-thumb-input" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden">
                <div class="upload-dropzone" id="pf-thumb-zone">
                  <i data-lucide="image-plus" style="width:22px;height:22px;margin:0 auto 6px;color:var(--color-text-secondary);"></i>
                  <div style="font-size:0.8125rem;font-weight:500;">Click to upload or replace thumbnail</div>
                  <div class="form-hint">PNG, JPG, WebP up to 10 MB</div>
                </div>
                <div id="pf-thumb-preview" class="upload-preview-grid"></div>
              </div>

              <div class="form-group">
                <label class="form-label">Project Logo</label>
                <input type="file" id="pf-logo-input" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden">
                <div class="upload-dropzone" id="pf-logo-zone">
                  <i data-lucide="badge-plus" style="width:22px;height:22px;margin:0 auto 6px;color:var(--color-text-secondary);"></i>
                  <div style="font-size:0.8125rem;font-weight:500;">Click to upload or replace logo</div>
                  <div class="form-hint">PNG, SVG, WebP up to 10 MB</div>
                </div>
                <div id="pf-logo-preview" class="upload-preview-grid"></div>
              </div>

              <div class="form-group full-width">
                <label class="form-label">Project Screenshots Gallery (Multiple)</label>
                <input type="file" id="pf-gallery-input" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple class="hidden">
                <div class="upload-dropzone" id="pf-gallery-zone">
                  <i data-lucide="images" style="width:24px;height:24px;margin:0 auto 8px;color:var(--color-text-secondary);"></i>
                  <div style="font-size:0.85rem;font-weight:600;">Drop multiple screenshots here or click to browse</div>
                  <div class="form-hint">Saved to ozmo-projects/&lt;project-id&gt;/gallery-*.webp</div>
                </div>
                <div id="pf-gallery-preview" class="upload-preview-grid"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Demo Links & External URLs</div>
              <div class="card-subtitle">All URLs are validated before saving and launch in a new tab during customer demos</div>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label" for="pf-website-url">Website / Live Demo URL</label>
                <input type="url" id="pf-website-url" class="form-control" value="${escapeHtml(existing?.website_demo_url || '')}" placeholder="https://...">
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-video-url">Video Demo URL</label>
                <input type="url" id="pf-video-url" class="form-control" value="${escapeHtml(existing?.video_demo_url || '')}" placeholder="https://...">
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-appstore-url">App Store URL (iOS)</label>
                <input type="url" id="pf-appstore-url" class="form-control" value="${escapeHtml(existing?.app_store_url || '')}" placeholder="https://apps.apple.com/...">
              </div>
              <div class="form-group">
                <label class="form-label" for="pf-playstore-url">Play Store URL (Android)</label>
                <input type="url" id="pf-playstore-url" class="form-control" value="${escapeHtml(existing?.play_store_url || '')}" placeholder="https://play.google.com/...">
              </div>

              <div class="form-group full-width">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
                  <label class="form-label" style="margin:0;">Additional External Links</label>
                  <button type="button" class="btn btn-secondary btn-sm" id="pf-add-link-btn"><i data-lucide="plus"></i> Add Link</button>
                </div>
                <div id="pf-extra-links-list" style="display:flex;flex-direction:column;gap:8px;"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Services & Visibility</div>
              <div class="card-subtitle">Link company services delivered and control publication status</div>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:18px;">
            <div>
              <label class="form-label" style="margin-bottom:8px;">Services Delivered</label>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;">
                ${services
                  .map(
                    (s) => `
                  <label class="checkbox-label" style="padding:8px 10px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-bg);">
                    <input type="checkbox" name="pf-services" value="${s.id}" ${formState.selectedServiceIds.has(s.id) ? 'checked' : ''}>
                    <span style="color:var(--color-text);font-size:0.8125rem;font-weight:500;">${escapeHtml(s.name)}</span>
                  </label>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="form-grid">
              <div class="toggle-row">
                <div>
                  <div style="font-size:0.85rem;font-weight:600;">Featured Project</div>
                  <div class="form-hint">Highlight in Staff Dashboard & top showcase</div>
                </div>
                <label class="toggle-switch">
                  <input type="checkbox" id="pf-featured" ${existing?.is_featured ? 'checked' : ''}>
                  <span class="toggle-slider"></span>
                </label>
              </div>
              <div class="toggle-row">
                <div>
                  <div style="font-size:0.85rem;font-weight:600;">Publish to Staff Library</div>
                  <div class="form-hint">Visible to all active BDE & Sales accounts</div>
                </div>
                <label class="toggle-switch">
                  <input type="checkbox" id="pf-published" ${existing?.is_published ? 'checked' : ''}>
                  <span class="toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:flex-end;gap:10px;padding-bottom:24px;">
          <button type="button" class="btn btn-secondary" id="pf-cancel-bottom">Cancel</button>
          <button type="submit" class="btn btn-primary btn-lg" id="pf-save-btn">
            <i data-lucide="save"></i> ${existing ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    `;

    refreshIcons();

    const renderSingleImagePreview = (containerId, previewUrl, onRemove) => {
      const container = document.getElementById(containerId);
      if (!previewUrl) {
        container.innerHTML = '';
        return;
      }
      container.innerHTML = `
        <div class="upload-preview-item">
          <img src="${escapeHtml(previewUrl)}" alt="Preview">
          <div class="upload-preview-actions">
            <button type="button" class="upload-remove-btn" title="Remove image"><i data-lucide="x" style="width:13px;height:13px;"></i></button>
          </div>
        </div>
      `;
      refreshIcons();
      container.querySelector('.upload-remove-btn')?.addEventListener('click', onRemove);
    };

    const renderGalleryPreviews = () => {
      const container = document.getElementById('pf-gallery-preview');
      const existingHtml = formState.existingGallery.map(
        (img, idx) => `
        <div class="upload-preview-item">
          <img src="${escapeHtml(img.url || '')}" alt="Screenshot">
          <div class="upload-preview-actions">
            <button type="button" class="upload-remove-btn" data-remove-existing-img="${idx}" title="Remove">
              <i data-lucide="x" style="width:13px;height:13px;"></i>
            </button>
          </div>
        </div>
      `
      );
      const queuedHtml = formState.queuedGalleryFiles.map(
        (q, idx) => `
        <div class="upload-preview-item" style="border-color:var(--color-accent);">
          <img src="${escapeHtml(q.previewUrl)}" alt="Queued upload">
          <div class="upload-preview-actions">
            <button type="button" class="upload-remove-btn" data-remove-queued-img="${idx}" title="Remove">
              <i data-lucide="x" style="width:13px;height:13px;"></i>
            </button>
          </div>
        </div>
      `
      );
      container.innerHTML = [...existingHtml, ...queuedHtml].join('');
      refreshIcons();

      container.querySelectorAll('[data-remove-existing-img]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.removeExistingImg);
          const [removed] = formState.existingGallery.splice(idx, 1);
          if (removed) formState.removedGallery.push(removed);
          renderGalleryPreviews();
        });
      });

      container.querySelectorAll('[data-remove-queued-img]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.removeQueuedImg);
          const [removed] = formState.queuedGalleryFiles.splice(idx, 1);
          if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
          renderGalleryPreviews();
        });
      });
    };

    const renderExtraLinks = () => {
      const list = document.getElementById('pf-extra-links-list');
      if (!formState.extraLinks.length) {
        list.innerHTML = `<p class="form-hint">No additional external links added.</p>`;
        return;
      }
      list.innerHTML = formState.extraLinks
        .map(
          (lnk, idx) => `
        <div class="link-builder-row">
          <input type="text" class="form-control" data-link-label="${idx}" placeholder="Label (e.g., Case Study)" value="${escapeHtml(lnk.label || '')}">
          <input type="url" class="form-control" data-link-url="${idx}" placeholder="https://..." value="${escapeHtml(lnk.url || '')}">
          <select class="form-control" data-link-type="${idx}">
            ${['external', 'website', 'figma', 'docs', 'video']
              .map((t) => `<option value="${t}" ${lnk.link_type === t ? 'selected' : ''}>${t}</option>`)
              .join('')}
          </select>
          <button type="button" class="btn btn-ghost btn-icon" data-remove-link="${idx}" style="color:var(--color-danger);">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      `
        )
        .join('');
      refreshIcons();

      list.querySelectorAll('[data-link-label]').forEach((inp) =>
        inp.addEventListener('input', (e) => (formState.extraLinks[Number(inp.dataset.linkLabel)].label = e.target.value))
      );
      list.querySelectorAll('[data-link-url]').forEach((inp) =>
        inp.addEventListener('input', (e) => (formState.extraLinks[Number(inp.dataset.linkUrl)].url = e.target.value))
      );
      list.querySelectorAll('[data-link-type]').forEach((sel) =>
        sel.addEventListener('change', (e) => (formState.extraLinks[Number(sel.dataset.linkType)].link_type = e.target.value))
      );
      list.querySelectorAll('[data-remove-link]').forEach((btn) =>
        btn.addEventListener('click', () => {
          formState.extraLinks.splice(Number(btn.dataset.removeLink), 1);
          renderExtraLinks();
        })
      );
    };

    renderSingleImagePreview('pf-thumb-preview', formState.thumbnailPreviewUrl, () => {
      formState.thumbnailFile = null;
      formState.thumbnailPath = null;
      formState.thumbnailPreviewUrl = null;
      renderSingleImagePreview('pf-thumb-preview', null, () => {});
    });
    renderSingleImagePreview('pf-logo-preview', formState.logoPreviewUrl, () => {
      formState.logoFile = null;
      formState.logoPath = null;
      formState.logoPreviewUrl = null;
      renderSingleImagePreview('pf-logo-preview', null, () => {});
    });
    renderGalleryPreviews();
    renderExtraLinks();

    // Thumbnail picker
    const thumbInput = document.getElementById('pf-thumb-input');
    document.getElementById('pf-thumb-zone')?.addEventListener('click', () => thumbInput.click());
    thumbInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        validateImageFile(file);
        formState.thumbnailFile = file;
        formState.thumbnailPreviewUrl = URL.createObjectURL(file);
        renderSingleImagePreview('pf-thumb-preview', formState.thumbnailPreviewUrl, () => {
          formState.thumbnailFile = null;
          formState.thumbnailPath = existing?.thumbnail_path || null;
          formState.thumbnailPreviewUrl = existing?.thumbnail_url || null;
          renderSingleImagePreview('pf-thumb-preview', formState.thumbnailPreviewUrl, () => {});
        });
      } catch (err) {
        showToast({ title: 'Invalid image', message: err.message, type: 'error' });
      }
    });

    // Logo picker
    const logoInput = document.getElementById('pf-logo-input');
    document.getElementById('pf-logo-zone')?.addEventListener('click', () => logoInput.click());
    logoInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        validateImageFile(file);
        formState.logoFile = file;
        formState.logoPreviewUrl = URL.createObjectURL(file);
        renderSingleImagePreview('pf-logo-preview', formState.logoPreviewUrl, () => {
          formState.logoFile = null;
          formState.logoPath = existing?.logo_path || null;
          formState.logoPreviewUrl = existing?.logo_url || null;
          renderSingleImagePreview('pf-logo-preview', formState.logoPreviewUrl, () => {});
        });
      } catch (err) {
        showToast({ title: 'Invalid logo', message: err.message, type: 'error' });
      }
    });

    // Gallery picker & drag-drop
    const galleryInput = document.getElementById('pf-gallery-input');
    const galleryZone = document.getElementById('pf-gallery-zone');
    const queueGalleryFiles = (fileList) => {
      [...fileList].forEach((file) => {
        try {
          validateImageFile(file);
          formState.queuedGalleryFiles.push({ file, previewUrl: URL.createObjectURL(file) });
        } catch (err) {
          showToast({ title: 'Skipped file', message: err.message, type: 'warning' });
        }
      });
      renderGalleryPreviews();
    };
    galleryZone?.addEventListener('click', () => galleryInput.click());
    galleryZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      galleryZone.classList.add('drag-active');
    });
    galleryZone?.addEventListener('dragleave', () => galleryZone.classList.remove('drag-active'));
    galleryZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      galleryZone.classList.remove('drag-active');
      if (e.dataTransfer?.files?.length) queueGalleryFiles(e.dataTransfer.files);
    });
    galleryInput?.addEventListener('change', (e) => {
      if (e.target.files?.length) queueGalleryFiles(e.target.files);
      galleryInput.value = '';
    });

    document.getElementById('pf-add-link-btn')?.addEventListener('click', () => {
      formState.extraLinks.push({ label: '', url: '', link_type: 'external' });
      renderExtraLinks();
    });

    document.getElementById('pf-cancel-btn')?.addEventListener('click', () => navigateAdminView('projects'));
    document.getElementById('pf-cancel-bottom')?.addEventListener('click', () => navigateAdminView('projects'));

    document.getElementById('project-editor-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('pf-save-btn');
      saveBtn.disabled = true;
      const origHtml = saveBtn.innerHTML;
      saveBtn.innerHTML = `<i data-lucide="loader-2" class="spin"></i> Saving...`;
      refreshIcons();

      try {
        const techList = document
          .getElementById('pf-tech')
          .value.split(',')
          .map((t) => t.trim())
          .filter(Boolean);

        const selectedServices = [...document.querySelectorAll('input[name="pf-services"]:checked')].map((cb) => cb.value);

        const basePayload = {
          title: document.getElementById('pf-title').value,
          client_name: document.getElementById('pf-client').value,
          category: document.getElementById('pf-category').value,
          status: document.getElementById('pf-status').value,
          completion_date: document.getElementById('pf-completion-date').value || null,
          display_order: document.getElementById('pf-display-order').value,
          technologies: techList,
          short_description: document.getElementById('pf-short-desc').value,
          full_description: document.getElementById('pf-full-desc').value,
          website_demo_url: document.getElementById('pf-website-url').value,
          video_demo_url: document.getElementById('pf-video-url').value,
          app_store_url: document.getElementById('pf-appstore-url').value,
          play_store_url: document.getElementById('pf-playstore-url').value,
          thumbnail_path: formState.thumbnailPath,
          logo_path: formState.logoPath,
          is_featured: document.getElementById('pf-featured').checked,
          is_published: document.getElementById('pf-published').checked,
        };

        const saved = await createOrUpdateProject({
          projectId: existing?.id || null,
          payload: basePayload,
          extraLinks: formState.extraLinks,
          serviceIds: selectedServices,
          userId: currentUser.id,
        });

        // Upload thumbnail & logo into ozmo-projects/<project-id>/...
        const mediaUpdates = {};
        if (formState.thumbnailFile) {
          const uploaded = await uploadStorageAsset({
            folder: saved.id,
            file: formState.thumbnailFile,
            baseName: 'thumbnail',
            maxWidth: 1600,
          });
          mediaUpdates.thumbnail_path = uploaded.path;
        }
        if (formState.logoFile) {
          const uploaded = await uploadStorageAsset({
            folder: saved.id,
            file: formState.logoFile,
            baseName: 'logo',
            maxWidth: 512,
          });
          mediaUpdates.logo_path = uploaded.path;
        }
        if (Object.keys(mediaUpdates).length > 0) {
          const supabase = requireSupabaseClient();
          await supabase.from('projects').update(mediaUpdates).eq('id', saved.id);
        }

        // Delete removed gallery screenshots
        for (const rem of formState.removedGallery) {
          await removeProjectGalleryImage(rem);
        }

        // Upload new gallery screenshots
        if (formState.queuedGalleryFiles.length > 0) {
          const baseOrder = formState.existingGallery.length;
          const uploadedGallery = [];
          for (let i = 0; i < formState.queuedGalleryFiles.length; i++) {
            const q = formState.queuedGalleryFiles[i];
            const res = await uploadStorageAsset({
              folder: saved.id,
              file: q.file,
              baseName: `gallery-${String(baseOrder + i + 1).padStart(2, '0')}-${Date.now()}`,
              maxWidth: 1800,
            });
            uploadedGallery.push({ path: res.path, display_order: baseOrder + i });
          }
          await addProjectGalleryImages(saved.id, uploadedGallery);
        }

        showToast({
          title: existing ? 'Project updated' : 'Project created',
          message: `"${saved.title}" saved to Supabase.`,
          type: 'success',
        });
        navigateAdminView('projects');
      } catch (err) {
        showToast({ title: 'Save failed', message: err.message, type: 'error' });
        saveBtn.disabled = false;
        saveBtn.innerHTML = origHtml;
        refreshIcons();
      }
    });
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Unable to open project editor', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   4. SERVICES MANAGEMENT
   ========================================================================== */
async function renderServicesView() {
  const root = getViewContainer();
  root.innerHTML = renderSkeletonCards(3);

  try {
    const [services, projectsRes] = await Promise.all([
      fetchServices(),
      fetchProjects({ page: 1, pageSize: 200, sort: 'alpha' }),
    ]);

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">Company Services</h2>
          <p class="section-subtitle">Manage OZMO Innovations service offerings and link relevant case study projects.</p>
        </div>
        <button type="button" class="btn btn-primary" id="srv-add-btn"><i data-lucide="plus"></i> Add Service</button>
      </div>

      ${
        services.length
          ? `<div class="services-grid">
              ${services
                .map(
                  (s) => `
                <div class="service-card">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                    <div class="service-icon-box"><i data-lucide="${escapeHtml(s.icon || 'layers')}" style="width:20px;height:20px;"></i></div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${s.is_featured ? '<span class="badge badge-featured">Featured</span>' : ''}
                      <span class="badge ${s.is_published ? 'badge-published' : 'badge-draft'}">${s.is_published ? 'Published' : 'Draft'}</span>
                    </div>
                  </div>
                  <div>
                    <h3 style="font-family:var(--font-display);font-size:1.0625rem;font-weight:600;">${escapeHtml(s.name)}</h3>
                    <p class="text-secondary" style="font-size:0.8125rem;margin-top:6px;">${escapeHtml(s.short_description || 'No summary provided.')}</p>
                  </div>
                  <div class="chip-list">
                    <span class="chip">${s.related_projects?.length || 0} linked projects</span>
                    ${(s.technologies || []).slice(0, 3).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}
                  </div>
                  <div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--color-border);display:flex;justify-content:flex-end;gap:8px;">
                    <button type="button" class="btn btn-secondary btn-sm" data-edit-srv="${s.id}"><i data-lucide="pencil"></i> Edit</button>
                    <button type="button" class="btn btn-danger-outline btn-sm" data-del-srv="${s.id}" data-name="${escapeHtml(s.name)}"><i data-lucide="trash-2"></i></button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
          : renderEmptyState({ icon: 'layers', title: 'No services configured', description: 'Add your first OZMO service capability.' })
      }
    `;

    refreshIcons();

    const openServiceModal = (service = null) => {
      const linkedSet = new Set((service?.related_projects || []).map((p) => p.id));
      openModal({
        title: service ? `Edit Service: ${service.name}` : 'Add Company Service',
        size: 'lg',
        bodyHtml: `
          <form id="srv-modal-form" class="form-grid">
            <div class="form-group">
              <label class="form-label">Service Name <span class="required">*</span></label>
              <input type="text" id="srv-name" class="form-control" required value="${escapeHtml(service?.name || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Icon</label>
              <select id="srv-icon" class="form-control">
                ${SERVICE_ICON_OPTIONS.map(
                  (ic) => `<option value="${ic}" ${service?.icon === ic ? 'selected' : ''}>${ic}</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group full-width">
              <label class="form-label">Short Description</label>
              <input type="text" id="srv-short" class="form-control" value="${escapeHtml(service?.short_description || '')}">
            </div>
            <div class="form-group full-width">
              <label class="form-label">Detailed Description</label>
              <textarea id="srv-detail" class="form-control" rows="3">${escapeHtml(service?.detailed_description || '')}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Key Benefits (comma-separated)</label>
              <input type="text" id="srv-benefits" class="form-control" value="${escapeHtml((service?.benefits || []).join(', '))}">
            </div>
            <div class="form-group">
              <label class="form-label">Technologies / Tools (comma-separated)</label>
              <input type="text" id="srv-tech" class="form-control" value="${escapeHtml((service?.technologies || []).join(', '))}">
            </div>
            <div class="form-group full-width">
              <label class="form-label">Related Projects</label>
              <div style="max-height:140px;overflow-y:auto;border:1px solid var(--color-border);border-radius:var(--radius-sm);padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;">
                ${projectsRes.projects
                  .map(
                    (p) => `
                  <label class="checkbox-label">
                    <input type="checkbox" name="srv-proj" value="${p.id}" ${linkedSet.has(p.id) ? 'checked' : ''}>
                    <span class="truncate" style="font-size:0.8rem;color:var(--color-text);">${escapeHtml(p.title)}</span>
                  </label>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="form-group">
              <label class="checkbox-label"><input type="checkbox" id="srv-featured" ${service?.is_featured ? 'checked' : ''}> Featured Service</label>
            </div>
            <div class="form-group">
              <label class="checkbox-label"><input type="checkbox" id="srv-published" ${service ? (service.is_published ? 'checked' : '') : 'checked'}> Published to Staff</label>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
          <button type="button" class="btn btn-primary" id="srv-save-modal-btn">Save Service</button>
        `,
        onMount() {
          document.getElementById('srv-save-modal-btn')?.addEventListener('click', async () => {
            const btn = document.getElementById('srv-save-modal-btn');
            btn.disabled = true;
            try {
              const linkedIds = [...document.querySelectorAll('input[name="srv-proj"]:checked')].map((c) => c.value);
              await saveService({
                serviceId: service?.id || null,
                payload: {
                  name: document.getElementById('srv-name').value,
                  icon: document.getElementById('srv-icon').value,
                  short_description: document.getElementById('srv-short').value,
                  detailed_description: document.getElementById('srv-detail').value,
                  benefits: document.getElementById('srv-benefits').value.split(',').map((s) => s.trim()).filter(Boolean),
                  technologies: document.getElementById('srv-tech').value.split(',').map((s) => s.trim()).filter(Boolean),
                  is_featured: document.getElementById('srv-featured').checked,
                  is_published: document.getElementById('srv-published').checked,
                },
                linkedProjectIds: linkedIds,
              });
              closeModal();
              showToast({ title: 'Service saved', type: 'success' });
              renderServicesView();
            } catch (err) {
              showToast({ title: 'Save failed', message: err.message, type: 'error' });
              btn.disabled = false;
            }
          });
        },
      });
    };

    document.getElementById('srv-add-btn')?.addEventListener('click', () => openServiceModal(null));
    document.querySelectorAll('[data-edit-srv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = services.find((s) => s.id === btn.dataset.editSrv);
        if (found) openServiceModal(found);
      });
    });
    document.querySelectorAll('[data-del-srv]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Delete service',
          message: `Remove "${btn.dataset.name}" from OZMO services?`,
          confirmText: 'Delete',
          danger: true,
        });
        if (!ok) return;
        try {
          await deleteService(btn.dataset.delSrv);
          showToast({ title: 'Service deleted', type: 'success' });
          renderServicesView();
        } catch (err) {
          showToast({ title: 'Delete failed', message: err.message, type: 'error' });
        }
      });
    });
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Failed to load services', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   5. OZMO PRODUCTS MANAGEMENT
   ========================================================================== */
async function renderProductsView() {
  const root = getViewContainer();
  root.innerHTML = renderSkeletonCards(3);

  try {
    const products = await fetchProducts();

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">OZMO Products</h2>
          <p class="section-subtitle">Proprietary software products (e.g., EMEY CHAT) kept separate from client projects and services.</p>
        </div>
        <button type="button" class="btn btn-primary" id="prod-add-btn"><i data-lucide="plus"></i> Add Product</button>
      </div>

      ${
        products.length
          ? `<div class="projects-grid">
              ${products
                .map(
                  (pr) => `
                <div class="project-card">
                  <div class="project-card-media">
                    ${
                      pr.images?.[0]?.url
                        ? `<img src="${escapeHtml(pr.images[0].url)}" alt="${escapeHtml(pr.name)}">`
                        : `<div class="project-media-placeholder"><i data-lucide="cpu" style="width:28px;height:28px;"></i><span>${escapeHtml(pr.name)}</span></div>`
                    }
                    <div class="project-card-badges">
                      ${renderStatusBadge(pr.status)}
                      <span class="badge ${pr.is_published ? 'badge-published' : 'badge-draft'}">${pr.is_published ? 'Published' : 'Draft'}</span>
                    </div>
                  </div>
                  <div class="project-card-body">
                    <div class="project-card-title">${escapeHtml(pr.name)}</div>
                    <p class="project-card-desc">${escapeHtml(pr.tagline || pr.description || 'No tagline set.')}</p>
                    <div class="chip-list">${(pr.features || []).slice(0, 3).map((f) => `<span class="chip">${escapeHtml(f)}</span>`).join('')}</div>
                  </div>
                  <div class="project-card-actions">
                    <a href="product-details.html?id=${pr.id}" class="btn btn-secondary btn-sm"><i data-lucide="eye"></i> Showcase</a>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-secondary btn-sm" data-edit-prod="${pr.id}"><i data-lucide="pencil"></i> Edit</button>
                      <button type="button" class="btn btn-danger-outline btn-sm" data-del-prod="${pr.id}" data-name="${escapeHtml(pr.name)}"><i data-lucide="trash-2"></i></button>
                    </div>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
          : renderEmptyState({ icon: 'cpu', title: 'No OZMO products yet', description: 'Add EMEY CHAT or another proprietary OZMO product.' })
      }
    `;

    refreshIcons();

    const openProductModal = async (productId = null) => {
      const existing = productId ? await fetchProductById(productId) : null;
      let logoFile = null;
      let logoPath = existing?.logo_path || null;
      let newImages = [];
      let removedImages = [];
      let existingImages = existing?.images ? [...existing.images] : [];

      openModal({
        title: existing ? `Edit Product: ${existing.name}` : 'Add OZMO Product',
        size: 'lg',
        bodyHtml: `
          <form id="prod-modal-form" class="form-grid">
            <div class="form-group">
              <label class="form-label">Product Name <span class="required">*</span></label>
              <input type="text" id="pr-name" class="form-control" required value="${escapeHtml(existing?.name || '')}">
            </div>
            <div class="form-group">
              <label class="form-label">Product Status</label>
              <select id="pr-status" class="form-control">
                <option value="active" ${existing?.status === 'active' || !existing ? 'selected' : ''}>Active</option>
                <option value="coming_soon" ${existing?.status === 'coming_soon' ? 'selected' : ''}>Coming Soon</option>
              </select>
            </div>
            <div class="form-group full-width">
              <label class="form-label">Tagline</label>
              <input type="text" id="pr-tagline" class="form-control" value="${escapeHtml(existing?.tagline || '')}">
            </div>
            <div class="form-group full-width">
              <label class="form-label">Description</label>
              <textarea id="pr-desc" class="form-control" rows="3">${escapeHtml(existing?.description || '')}</textarea>
            </div>
            <div class="form-group full-width">
              <label class="form-label">Key Features (one per line or comma-separated)</label>
              <textarea id="pr-features" class="form-control" rows="3">${escapeHtml((existing?.features || []).join('\n'))}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Website URL</label>
              <input type="url" id="pr-web" class="form-control" value="${escapeHtml(existing?.website_url || '')}" placeholder="https://...">
            </div>
            <div class="form-group">
              <label class="form-label">Live Demo URL</label>
              <input type="url" id="pr-demo" class="form-control" value="${escapeHtml(existing?.demo_url || '')}" placeholder="https://...">
            </div>
            <div class="form-group">
              <label class="form-label">Video Demo URL</label>
              <input type="url" id="pr-video" class="form-control" value="${escapeHtml(existing?.video_url || '')}" placeholder="https://...">
            </div>
            <div class="form-group">
              <label class="form-label">Pricing Info (Optional)</label>
              <input type="text" id="pr-pricing" class="form-control" value="${escapeHtml(existing?.pricing_info || '')}" placeholder="e.g., Custom Enterprise Plans">
            </div>
            <div class="form-group">
              <label class="form-label">Product Logo</label>
              <input type="file" id="pr-logo-file" class="form-control" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="padding-top:6px;">
            </div>
            <div class="form-group">
              <label class="form-label">Add Screenshots</label>
              <input type="file" id="pr-img-files" class="form-control" accept="image/png,image/jpeg,image/webp" multiple style="padding-top:6px;">
            </div>
            <div class="form-group full-width" id="pr-existing-imgs"></div>
            <div class="form-group full-width">
              <label class="checkbox-label"><input type="checkbox" id="pr-published" ${existing ? (existing.is_published ? 'checked' : '') : 'checked'}> Published to Staff Showcase</label>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
          <button type="button" class="btn btn-primary" id="pr-save-btn">Save Product</button>
        `,
        onMount() {
          const renderExistingImgs = () => {
            const box = document.getElementById('pr-existing-imgs');
            if (!existingImages.length) {
              box.innerHTML = '';
              return;
            }
            box.innerHTML = `
              <div class="upload-preview-grid">
                ${existingImages
                  .map(
                    (img, i) => `
                  <div class="upload-preview-item">
                    <img src="${escapeHtml(img.url || '')}" alt="">
                    <div class="upload-preview-actions">
                      <button type="button" class="upload-remove-btn" data-rem-pr-img="${i}"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `;
            refreshIcons();
            box.querySelectorAll('[data-rem-pr-img]').forEach((b) =>
              b.addEventListener('click', () => {
                const [rem] = existingImages.splice(Number(b.dataset.remPrImg), 1);
                if (rem) removedImages.push(rem);
                renderExistingImgs();
              })
            );
          };
          renderExistingImgs();

          document.getElementById('pr-logo-file')?.addEventListener('change', (e) => {
            logoFile = e.target.files?.[0] || null;
          });
          document.getElementById('pr-img-files')?.addEventListener('change', (e) => {
            newImages = [...(e.target.files || [])];
          });

          document.getElementById('pr-save-btn')?.addEventListener('click', async () => {
            const btn = document.getElementById('pr-save-btn');
            btn.disabled = true;
            try {
              const featuresRaw = document.getElementById('pr-features').value;
              const features = featuresRaw
                .split(/[\n,]+/)
                .map((f) => f.trim())
                .filter(Boolean);

              const saved = await saveProduct({
                productId: existing?.id || null,
                payload: {
                  name: document.getElementById('pr-name').value,
                  status: document.getElementById('pr-status').value,
                  tagline: document.getElementById('pr-tagline').value,
                  description: document.getElementById('pr-desc').value,
                  features,
                  website_url: document.getElementById('pr-web').value,
                  demo_url: document.getElementById('pr-demo').value,
                  video_url: document.getElementById('pr-video').value,
                  pricing_info: document.getElementById('pr-pricing').value,
                  logo_path: logoPath,
                  is_published: document.getElementById('pr-published').checked,
                },
              });

              if (logoFile) {
                const up = await uploadStorageAsset({
                  folder: `products/${saved.id}`,
                  file: logoFile,
                  baseName: 'logo',
                  maxWidth: 512,
                });
                const supabase = requireSupabaseClient();
                await supabase.from('products').update({ logo_path: up.path }).eq('id', saved.id);
              }

              for (const rem of removedImages) {
                await removeProductImage(rem);
              }

              if (newImages.length > 0) {
                const uploads = [];
                for (let i = 0; i < newImages.length; i++) {
                  const up = await uploadStorageAsset({
                    folder: `products/${saved.id}`,
                    file: newImages[i],
                    baseName: `screen-${Date.now()}-${i}`,
                    maxWidth: 1600,
                  });
                  uploads.push({ path: up.path, display_order: existingImages.length + i });
                }
                await addProductImages(saved.id, uploads);
              }

              closeModal();
              showToast({ title: 'Product saved', type: 'success' });
              renderProductsView();
            } catch (err) {
              showToast({ title: 'Save failed', message: err.message, type: 'error' });
              btn.disabled = false;
            }
          });
        },
      });
    };

    document.getElementById('prod-add-btn')?.addEventListener('click', () => openProductModal(null));
    document.querySelectorAll('[data-edit-prod]').forEach((btn) =>
      btn.addEventListener('click', () => openProductModal(btn.dataset.editProd))
    );
    document.querySelectorAll('[data-del-prod]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const ok = await confirmDialog({
          title: 'Delete product',
          message: `Permanently delete "${btn.dataset.name}" and its screenshots?`,
          confirmText: 'Delete',
          danger: true,
        });
        if (!ok) return;
        try {
          await deleteProduct(btn.dataset.delProd);
          showToast({ title: 'Product deleted', type: 'success' });
          renderProductsView();
        } catch (err) {
          showToast({ title: 'Delete failed', message: err.message, type: 'error' });
        }
      })
    );
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Failed to load products', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   6. STAFF MANAGEMENT (SECURE EDGE FUNCTION)
   ========================================================================== */
async function invokeManageStaff(body) {
  const supabase = requireSupabaseClient();
  const { data, error } = await supabase.functions.invoke('manage-staff', { body });
  if (error) {
    throw new Error(
      `${error.message}. Ensure the 'manage-staff' Supabase Edge Function is deployed with SUPABASE_SERVICE_ROLE_KEY.`
    );
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

async function renderStaffView() {
  const root = getViewContainer();
  root.innerHTML = renderSkeletonCards(2);

  try {
    const supabase = requireSupabaseClient();
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">Staff & BDE Management</h2>
          <p class="section-subtitle">Provision BDE accounts, manage access status, reset passwords, and inspect sales activity.</p>
        </div>
        <button type="button" class="btn btn-primary" id="staff-create-btn"><i data-lucide="user-plus"></i> Create Staff Account</button>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Team Member</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Joined</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${(profiles || [])
                .map(
                  (p) => `
                <tr>
                  <td>
                    <div class="list-row-main">
                      <div class="user-avatar">${escapeHtml(getInitials(p.full_name))}</div>
                      <div>
                        <div class="list-title">${escapeHtml(p.full_name)}</div>
                        <div class="list-sub">${escapeHtml(p.email)}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="badge ${p.role === 'admin' ? 'badge-featured' : 'badge-neutral'}">${escapeHtml(p.role.toUpperCase())}</span></td>
                  <td><span class="badge ${p.is_active ? 'badge-published' : 'badge-danger'}">${p.is_active ? 'Active' : 'Deactivated'}</span></td>
                  <td style="font-size:0.8125rem;">${escapeHtml(formatDateTime(p.last_login_at))}</td>
                  <td style="font-size:0.8125rem;">${escapeHtml(formatDate(p.created_at))}</td>
                  <td style="text-align:right;">
                    <div style="display:inline-flex;gap:6px;">
                      <button type="button" class="btn btn-secondary btn-sm" data-staff-activity="${p.id}" data-name="${escapeHtml(p.full_name)}">
                        <i data-lucide="activity"></i> Activity
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" data-staff-reset="${p.id}" data-name="${escapeHtml(p.full_name)}">
                        <i data-lucide="key-round"></i> Reset PW
                      </button>
                      <button type="button" class="btn ${p.is_active ? 'btn-danger-outline' : 'btn-accent'} btn-sm" data-staff-toggle="${p.id}" data-active="${!p.is_active}" data-name="${escapeHtml(p.full_name)}">
                        ${p.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    refreshIcons();

    document.getElementById('staff-create-btn')?.addEventListener('click', () => {
      openModal({
        title: 'Create Staff / BDE Account',
        bodyHtml: `
          <form id="create-staff-form" style="display:flex;flex-direction:column;gap:14px;">
            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" id="cs-name" class="form-control" required placeholder="e.g., Rahul Nair">
            </div>
            <div class="form-group">
              <label class="form-label">Email Address <span class="required">*</span></label>
              <input type="email" id="cs-email" class="form-control" required placeholder="name@ozmoinnovations.com">
            </div>
            <div class="form-group">
              <label class="form-label">Temporary Initial Password <span class="required">*</span></label>
              <input type="password" id="cs-password" class="form-control" required minlength="8" placeholder="Minimum 8 characters">
            </div>
            <div class="form-group">
              <label class="form-label">Role</label>
              <select id="cs-role" class="form-control">
                <option value="staff" selected>Staff / BDE</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
          <button type="button" class="btn btn-primary" id="cs-submit-btn">Create Account</button>
        `,
        onMount() {
          document.getElementById('cs-submit-btn')?.addEventListener('click', async () => {
            const btn = document.getElementById('cs-submit-btn');
            btn.disabled = true;
            try {
              await invokeManageStaff({
                action: 'create_staff',
                full_name: document.getElementById('cs-name').value,
                email: document.getElementById('cs-email').value,
                password: document.getElementById('cs-password').value,
                role: document.getElementById('cs-role').value,
              });
              closeModal();
              showToast({ title: 'Staff account created', type: 'success' });
              renderStaffView();
            } catch (err) {
              showToast({ title: 'Creation failed', message: err.message, type: 'error', duration: 6000 });
              btn.disabled = false;
            }
          });
        },
      });
    });

    document.querySelectorAll('[data-staff-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextActive = btn.dataset.active === 'true';
        const ok = await confirmDialog({
          title: nextActive ? 'Activate account' : 'Deactivate account',
          message: `${nextActive ? 'Restore' : 'Revoke'} portal access for ${btn.dataset.name}?`,
          confirmText: nextActive ? 'Activate' : 'Deactivate',
          danger: !nextActive,
        });
        if (!ok) return;
        try {
          await invokeManageStaff({
            action: 'toggle_active',
            user_id: btn.dataset.staffToggle,
            is_active: nextActive,
          });
          showToast({ title: `Account ${nextActive ? 'activated' : 'deactivated'}`, type: 'success' });
          renderStaffView();
        } catch (err) {
          showToast({ title: 'Action failed', message: err.message, type: 'error' });
        }
      });
    });

    document.querySelectorAll('[data-staff-reset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openModal({
          title: `Reset Password: ${btn.dataset.name}`,
          bodyHtml: `
            <div class="form-group">
              <label class="form-label">New Password (min 8 characters)</label>
              <input type="password" id="rp-new-pw" class="form-control" minlength="8" placeholder="Enter temporary password">
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="btn btn-primary" id="rp-save-btn">Update Password</button>
          `,
          onMount() {
            document.getElementById('rp-save-btn')?.addEventListener('click', async () => {
              const pw = document.getElementById('rp-new-pw').value;
              const saveBtn = document.getElementById('rp-save-btn');
              saveBtn.disabled = true;
              try {
                await invokeManageStaff({
                  action: 'reset_password',
                  user_id: btn.dataset.staffReset,
                  password: pw,
                });
                closeModal();
                showToast({ title: 'Password updated', type: 'success' });
              } catch (err) {
                showToast({ title: 'Reset failed', message: err.message, type: 'error' });
                saveBtn.disabled = false;
              }
            });
          },
        });
      });
    });

    document.querySelectorAll('[data-staff-activity]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const logs = await fetchFullActivityLog({ userId: btn.dataset.staffActivity, limit: 20 });
          openModal({
            title: `Activity & Recently Opened — ${btn.dataset.name}`,
            size: 'lg',
            bodyHtml: logs.length
              ? `<div class="list-stack">
                  ${logs
                    .map((item) => {
                      const info = formatActivitySentence(item);
                      return `
                      <div class="list-row">
                        <div>
                          <div class="list-title">${escapeHtml(info.verb)}: ${escapeHtml(info.target)}</div>
                          <div class="list-sub">${escapeHtml(formatDateTime(item.created_at))}</div>
                        </div>
                        <span class="badge badge-neutral">${escapeHtml(info.timeAgo)}</span>
                      </div>
                    `;
                    })
                    .join('')}
                </div>`
              : `<p class="text-secondary">No activity recorded for this staff member yet.</p>`,
          });
        } catch (err) {
          showToast({ title: 'Could not load activity', message: err.message, type: 'error' });
        }
      });
    });
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Failed to load staff', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   7. ACTIVITY & ANALYTICS
   ========================================================================== */
async function renderAnalyticsView() {
  const root = getViewContainer();
  root.innerHTML = renderSkeletonCards(2);

  try {
    const supabase = requireSupabaseClient();
    const [logs, staffRes] = await Promise.all([
      fetchFullActivityLog({ limit: 80 }),
      supabase.from('profiles').select('id, full_name').order('full_name'),
    ]);

    const staffList = staffRes.data || [];

    const renderRows = (items) => {
      if (!items.length) {
        return `<div style="padding:32px;text-align:center;color:var(--color-text-secondary);">No activity events match this filter.</div>`;
      }
      return `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Staff Member</th>
                <th>Activity Type</th>
                <th>Target Project / Asset</th>
                <th>Date & Time</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map((item) => {
                  const info = formatActivitySentence(item);
                  return `
                  <tr>
                    <td><strong>${escapeHtml(info.staffName)}</strong></td>
                    <td><span class="badge badge-neutral">${escapeHtml(ACTIVITY_LABELS[item.activity_type] || item.activity_type)}</span></td>
                    <td>${escapeHtml(info.target)}</td>
                    <td style="font-size:0.8125rem;color:var(--color-text-secondary);">${escapeHtml(formatDateTime(item.created_at))}</td>
                  </tr>
                `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">Sales Activity & Analytics</h2>
          <p class="section-subtitle">Track BDE project opens, customer presentations, and demo launches.</p>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-filters">
          <select id="ana-staff-filter" class="form-control" style="width:auto;min-width:190px;">
            <option value="all">All Staff Members</option>
            ${staffList.map((s) => `<option value="${s.id}">${escapeHtml(s.full_name)}</option>`).join('')}
          </select>
          <select id="ana-type-filter" class="form-control" style="width:auto;min-width:190px;">
            <option value="all">All Activity Types</option>
            ${Object.entries(ACTIVITY_LABELS)
              .map(([k, lbl]) => `<option value="${k}">${escapeHtml(lbl)}</option>`)
              .join('')}
          </select>
        </div>
      </div>

      <div class="card" id="ana-table-card">
        ${renderRows(logs)}
      </div>
    `;

    refreshIcons();

    const applyFilters = async () => {
      const userId = document.getElementById('ana-staff-filter').value;
      const activityType = document.getElementById('ana-type-filter').value;
      const filtered = await fetchFullActivityLog({ userId, activityType, limit: 80 });
      document.getElementById('ana-table-card').innerHTML = renderRows(filtered);
    };

    document.getElementById('ana-staff-filter')?.addEventListener('change', applyFilters);
    document.getElementById('ana-type-filter')?.addEventListener('change', applyFilters);
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Failed to load analytics', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   8. SETTINGS & DIAGNOSTICS
   ========================================================================== */
async function renderSettingsView() {
  const root = getViewContainer();
  root.innerHTML = `
    <div class="section-header animate-fade-in">
      <div>
        <h2 class="section-title">Platform Settings</h2>
        <p class="section-subtitle">Account security and live Supabase infrastructure health.</p>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <div class="card-header"><div class="card-title">My Admin Profile</div></div>
        <div class="card-body">
          <form id="settings-profile-form" style="display:flex;flex-direction:column;gap:14px;">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input type="text" id="set-name" class="form-control" value="${escapeHtml(currentProfile.full_name)}" required>
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input type="email" class="form-control" value="${escapeHtml(currentProfile.email)}" disabled>
            </div>
            <button type="submit" class="btn btn-primary" style="align-self:flex-start;">Save Name</button>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Change Password</div></div>
        <div class="card-body">
          <form id="settings-pw-form" style="display:flex;flex-direction:column;gap:14px;">
            <div class="form-group">
              <label class="form-label">New Password</label>
              <input type="password" id="set-new-pw" class="form-control" minlength="8" required>
            </div>
            <div class="form-group">
              <label class="form-label">Confirm New Password</label>
              <input type="password" id="set-conf-pw" class="form-control" minlength="8" required>
            </div>
            <button type="submit" class="btn btn-secondary" style="align-self:flex-start;">Update Password</button>
          </form>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Supabase Connection Diagnostics</div>
          <div class="card-subtitle">Verify database tables, RLS session, and storage bucket (${STORAGE_BUCKET})</div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="run-diag-btn"><i data-lucide="activity"></i> Run Check</button>
      </div>
      <div class="card-body" id="diag-results">
        <p class="text-secondary" style="font-size:0.85rem;">Click Run Check to test live Supabase endpoints.</p>
      </div>
    </div>
  `;

  refreshIcons();

  document.getElementById('settings-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const supabase = requireSupabaseClient();
      const newName = document.getElementById('set-name').value.trim();
      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: newName })
        .eq('id', currentUser.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      currentProfile = data;
      hydrateSidebarProfile();
      showToast({ title: 'Profile updated', type: 'success' });
    } catch (err) {
      showToast({ title: 'Update failed', message: err.message, type: 'error' });
    }
  });

  document.getElementById('settings-pw-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = document.getElementById('set-new-pw').value;
    const p2 = document.getElementById('set-conf-pw').value;
    if (p1 !== p2) {
      showToast({ title: 'Passwords do not match', type: 'error' });
      return;
    }
    try {
      await updatePassword(p1);
      showToast({ title: 'Password updated', type: 'success' });
      e.target.reset();
    } catch (err) {
      showToast({ title: 'Failed', message: err.message, type: 'error' });
    }
  });

  document.getElementById('run-diag-btn')?.addEventListener('click', async () => {
    const out = document.getElementById('diag-results');
    out.innerHTML = `<p class="text-secondary">Testing Supabase Auth, PostgreSQL, and Storage...</p>`;
    const supabase = requireSupabaseClient();
    const checks = [];

    const projCheck = await supabase.from('projects').select('id', { count: 'exact', head: true });
    checks.push(['PostgreSQL (projects)', !projCheck.error, projCheck.error?.message || `${projCheck.count ?? 0} rows accessible`]);

    const srvCheck = await supabase.from('services').select('id', { count: 'exact', head: true });
    checks.push(['PostgreSQL (services)', !srvCheck.error, srvCheck.error?.message || `${srvCheck.count ?? 0} rows accessible`]);

    const storCheck = await supabase.storage.from(STORAGE_BUCKET).list('', { limit: 1 });
    checks.push([`Storage (${STORAGE_BUCKET})`, !storCheck.error, storCheck.error?.message || 'Bucket reachable & authorized']);

    out.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${checks
          .map(
            ([label, ok, detail]) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid var(--color-border);border-radius:8px;">
            <span style="font-weight:600;font-size:0.85rem;">${escapeHtml(label)}</span>
            <span class="badge ${ok ? 'badge-published' : 'badge-danger'}">${ok ? 'OK' : 'Error'} · ${escapeHtml(detail)}</span>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  });
}
