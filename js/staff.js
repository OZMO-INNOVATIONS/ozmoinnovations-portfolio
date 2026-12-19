// ==========================================================================
// OZMO INNOVATIONS — STAFF / BDE PORTAL CONTROLLER
// Clean, minimal Linear / Stripe / Apple-inspired sales discovery workspace.
// ==========================================================================

import { STAFF_FILTER_CATEGORIES } from './config.js';
import { requireAuth, isAdminRole } from './permissions.js';
import { signOut } from './auth.js';
import {
  bindMobileSidebar,
  confirmDialog,
  debounce,
  escapeHtml,
  getInitials,
  openModal,
  refreshIcons,
  renderEmptyState,
  renderErrorState,
  renderSkeletonCards,
  renderStatusBadge,
  showToast,
} from './components.js';
import { fetchProjects } from './projects.js';
import { fetchServices, fetchServiceWithProjects } from './services.js';
import { fetchProducts } from './products.js';
import { fetchStaffRecentViews, logActivity } from './analytics.js';
import { resolveImageUrls } from './storage.js';
import { bindGlobalCommandPalette } from './command-palette.js';
import { renderQuotationsView } from './quotations.js';

let currentUser = null;
let currentProfile = null;
let currentSection = 'dashboard';

const libraryState = {
  page: 1,
  pageSize: 18,
  search: '',
  category: 'all',
  status: 'all',
  sort: 'order',
  viewMode: 'grid', // 'grid' | 'list'
};

function getHostname(url) {
  if (!url) return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export async function initStaffApp() {
  const authResult = await requireAuth({ allowedRoles: ['staff', 'admin'] });
  if (!authResult) return;

  currentUser = authResult.user;
  currentProfile = authResult.profile;

  bindMobileSidebar();
  hydrateUserUI();
  bindGlobalCommandPalette({ isAdmin: isAdminRole(currentProfile) });

  if (isAdminRole(currentProfile)) {
    document.getElementById('staff-admin-return')?.classList.remove('hidden');
  }

  document.querySelectorAll('.nav-item[data-staff-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.staffNav;
      const cat = btn.dataset.category || 'all';
      navigateStaffSection(target, cat);
    });
  });

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Sign out',
      message: 'Sign out of OZMO Innovations Sales Portal?',
      confirmText: 'Sign out',
    });
    if (ok) await signOut();
  });

  hydrateSidebarCounts();

  const params = new URLSearchParams(window.location.search);
  const section = params.get('section');
  const category = params.get('category') || 'all';

  if (section === 'services') {
    await navigateStaffSection('services');
  } else if (section === 'products') {
    await navigateStaffSection('products');
  } else if (section === 'quotations') {
    await navigateStaffSection('quotations');
  } else if (section === 'projects') {
    await navigateStaffSection('projects', category);
  } else {
    await navigateStaffSection('dashboard');
  }
}

async function hydrateSidebarCounts() {
  try {
    const res = await fetchProjects({ publishedOnly: true, page: 1, pageSize: 200 });
    const counts = {};
    res.projects.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });

    document.querySelectorAll('.nav-item[data-staff-nav="projects"]').forEach((btn) => {
      const cat = btn.dataset.category || 'all';
      const count = cat === 'all' ? res.total : counts[cat] || 0;
      if (count > 0 && !btn.querySelector('.nav-count')) {
        const badge = document.createElement('span');
        badge.className = 'nav-count';
        badge.textContent = String(count);
        const ind = btn.querySelector('.nav-indicator');
        if (ind) btn.insertBefore(badge, ind);
        else btn.appendChild(badge);
      }
    });
  } catch {
    // Non-blocking
  }
}

function hydrateUserUI() {
  const avatarEl = document.getElementById('sidebar-user-avatar');
  const nameEl = document.getElementById('sidebar-user-name');
  const roleEl = document.getElementById('sidebar-user-role');
  if (avatarEl) avatarEl.textContent = getInitials(currentProfile.full_name);
  if (nameEl) nameEl.textContent = currentProfile.full_name;
  if (roleEl) roleEl.textContent = currentProfile.role === 'admin' ? 'Admin (Sales View)' : 'Sales / BDE';
}

