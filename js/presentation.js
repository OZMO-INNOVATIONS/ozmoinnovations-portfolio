// ==========================================================================
// OZMO INNOVATIONS — DISTRACTION-FREE CUSTOMER PRESENTATION MODE
// ==========================================================================

import { requireAuth, isAdminRole } from './permissions.js';
import { fetchPresentationSequence, fetchProjectById } from './projects.js';
import { logActivity, logProjectView } from './analytics.js';
import { escapeHtml, formatDate, refreshIcons, renderErrorState, renderStatusBadge, showToast } from './components.js';

let sequence = [];
let currentProject = null;
let isAdmin = false;

export async function initPresentationMode() {
  const auth = await requireAuth({ allowedRoles: ['admin', 'staff'] });
  if (!auth) return;

  isAdmin = isAdminRole(auth.profile);

  const exitLink = document.getElementById('pres-exit-btn');
  if (exitLink) {
    exitLink.href = isAdmin ? 'admin.html?view=projects' : 'staff.html?section=projects';
  }

  sequence = await fetchPresentationSequence({ includeDrafts: isAdmin });

  const selectEl = document.getElementById('pres-project-select');
  if (selectEl && sequence.length) {
    selectEl.innerHTML = sequence
      .map((s) => `<option value="${s.id}">${escapeHtml(s.title)} (${escapeHtml(s.category)})</option>`)
      .join('');
    selectEl.addEventListener('change', async (e) => {
      const targetId = e.target.value;
      if (!targetId) return;
      window.history.replaceState({}, '', `${window.location.pathname}?id=${targetId}`);
      await loadSlide(targetId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get('id') || sequence[0]?.id;

  if (!requestedId) {
    document.getElementById('presentation-stage').innerHTML = renderErrorState({
      title: 'No projects available for presentation',
      message: 'Publish at least one project in Admin before launching presentation mode.',
    });
    refreshIcons();
    return;
  }

  await loadSlide(requestedId);

  document.getElementById('pres-prev-btn')?.addEventListener('click', () => navigateSlide(-1));
  document.getElementById('pres-next-btn')?.addEventListener('click', () => navigateSlide(1));

  document.getElementById('pres-fullscreen-btn')?.addEventListener('click', toggleFullscreen);
  document.getElementById('pres-copy-btn')?.addEventListener('click', async () => {
    if (!currentProject) return;
    const url = `${window.location.origin}${window.location.pathname}?id=${currentProject.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast({ title: 'Presentation URL copied', type: 'success' });
    } catch {
      showToast({ title: 'URL', message: url, type: 'info' });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowRight') {
      navigateSlide(1);
    } else if (e.key === 'ArrowLeft') {
      navigateSlide(-1);
    } else if (e.key.toLowerCase() === 'f') {
      toggleFullscreen();
    } else if (e.key === 'Escape') {
      const lb = document.querySelector('.lightbox-backdrop');
      if (lb) lb.remove();
    }
  });
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

async function navigateSlide(delta) {
  if (!sequence.length || !currentProject) return;
  const idx = sequence.findIndex((s) => s.id === currentProject.id);
  const baseIdx = idx === -1 ? 0 : idx;
  const nextIdx = (baseIdx + delta + sequence.length) % sequence.length;
  const nextItem = sequence[nextIdx];
  if (!nextItem) return;

  const newUrl = `${window.location.pathname}?id=${nextItem.id}`;
  window.history.replaceState({}, '', newUrl);
  await loadSlide(nextItem.id);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadSlide(projectId) {
  const stage = document.getElementById('presentation-stage');
  stage.innerHTML = `<div class="skeleton" style="height:440px;border-radius:18px;"></div>`;

  try {
    const project = await fetchProjectById(projectId);
    currentProject = project;
    document.title = `${project.title} — Presentation | OZMO Innovations`;

    // Track actual customer presentation view
    logProjectView({ projectId: project.id, viewMode: 'presentation' });
    logActivity({
      activityType: 'project_presented',
      projectId: project.id,
      targetLabel: project.title,
    });

    const idx = sequence.findIndex((s) => s.id === project.id);
    const selectEl = document.getElementById('pres-project-select');
    if (selectEl) selectEl.value = project.id;
    const counter = document.getElementById('pres-counter');
    if (counter) {
      counter.textContent = idx >= 0 ? `${idx + 1} / ${sequence.length}` : '1 / 1';
    }

    const demoButtons = [];
    if (project.website_demo_url) {
      demoButtons.push(`
        <a href="${escapeHtml(project.website_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-lg" data-pres-demo="website">
          <i data-lucide="external-link"></i> Live Demo Website
        </a>
      `);
    }
    if (project.app_store_url) {
      demoButtons.push(`
        <a href="${escapeHtml(project.app_store_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-lg" data-pres-demo="app_store">
          <i data-lucide="smartphone"></i> App Store
        </a>
      `);
    }
    if (project.play_store_url) {
      demoButtons.push(`
        <a href="${escapeHtml(project.play_store_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-lg" data-pres-demo="play_store">
          <i data-lucide="play"></i> Play Store
        </a>
      `);
    }
    if (project.video_demo_url) {
      demoButtons.push(`
        <a href="${escapeHtml(project.video_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-lg" data-pres-demo="video">
          <i data-lucide="video"></i> Watch Demo
        </a>
      `);
    }

    const heroImg = project.thumbnail_url || project.images?.[0]?.url || null;

    stage.innerHTML = `
      <div class="presentation-hero-header">
        <div>
          <div class="presentation-kicker">
            ${
              project.logo_url
                ? `<img src="${escapeHtml(project.logo_url)}" alt="" style="width:28px;height:28px;border-radius:6px;object-fit:contain;border:1px solid var(--color-border);padding:2px;">`
                : `<span class="brand-dot"></span>`
            }
            <span>${escapeHtml(project.category)}</span>
            <span>·</span>
            ${renderStatusBadge(project.status)}
          </div>
          <h1 class="presentation-title">${escapeHtml(project.title)}</h1>
          ${
            project.client_name
              ? `<p class="presentation-client">Delivered for <strong>${escapeHtml(project.client_name)}</strong></p>`
              : ''
          }
        </div>
        <div class="presentation-cta-panel">
          ${demoButtons.join('')}
        </div>
      </div>

      ${
        heroImg
          ? `<div class="presentation-showcase-frame">
               <img src="${escapeHtml(heroImg)}" alt="${escapeHtml(project.title)}">
             </div>`
          : ''
      }

      <div class="presentation-narrative-grid">
        <div>
          <div class="presentation-section-label">Project Overview</div>
          <p class="presentation-overview">
            ${escapeHtml(project.full_description || project.short_description || `${project.title} — ${project.category} solution engineered by OZMO Innovations.`)}
          </p>
        </div>

        <div class="presentation-meta-card">
          <div>
            <div class="presentation-section-label">Services Delivered</div>
            ${
              project.services?.length
                ? `<div class="chip-list">${project.services.map((s) => `<span class="badge badge-neutral">${escapeHtml(s.name)}</span>`).join('')}</div>`
                : `<span class="badge badge-neutral">${escapeHtml(project.category)}</span>`
            }
          </div>

          <div>
            <div class="presentation-section-label">Technology Stack</div>
            ${
              project.technologies?.length
                ? `<div class="chip-list">${project.technologies.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</div>`
                : `<span class="text-secondary" style="font-size:0.85rem;">Custom tailored architecture</span>`
            }
          </div>

          ${
            project.completion_date
              ? `<div>
                   <div class="presentation-section-label">Delivery Date</div>
                   <div style="font-weight:600;">${escapeHtml(formatDate(project.completion_date))}</div>
                 </div>`
              : ''
          }

          ${
            project.links?.length
              ? `<div>
                   <div class="presentation-section-label">External Links</div>
                   <div style="display:flex;flex-direction:column;gap:8px;">
                     ${project.links
                       .map(
                         (lnk) => `
                       <a href="${escapeHtml(lnk.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="justify-content:space-between;" data-pres-demo="${escapeHtml(lnk.link_type)}">
                         <span>${escapeHtml(lnk.label)}</span>
                         <i data-lucide="arrow-up-right"></i>
                       </a>
                     `
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }
        </div>
      </div>

      ${
        project.images?.length
          ? `<div>
               <div class="presentation-section-label">Product Gallery</div>
               <div class="presentation-gallery-grid">
                 ${project.images
                   .map(
                     (img) => `
                   <div class="presentation-gallery-card" data-pres-lightbox="${escapeHtml(img.url || '')}">
                     <img src="${escapeHtml(img.url || '')}" alt="${escapeHtml(img.caption || project.title)}" loading="lazy">
                     ${img.caption ? `<div class="presentation-gallery-caption">${escapeHtml(img.caption)}</div>` : ''}
                   </div>
                 `
                   )
                   .join('')}
               </div>
             </div>`
          : ''
      }
    `;

    refreshIcons();

    stage.querySelectorAll('[data-pres-demo]').forEach((el) => {
      el.addEventListener('click', () => {
        logActivity({
          activityType: 'demo_clicked',
          projectId: project.id,
          targetLabel: `${project.title} (${el.dataset.presDemo})`,
        });
      });
    });

    stage.querySelectorAll('[data-pres-lightbox]').forEach((card) => {
      card.addEventListener('click', () => {
        const src = card.dataset.presLightbox;
        if (!src) return;
        const box = document.createElement('div');
        box.className = 'lightbox-backdrop';
        box.innerHTML = `<img src="${escapeHtml(src)}" class="lightbox-img" alt="">`;
        box.addEventListener('click', () => box.remove());
        document.body.appendChild(box);
      });
    });
  } catch (err) {
    stage.innerHTML = renderErrorState({ title: 'Could not present project', message: err.message });
    refreshIcons();
  }
}
