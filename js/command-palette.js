// ==========================================================================
// OZMO INNOVATIONS — GLOBAL COMMAND PALETTE (⌘K / Ctrl+K)
// Instant search across projects, live demo URLs, services, and products.
// ==========================================================================

import { fetchProjects } from './projects.js';
import { fetchServices } from './services.js';
import { fetchProducts } from './products.js';
import { escapeHtml, refreshIcons } from './components.js';
import { logActivity } from './analytics.js';

let paletteOverlay = null;
let cachedIndex = null;

async function buildCommandIndex(isAdmin) {
  const [projRes, services, products] = await Promise.all([
    fetchProjects({ page: 1, pageSize: 100, publishedOnly: !isAdmin, sort: 'order' }),
    fetchServices({ publishedOnly: !isAdmin }),
    fetchProducts({ publishedOnly: !isAdmin }),
  ]);

  const entries = [];

  for (const p of projRes.projects) {
    entries.push({
      kind: 'Project',
      id: p.id,
      title: p.title,
      subtitle: `${p.category}${p.client_name ? ` · ${p.client_name}` : ''}`,
      searchText: `${p.title} ${p.client_name || ''} ${p.category} ${(p.technologies || []).join(' ')} ${p.website_demo_url || ''}`.toLowerCase(),
      demoUrl: p.website_demo_url || null,
      primaryHref: `presentation.html?id=${p.id}`,
      secondaryHref: `project-details.html?id=${p.id}`,
      editHref: isAdmin ? `admin.html?editProject=${p.id}` : null,
      icon: 'folder-kanban',
      thumb: p.thumbnail_url || null,
    });
  }

  for (const pr of products) {
    entries.push({
      kind: 'OZMO Product',
      id: pr.id,
      title: pr.name,
      subtitle: pr.tagline || 'Proprietary OZMO Platform',
      searchText: `${pr.name} ${pr.tagline || ''} ${(pr.features || []).join(' ')}`.toLowerCase(),
      demoUrl: pr.demo_url || pr.website_url || null,
      primaryHref: `product-details.html?id=${pr.id}`,
      secondaryHref: null,
      icon: 'cpu',
      thumb: pr.images?.[0]?.url || null,
    });
  }

  for (const s of services) {
    entries.push({
      kind: 'Service',
      id: s.id,
      title: s.name,
      subtitle: `${s.related_projects?.length || 0} linked projects`,
      searchText: `${s.name} ${s.short_description || ''} ${(s.technologies || []).join(' ')}`.toLowerCase(),
      demoUrl: null,
      primaryHref: isAdmin ? 'admin.html?view=services' : 'staff.html?section=services',
      secondaryHref: null,
      icon: s.icon || 'layers',
      thumb: null,
    });
  }

  cachedIndex = entries;
  return entries;
}

export function closeCommandPalette() {
  if (paletteOverlay) {
    paletteOverlay.remove();
    paletteOverlay = null;
  }
}