function setActiveNav(navKey, categoryKey = 'all') {
  currentSection = navKey;
  document.querySelectorAll('.nav-item[data-staff-nav]').forEach((btn) => {
    const match =
      btn.dataset.staffNav === navKey &&
      (navKey !== 'projects' || (btn.dataset.category || 'all') === categoryKey);
    btn.classList.toggle('active', match);
  });

  const heading = document.getElementById('page-heading');
  if (!heading) return;
  if (navKey === 'dashboard') heading.textContent = 'Sales Discovery';
  else if (navKey === 'services') heading.textContent = 'Company Services';
  else if (navKey === 'products') heading.textContent = 'OZMO Products';
  else if (navKey === 'quotations') heading.textContent = 'Client Quotations';
  else if (categoryKey !== 'all') heading.textContent = categoryKey;
  else heading.textContent = 'Project Library';
}

export async function navigateStaffSection(section, category = 'all') {
  setActiveNav(section, category);
  if (section === 'dashboard') return renderStaffDashboard();
  if (section === 'services') return renderStaffServices();
  if (section === 'products') return renderStaffProducts();
  if (section === 'quotations') {
    return renderQuotationsView(document.getElementById('staff-view-root'), {
      currentUser,
      currentProfile,
    });
  }
  libraryState.category = category;
  libraryState.page = 1;
  return renderStaffProjectLibrary();
}

function renderCardImage(url, title, category) {
  if (!url) {
    return `
      <div class="project-media-placeholder">
        <i data-lucide="layers" style="width:24px;height:24px;"></i>
        <span>${escapeHtml(category)}</span>
      </div>`;
  }
  return `
    <img
      src="${escapeHtml(url)}"
      alt="${escapeHtml(title)}"
      loading="lazy"
      decoding="async"
      onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('afterbegin','<div class=\\'project-media-placeholder\\'><span>${escapeHtml(title)}</span></div>')"
    >`;
}

function renderProjectCard(project) {
  const hasDemo = Boolean(project.website_demo_url);
  const host = getHostname(project.website_demo_url);

  if (libraryState.viewMode === 'list' && currentSection === 'projects') {
    return `
      <article class="project-list-card">
        <a href="project-details.html?id=${project.id}" class="project-list-thumb" aria-label="View ${escapeHtml(project.title)}">
          ${renderCardImage(project.thumbnail_url, project.title, project.category)}
        </a>
        <div style="min-width:0;display:flex;flex-direction:column;gap:5px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="badge badge-neutral">${escapeHtml(project.category)}</span>
            ${renderStatusBadge(project.status)}
            ${host ? `<span class="font-mono text-muted" style="font-size:0.72rem;">${escapeHtml(host)}</span>` : ''}
          </div>
          <a href="project-details.html?id=${project.id}" class="project-card-title">${escapeHtml(project.title)}</a>
          <p class="project-card-desc line-clamp-2">${escapeHtml(project.short_description || `${project.category} solution by OZMO Innovations.`)}</p>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <a href="project-details.html?id=${project.id}" class="btn btn-secondary btn-sm"><i data-lucide="eye"></i> Details</a>
          <a href="presentation.html?id=${project.id}" class="btn btn-primary btn-sm"><i data-lucide="presentation"></i> Present</a>
          ${
            hasDemo
              ? `<a href="${escapeHtml(project.website_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm" data-demo-track="${project.id}" data-label="${escapeHtml(project.title)}"><i data-lucide="external-link"></i> Live Demo</a>`
              : ''
          }
        </div>
      </article>
    `;
  }

  return `
    <article class="project-card">
      <a href="project-details.html?id=${project.id}" class="project-card-media" aria-label="View ${escapeHtml(project.title)}">
        ${renderCardImage(project.thumbnail_url, project.title, project.category)}
        <div class="project-card-badges">
          ${renderStatusBadge(project.status)}
          ${project.is_featured ? '<span class="badge badge-featured">Live</span>' : ''}
        </div>
      </a>
      <div class="project-card-body">
        <div class="project-card-meta">
          <span class="truncate" style="font-weight:600;color:var(--color-text);">${escapeHtml(project.category)}</span>
          ${
            host
              ? `<button type="button" class="font-mono text-muted" style="font-size:0.7rem;display:inline-flex;align-items:center;gap:4px;" data-copy-demo="${escapeHtml(project.website_demo_url)}" title="Copy Live Demo URL">
                   <span class="truncate" style="max-width:130px;">${escapeHtml(host)}</span>
                   <i data-lucide="copy" style="width:11px;height:11px;"></i>
                 </button>`
              : project.client_name
              ? `<span class="truncate">${escapeHtml(project.client_name)}</span>`
              : ''
          }
        </div>
        <a href="project-details.html?id=${project.id}" class="project-card-title">${escapeHtml(project.title)}</a>
        <p class="project-card-desc line-clamp-2">${escapeHtml(project.short_description || `${project.category} solution by OZMO Innovations.`)}</p>
      </div>
      <div class="project-card-actions">
        <div style="display:flex;gap:6px;">
          <a href="project-details.html?id=${project.id}" class="btn btn-secondary btn-sm">
            <i data-lucide="eye"></i> Details
          </a>
          <a href="presentation.html?id=${project.id}" class="btn btn-primary btn-sm">
            <i data-lucide="presentation"></i> Present
          </a>
        </div>
        ${
          hasDemo
            ? `<a href="${escapeHtml(project.website_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm" data-demo-track="${project.id}" data-label="${escapeHtml(project.title)}">
                 <i data-lucide="external-link"></i> Live Demo
               </a>`
            : ''
        }
      </div>
    </article>
  `;
}

function bindCardActions(container) {
  container.querySelectorAll('[data-demo-track]').forEach((el) => {
    el.addEventListener('click', () => {
      logActivity({
        activityType: 'demo_clicked',
        projectId: el.dataset.demoTrack,
        targetLabel: el.dataset.label,
      });
    });
  });

  container.querySelectorAll('[data-copy-demo]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const url = btn.dataset.copyDemo;
      try {
        await navigator.clipboard.writeText(url);
        showToast({ title: 'Demo URL copied', message: url, type: 'success' });
      } catch {
        showToast({ title: 'Live Demo URL', message: url, type: 'info' });
      }
    });
  });
}

/* ==========================================================================
   1. STAFF DASHBOARD (CLEAN DISCOVERY HOME)
   ========================================================================== */
async function renderStaffDashboard() {
  const root = document.getElementById('staff-view-root');
  root.innerHTML = renderSkeletonCards(6);

  try {
    const [featuredRes, products, recentViews] = await Promise.all([
      fetchProjects({ publishedOnly: true, featuredOnly: true, pageSize: 18, sort: 'order' }),
      fetchProducts({ publishedOnly: true }),
      fetchStaffRecentViews(currentUser.id, 4),
    ]);

    const recentProjects = recentViews
      .map((v) => v.projects)
      .filter((p, idx, arr) => p && p.is_published && arr.findIndex((x) => x?.id === p.id) === idx);
    const recentThumbs = await resolveImageUrls(recentProjects.map((p) => p.thumbnail_path).filter(Boolean));

    const quickVerticals = [
      { key: 'all', label: 'All Projects' },
      { key: 'Boutique & Fashion', label: 'Boutique' },
      { key: 'Website Development', label: 'Websites' },
      { key: 'Restaurant & Food', label: 'Restaurant' },
      { key: 'Salon & Wellness', label: 'Salon' },
      { key: 'Gym & Fitness', label: 'Gym' },
      { key: 'Hospital & Healthcare', label: 'Dental & Clinic' },
      { key: 'School & Education', label: 'School & Academy' },
      { key: 'AI Automation', label: 'AI Automation' },
      { key: 'Toys & Retail', label: 'Toys Store' },
    ];

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">Welcome, ${escapeHtml(currentProfile.full_name)}</h2>
          <p class="section-subtitle">Select any OZMO project to present to clients, open live websites, or generate a branded PDF quotation.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="st-go-quote"><i data-lucide="file-text"></i> Create Quotation PDF</button>
          <a href="presentation.html" class="btn btn-primary"><i data-lucide="presentation"></i> Presentation Mode</a>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-filters">
          <div class="search-input-wrap">
            <i data-lucide="search"></i>
            <input type="search" id="st-quick-search" class="form-control" placeholder="Search boutique, restaurant, salon, gym, dental, school, toy store...">
          </div>
          <button type="button" class="btn btn-secondary" id="st-quick-search-btn">Search</button>
          <button type="button" class="btn btn-ghost" id="st-go-library">All Projects</button>
        </div>
        <div class="filter-pills" style="width:100%;">
          ${quickVerticals
            .map(
              (v) => `
            <button type="button" class="filter-pill ${v.key === 'all' ? 'active' : ''}" data-hero-cat="${escapeHtml(v.key)}">${escapeHtml(v.label)}</button>
          `
            )
            .join('')}
        </div>
      </div>

      ${
        featuredRes.projects.length
          ? `<section style="display:flex;flex-direction:column;gap:14px;">
               <div class="projects-grid">
                 ${featuredRes.projects.map(renderProjectCard).join('')}
               </div>
             </section>`
          : renderEmptyState({ icon: 'folder-open', title: 'No published projects yet', description: 'Published projects will appear here automatically.' })
      }

      ${
        products.length
          ? `<section style="display:flex;flex-direction:column;gap:14px;">
               <div class="section-header">
                 <div>
                   <h3 style="font-family:var(--font-display);font-size:1.1rem;font-weight:700;">OZMO Proprietary Products</h3>
                   <p class="text-secondary" style="font-size:0.8125rem;">In-house SaaS &amp; AI platforms</p>
                 </div>
               </div>
               <div class="projects-grid">
                 ${products
                   .map(
                     (pr) => `
                   <div class="project-card">
                     <div class="project-card-media">
                       ${renderCardImage(pr.images?.[0]?.url, pr.name, 'OZMO Product')}
                       <div class="project-card-badges">
                         ${renderStatusBadge(pr.status)}
                         <span class="badge badge-featured">OZMO IP</span>
                       </div>
                     </div>
                     <div class="project-card-body">
                       <h4 class="project-card-title">${escapeHtml(pr.name)}</h4>
                       <p class="project-card-desc">${escapeHtml(pr.tagline || pr.description || '')}</p>
                     </div>
                     <div class="project-card-actions">
                       <a href="product-details.html?id=${pr.id}" class="btn btn-primary btn-sm"><i data-lucide="sparkles"></i> Showcase</a>
                       ${
                         pr.demo_url
                           ? `<a href="${escapeHtml(pr.demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm"><i data-lucide="external-link"></i> Live Demo</a>`
                           : ''
                       }
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>
             </section>`
          : ''
      }

      ${
        recentProjects.length
          ? `<section class="card">
               <div class="card-header">
                 <div>
                   <div class="card-title">Recently Viewed</div>
                   <div class="card-subtitle">Resume your recent client conversations</div>
                 </div>
               </div>
               <div class="list-stack">
                 ${recentProjects
                   .map((rp) => {
                     const thumb = rp.thumbnail_path ? recentThumbs[rp.thumbnail_path] : null;
                     return `
                     <div class="list-row">
                       <div class="list-row-main">
                         ${
                           thumb
                             ? `<img src="${escapeHtml(thumb)}" alt="" class="list-thumb">`
                             : `<div class="list-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--color-text-muted);"><i data-lucide="image" style="width:16px;height:16px;"></i></div>`
                         }
                         <div>
                           <div class="list-title">${escapeHtml(rp.title)}</div>
                           <div class="list-sub">${escapeHtml(rp.category)}</div>
                         </div>
                       </div>
                       <div style="display:flex;gap:8px;">
                         <a href="project-details.html?id=${rp.id}" class="btn btn-secondary btn-sm">Details</a>
                         <a href="presentation.html?id=${rp.id}" class="btn btn-primary btn-sm">Present</a>
                       </div>
                     </div>
                   `;
                   })
                   .join('')}
               </div>
             </section>`
          : ''
      }
    `;

    refreshIcons();
    bindCardActions(root);

    root.querySelectorAll('[data-hero-cat]').forEach((btn) => {
      btn.addEventListener('click', () => navigateStaffSection('projects', btn.dataset.heroCat));
    });
    document.getElementById('st-go-quote')?.addEventListener('click', () => navigateStaffSection('quotations'));
    document.getElementById('st-go-library')?.addEventListener('click', () => navigateStaffSection('projects', 'all'));

    const runQuickSearch = () => {
      const val = document.getElementById('st-quick-search')?.value || '';
      libraryState.search = val;
      navigateStaffSection('projects', 'all');
    };
    document.getElementById('st-quick-search-btn')?.addEventListener('click', runQuickSearch);
    document.getElementById('st-quick-search')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runQuickSearch();
      }
    });
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Could not load dashboard', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   2. STAFF PROJECT LIBRARY (SEARCH, FILTERS, SORT, GRID/LIST, PAGINATION)
   ========================================================================== */