export async function openCommandPalette({ isAdmin = false } = {}) {
  closeCommandPalette();

  const overlay = document.createElement('div');
  overlay.className = 'cmd-backdrop';
  overlay.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Quick Search">
      <div class="cmd-input-row">
        <i data-lucide="search" style="width:17px;height:17px;color:var(--color-text-muted);flex-shrink:0;"></i>
        <input type="text" id="cmd-search-input" class="cmd-input" placeholder="Search projects, live demos, categories, services, or EMEY CHAT..." autocomplete="off">
        <kbd class="cmd-kbd">ESC</kbd>
      </div>
      <div class="cmd-results" id="cmd-results-list">
        <div class="cmd-empty">Loading workspace index...</div>
      </div>
      <div class="cmd-footer">
        <span><kbd class="cmd-kbd">↑</kbd> <kbd class="cmd-kbd">↓</kbd> Navigate</span>
        <span><kbd class="cmd-kbd">Enter</kbd> Open Presentation / View</span>
        <span><kbd class="cmd-kbd">⌘K</kbd> Toggle</span>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  paletteOverlay = overlay;
  refreshIcons();

  const input = document.getElementById('cmd-search-input');
  const resultsEl = document.getElementById('cmd-results-list');
  input?.focus();

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeCommandPalette();
  });

  const entries = cachedIndex || (await buildCommandIndex(isAdmin));
  let filtered = entries.slice(0, 12);
  let activeIdx = 0;

  const renderResults = () => {
    if (!filtered.length) {
      resultsEl.innerHTML = `<div class="cmd-empty">No matching projects, services, or products found.</div>`;
      return;
    }

    resultsEl.innerHTML = filtered
      .map(
        (item, idx) => `
      <div class="cmd-item ${idx === activeIdx ? 'active' : ''}" data-cmd-idx="${idx}">
        <div class="cmd-item-main">
          ${
            item.thumb
              ? `<img src="${escapeHtml(item.thumb)}" alt="" class="cmd-thumb">`
              : `<div class="cmd-icon-box"><i data-lucide="${escapeHtml(item.icon)}" style="width:15px;height:15px;"></i></div>`
          }
          <div style="min-width:0;">
            <div class="cmd-item-title truncate">${escapeHtml(item.title)}</div>
            <div class="cmd-item-sub truncate">${escapeHtml(item.subtitle)}</div>
          </div>
        </div>
        <div class="cmd-item-actions">
          <span class="badge badge-neutral">${escapeHtml(item.kind)}</span>
          ${
            item.demoUrl
              ? `<a href="${escapeHtml(item.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm" data-cmd-demo="${escapeHtml(item.id)}" data-cmd-title="${escapeHtml(item.title)}" onclick="event.stopPropagation()">
                   <i data-lucide="external-link"></i> Demo
                 </a>`
              : ''
          }
          ${
            item.secondaryHref
              ? `<a href="${escapeHtml(item.secondaryHref)}" class="btn btn-secondary btn-sm" onclick="event.stopPropagation()">Details</a>`
              : ''
          }
        </div>
      </div>
    `
      )
      .join('');

    refreshIcons();

    resultsEl.querySelectorAll('.cmd-item').forEach((row) => {
      row.addEventListener('click', () => {
        const item = filtered[Number(row.dataset.cmdIdx)];
        if (item?.primaryHref) window.location.href = item.primaryHref;
      });
      row.addEventListener('mouseenter', () => {
        activeIdx = Number(row.dataset.cmdIdx);
        resultsEl.querySelectorAll('.cmd-item').forEach((el, i) => el.classList.toggle('active', i === activeIdx));
      });
    });

    resultsEl.querySelectorAll('[data-cmd-demo]').forEach((a) => {
      a.addEventListener('click', () => {
        logActivity({
          activityType: 'demo_clicked',
          projectId: a.dataset.cmdDemo,
          targetLabel: a.dataset.cmdTitle,
        });
      });
    });
  };

  renderResults();

  input?.addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    filtered = q
      ? entries.filter((item) => item.searchText.includes(q)).slice(0, 14)
      : entries.slice(0, 12);
    activeIdx = 0;
    renderResults();
  });

  input?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length) {
        activeIdx = (activeIdx + 1) % filtered.length;
        renderResults();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length) {
        activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
        renderResults();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIdx];
      if (target?.primaryHref) window.location.href = target.primaryHref;
    } else if (e.key === 'Escape') {
      closeCommandPalette();
    }
  });
}

export function bindGlobalCommandPalette({ isAdmin = false } = {}) {
  document.getElementById('topbar-cmd-btn')?.addEventListener('click', () => {
    openCommandPalette({ isAdmin });
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (paletteOverlay) closeCommandPalette();
      else openCommandPalette({ isAdmin });
    } else if (e.key === 'Escape' && paletteOverlay) {
      closeCommandPalette();
    }
  });
}