async function renderStaffProjectLibrary() {
  const root = document.getElementById('staff-view-root');

  root.innerHTML = `
    <div class="section-header animate-fade-in">
      <div>
        <h2 class="section-title">${libraryState.category === 'all' ? 'Project Library' : escapeHtml(libraryState.category)}</h2>
        <p class="section-subtitle">Browse published OZMO Innovations builds, launch live demos, or present full-screen to clients.</p>
      </div>
      <div style="display:flex;gap:6px;background:var(--color-white);border:1px solid var(--color-border);padding:3px;border-radius:var(--radius-sm);">
        <button type="button" class="btn btn-sm ${libraryState.viewMode === 'grid' ? 'btn-primary' : 'btn-ghost'}" id="lib-view-grid" title="Grid View">
          <i data-lucide="layout-grid"></i> Grid
        </button>
        <button type="button" class="btn btn-sm ${libraryState.viewMode === 'list' ? 'btn-primary' : 'btn-ghost'}" id="lib-view-list" title="List View">
          <i data-lucide="list"></i> List
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-filters">
        <div class="search-input-wrap">
          <i data-lucide="search"></i>
          <input type="search" id="lib-search" class="form-control" placeholder="Search by project name, client, category, or technology..." value="${escapeHtml(libraryState.search)}">
        </div>
        <select id="lib-status" class="form-control" style="width:auto;min-width:140px;">
          <option value="all" ${libraryState.status === 'all' ? 'selected' : ''}>All Statuses</option>
          <option value="completed" ${libraryState.status === 'completed' ? 'selected' : ''}>Completed</option>
          <option value="ongoing" ${libraryState.status === 'ongoing' ? 'selected' : ''}>Ongoing</option>
        </select>
        <select id="lib-sort" class="form-control" style="width:auto;min-width:155px;">
          <option value="order" ${libraryState.sort === 'order' ? 'selected' : ''}>Curated Order</option>
          <option value="featured" ${libraryState.sort === 'featured' ? 'selected' : ''}>Featured First</option>
          <option value="newest" ${libraryState.sort === 'newest' ? 'selected' : ''}>Newest Added</option>
          <option value="alpha" ${libraryState.sort === 'alpha' ? 'selected' : ''}>Alphabetical (A–Z)</option>
        </select>
      </div>
      <div class="filter-pills" style="width:100%;">
        ${STAFF_FILTER_CATEGORIES.map(
          (cat) => `
          <button type="button" class="filter-pill ${libraryState.category === cat.key ? 'active' : ''}" data-filter-cat="${escapeHtml(cat.key)}">
            ${escapeHtml(cat.label)}
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div id="staff-library-grid-wrap">${renderSkeletonCards(6)}</div>
  `;

  refreshIcons();

  document.getElementById('lib-view-grid')?.addEventListener('click', () => {
    libraryState.viewMode = 'grid';
    renderStaffProjectLibrary();
  });
  document.getElementById('lib-view-list')?.addEventListener('click', () => {
    libraryState.viewMode = 'list';
    renderStaffProjectLibrary();
  });

  document.getElementById('lib-search')?.addEventListener(
    'input',
    debounce((e) => {
      libraryState.search = e.target.value;
      libraryState.page = 1;
      loadStaffProjectsGrid();
    }, 200)
  );

  document.getElementById('lib-status')?.addEventListener('change', (e) => {
    libraryState.status = e.target.value;
    libraryState.page = 1;
    loadStaffProjectsGrid();
  });

  document.getElementById('lib-sort')?.addEventListener('change', (e) => {
    libraryState.sort = e.target.value;
    libraryState.page = 1;
    loadStaffProjectsGrid();
  });

  root.querySelectorAll('[data-filter-cat]').forEach((pill) => {
    pill.addEventListener('click', () => {
      libraryState.category = pill.dataset.filterCat;
      libraryState.page = 1;
      setActiveNav('projects', libraryState.category);
      renderStaffProjectLibrary();
    });
  });

  await loadStaffProjectsGrid();
}

async function loadStaffProjectsGrid() {
  const wrap = document.getElementById('staff-library-grid-wrap');
  if (!wrap) return;

  try {
    const res = await fetchProjects({
      page: libraryState.page,
      pageSize: libraryState.pageSize,
      search: libraryState.search,
      category: libraryState.category,
      status: libraryState.status,
      publishedOnly: true,
      sort: libraryState.sort,
    });

    let items = res.projects;
    const q = libraryState.search.trim().toLowerCase();
    if (q && items.length === 0) {
      const broad = await fetchProjects({
        page: 1,
        pageSize: 60,
        category: libraryState.category,
        status: libraryState.status,
        publishedOnly: true,
        sort: libraryState.sort,
      });
      items = broad.projects.filter(
        (p) =>
          (p.technologies || []).some((t) => t.toLowerCase().includes(q)) ||
          p.title.toLowerCase().includes(q) ||
          (p.client_name || '').toLowerCase().includes(q)
      );
    }

    if (!items.length) {
      wrap.innerHTML = renderEmptyState({
        icon: 'search-x',
        title: 'No matching published projects',
        description: 'Try clearing your search query or switching category/status filters.',
        actionHtml: `<button type="button" class="btn btn-secondary btn-sm" id="reset-lib-filters">Reset Filters</button>`,
      });
      refreshIcons();
      document.getElementById('reset-lib-filters')?.addEventListener('click', () => {
        libraryState.search = '';
        libraryState.category = 'all';
        libraryState.status = 'all';
        libraryState.page = 1;
        renderStaffProjectLibrary();
      });
      return;
    }

    const containerClass = libraryState.viewMode === 'list' ? 'projects-list-view' : 'projects-grid';
    wrap.innerHTML = `
      <div class="${containerClass}">
        ${items.map(renderProjectCard).join('')}
      </div>
      <div class="pagination-bar">
        <span>Showing ${items.length} of ${res.total || items.length} published projects (Page ${res.page} of ${res.totalPages})</span>
        <div class="pagination-controls">
          <button type="button" class="btn btn-secondary btn-sm" id="lib-prev" ${res.page <= 1 ? 'disabled' : ''}>Previous</button>
          <button type="button" class="btn btn-secondary btn-sm" id="lib-next" ${res.page >= res.totalPages ? 'disabled' : ''}>Next</button>
        </div>
      </div>
    `;

    refreshIcons();
    bindCardActions(wrap);

    document.getElementById('lib-prev')?.addEventListener('click', () => {
      if (libraryState.page > 1) {
        libraryState.page -= 1;
        loadStaffProjectsGrid();
      }
    });
    document.getElementById('lib-next')?.addEventListener('click', () => {
      libraryState.page += 1;
      loadStaffProjectsGrid();
    });
  } catch (err) {
    wrap.innerHTML = renderErrorState({ title: 'Unable to load projects', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   3. COMPANY SERVICES EXPLORER
   ========================================================================== */
async function renderStaffServices() {
  const root = document.getElementById('staff-view-root');
  root.innerHTML = renderSkeletonCards(3);

  try {
    const services = await fetchServices({ publishedOnly: true });

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">OZMO Company Services</h2>
          <p class="section-subtitle">Explore service capabilities and open linked projects directly during client conversations.</p>
        </div>
        <button type="button" class="btn btn-secondary" id="srv-make-quote"><i data-lucide="file-text"></i> Create Quotation</button>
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
                    ${s.is_featured ? '<span class="badge badge-featured">Core</span>' : ''}
                  </div>
                  <div>
                    <h3 style="font-family:var(--font-display);font-size:1.0625rem;font-weight:600;">${escapeHtml(s.name)}</h3>
                    <p class="text-secondary" style="font-size:0.8125rem;margin-top:6px;">${escapeHtml(s.short_description || '')}</p>
                  </div>
                  <div class="chip-list">
                    ${(s.technologies || []).slice(0, 4).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}
                  </div>
                  <div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--color-border);display:flex;align-items:center;justify-content:space-between;">
                    <span class="text-secondary" style="font-size:0.75rem;">${s.related_projects?.length || 0} related projects</span>
                    <button type="button" class="btn btn-primary btn-sm" data-open-service="${s.id}">
                      Explore Projects
                    </button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
          : renderEmptyState({ icon: 'layers', title: 'No services published', description: 'Published services will appear here.' })
      }
    `;

    refreshIcons();
    document.getElementById('srv-make-quote')?.addEventListener('click', () => navigateStaffSection('quotations'));

    root.querySelectorAll('[data-open-service]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const { service, projects } = await fetchServiceWithProjects(btn.dataset.openService, {
            publishedOnly: true,
          });
          logActivity({
            activityType: 'service_viewed',
            serviceId: service.id,
            targetLabel: service.name,
          });

          openModal({
            title: service.name,
            size: 'lg',
            bodyHtml: `
              <div style="display:flex;flex-direction:column;gap:18px;">
                <p style="font-size:0.9375rem;line-height:1.65;color:#262626;">${escapeHtml(service.detailed_description || service.short_description || '')}</p>
                ${
                  service.benefits?.length
                    ? `<div>
                         <div class="form-label" style="margin-bottom:8px;">Key Client Benefits</div>
                         <div class="chip-list">${service.benefits.map((b) => `<span class="badge badge-completed">${escapeHtml(b)}</span>`).join('')}</div>
                       </div>`
                    : ''
                }
                <div>
                  <div class="form-label" style="margin-bottom:8px;">Related Published Projects (${projects.length})</div>
                  ${
                    projects.length
                      ? `<div class="list-stack" style="border:1px solid var(--color-border);border-radius:10px;">
                          ${projects
                            .map(
                              (p) => `
                            <div class="list-row">
                              <div class="list-row-main">
                                ${
                                  p.thumbnail_url
                                    ? `<img src="${escapeHtml(p.thumbnail_url)}" alt="" class="list-thumb">`
                                    : `<div class="list-thumb" style="display:flex;align-items:center;justify-content:center;"><i data-lucide="image" style="width:15px;height:15px;"></i></div>`
                                }
                                <div>
                                  <div class="list-title">${escapeHtml(p.title)}</div>
                                  <div class="list-sub">${escapeHtml(p.category)}</div>
                                </div>
                              </div>
                              <div style="display:flex;gap:6px;">
                                <a href="project-details.html?id=${p.id}" class="btn btn-secondary btn-sm">Details</a>
                                <a href="presentation.html?id=${p.id}" class="btn btn-primary btn-sm">Present</a>
                                ${
                                  p.website_demo_url
                                    ? `<a href="${escapeHtml(p.website_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm"><i data-lucide="external-link"></i> Demo</a>`
                                    : ''
                                }
                              </div>
                            </div>
                          `
                            )
                            .join('')}
                        </div>`
                      : `<p class="text-secondary" style="font-size:0.85rem;">No published projects linked to this service yet.</p>`
                  }
                </div>
              </div>
            `,
          });
        } catch (err) {
          showToast({ title: 'Could not load service', message: err.message, type: 'error' });
        }
      });
    });
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Failed to load services', message: err.message });
    refreshIcons();
  }
}

/* ==========================================================================
   4. OZMO PRODUCTS SHOWCASE
   ========================================================================== */
async function renderStaffProducts() {
  const root = document.getElementById('staff-view-root');
  root.innerHTML = renderSkeletonCards(3);

  try {
    const products = await fetchProducts({ publishedOnly: true });

    root.innerHTML = `
      <div class="section-header animate-fade-in">
        <div>
          <h2 class="section-title">OZMO Products</h2>
          <p class="section-subtitle">Proprietary software products built by OZMO Innovations.</p>
        </div>
      </div>

      ${
        products.length
          ? `<div class="projects-grid">
              ${products
                .map(
                  (pr) => `
                <article class="project-card">
                  <div class="project-card-media">
                    ${renderCardImage(pr.images?.[0]?.url, pr.name, 'OZMO Product')}
                    <div class="project-card-badges">
                      ${renderStatusBadge(pr.status)}
                      <span class="badge badge-featured">OZMO IP</span>
                    </div>
                  </div>
                  <div class="project-card-body">
                    <div class="project-card-title">${escapeHtml(pr.name)}</div>
                    <p class="project-card-desc">${escapeHtml(pr.tagline || pr.description || '')}</p>
                    <div class="chip-list">${(pr.features || []).slice(0, 3).map((f) => `<span class="chip">${escapeHtml(f)}</span>`).join('')}</div>
                  </div>
                  <div class="project-card-actions">
                    <a href="product-details.html?id=${pr.id}" class="btn btn-primary btn-sm"><i data-lucide="sparkles"></i> View Product</a>
                    ${
                      pr.demo_url
                        ? `<a href="${escapeHtml(pr.demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm"><i data-lucide="external-link"></i> Live Demo</a>`
                        : ''
                    }
                  </div>
                </article>
              `
                )
                .join('')}
            </div>`
          : renderEmptyState({ icon: 'cpu', title: 'No published products', description: 'Published OZMO products will appear here.' })
      }
    `;
    refreshIcons();
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Failed to load products', message: err.message });
    refreshIcons();
  }
}
