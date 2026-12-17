// ==========================================================================
// OZMO INNOVATIONS — PROJECT DETAILS PAGE CONTROLLER
// ==========================================================================

import { requireAuth, isAdminRole } from './permissions.js';
import { fetchPresentationSequence, fetchProjectById } from './projects.js';
import { logActivity, logProjectView } from './analytics.js';
import {
  escapeHtml,
  formatDate,
  refreshIcons,
  renderErrorState,
  renderStatusBadge,
  showToast,
} from './components.js';

export async function initProjectDetailsPage() {
  const auth = await requireAuth({ allowedRoles: ['admin', 'staff'] });
  if (!auth) return;

  const { profile } = auth;
  const params = new URLSearchParams(window.location.search);
  const projectId = params.get('id');
  const root = document.getElementById('project-details-root');

  const backHref = isAdminRole(profile) ? 'admin.html?view=projects' : 'staff.html?section=projects';
  const backLink = document.getElementById('details-back-link');
  if (backLink) backLink.href = backHref;

  if (!projectId) {
    root.innerHTML = renderErrorState({
      title: 'Missing project ID',
      message: 'Select a project from the library to inspect its details.',
    });
    refreshIcons();
    return;
  }

  try {
    const adminUser = isAdminRole(profile);
    const [project, sequence] = await Promise.all([
      fetchProjectById(projectId),
      fetchPresentationSequence({ includeDrafts: adminUser }),
    ]);

    const seqIdx = sequence.findIndex((s) => s.id === project.id);
    const prevProj = seqIdx > 0 ? sequence[seqIdx - 1] : null;
    const nextProj = seqIdx >= 0 && seqIdx < sequence.length - 1 ? sequence[seqIdx + 1] : null;

    // Log view & activity
    logProjectView({ projectId: project.id, viewMode: 'details' });
    logActivity({
      activityType: 'project_opened',
      projectId: project.id,
      targetLabel: project.title,
    });

    document.title = `${project.title} — OZMO Innovations`;

    const actionButtons = [];
    if (project.website_demo_url) {
      actionButtons.push(`
        <a href="${escapeHtml(project.website_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent" data-demo-btn="website">
          <i data-lucide="external-link"></i> Open Live Demo
        </a>
      `);
    }
    if (project.app_store_url) {
      actionButtons.push(`
        <a href="${escapeHtml(project.app_store_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" data-demo-btn="app_store">
          <i data-lucide="smartphone"></i> App Store
        </a>
      `);
    }
    if (project.play_store_url) {
      actionButtons.push(`
        <a href="${escapeHtml(project.play_store_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" data-demo-btn="play_store">
          <i data-lucide="play"></i> Play Store
        </a>
      `);
    }
    if (project.video_demo_url) {
      actionButtons.push(`
        <a href="${escapeHtml(project.video_demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" data-demo-btn="video">
          <i data-lucide="video"></i> Video Demo
        </a>
      `);
    }

    root.innerHTML = `
      <div class="details-hero animate-fade-in">
        ${
          project.thumbnail_url
            ? `<div class="details-hero-media">
                 <img src="${escapeHtml(project.thumbnail_url)}" alt="${escapeHtml(project.title)}">
               </div>`
            : ''
        }
        <div class="details-hero-body">
          <div style="display:flex;flex-direction:column;gap:10px;max-width:700px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${
                project.logo_url
                  ? `<img src="${escapeHtml(project.logo_url)}" alt="" style="width:34px;height:34px;border-radius:8px;object-fit:contain;border:1px solid var(--color-border);background:#fff;padding:3px;">`
                  : ''
              }
              <span class="badge badge-neutral">${escapeHtml(project.category)}</span>
              ${renderStatusBadge(project.status)}
              ${project.is_featured ? '<span class="badge badge-featured">Featured</span>' : ''}
              ${!project.is_published ? '<span class="badge badge-draft">Draft (Admin Only)</span>' : ''}
            </div>
            <h1 class="details-title">${escapeHtml(project.title)}</h1>
            ${
              project.client_name
                ? `<p class="text-secondary" style="font-size:0.95rem;">Client: <strong style="color:var(--color-text);">${escapeHtml(project.client_name)}</strong></p>`
                : ''
            }
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a href="presentation.html?id=${project.id}" class="btn btn-primary btn-lg">
              <i data-lucide="presentation"></i> Presentation Mode
            </a>
            ${actionButtons.join('')}
            <button type="button" class="btn btn-secondary" id="copy-share-btn" title="Copy presentation link">
              <i data-lucide="link"></i> Copy Share Link
            </button>
            ${
              project.website_demo_url
                ? `<button type="button" class="btn btn-secondary" id="copy-demo-btn" title="Copy live demo URL">
                     <i data-lucide="copy"></i> Copy Demo URL
                   </button>`
                : ''
            }
            ${
              isAdminRole(profile)
                ? `<a href="admin.html?editProject=${project.id}" class="btn btn-secondary"><i data-lucide="pencil"></i> Edit</a>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="details-columns">
        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="card">
            <div class="card-header"><div class="card-title">Project Overview</div></div>
            <div class="card-body">
              <p style="font-size:0.95rem;line-height:1.7;color:#262626;white-space:pre-line;">
                ${escapeHtml(project.full_description || project.short_description || 'No detailed description has been added yet.')}
              </p>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><div class="card-title">Project Gallery</div></div>
            <div class="card-body">
              ${
                project.images?.length
                  ? `<div class="gallery-grid">
                      ${project.images
                        .map(
                          (img) => `
                        <div class="gallery-item" data-lightbox-src="${escapeHtml(img.url || '')}">
                          <img src="${escapeHtml(img.url || '')}" alt="${escapeHtml(img.caption || project.title)}" loading="lazy">
                        </div>
                      `
                        )
                        .join('')}
                    </div>`
                  : `<p class="text-secondary" style="font-size:0.875rem;">No gallery screenshots uploaded for this project yet.</p>`
              }
            </div>
          </div>
        </div>

        <aside style="display:flex;flex-direction:column;gap:18px;">
          <div class="card">
            <div class="card-header"><div class="card-title">Specifications</div></div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:16px;">
              <div>
                <div class="text-muted" style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.05em;">Category</div>
                <div style="font-weight:600;margin-top:3px;">${escapeHtml(project.category)}</div>
              </div>
              <div>
                <div class="text-muted" style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.05em;">Completion Date</div>
                <div style="font-weight:600;margin-top:3px;">${escapeHtml(formatDate(project.completion_date))}</div>
              </div>
              <div>
                <div class="text-muted" style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Technologies Used</div>
                ${
                  project.technologies?.length
                    ? `<div class="chip-list">${project.technologies.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</div>`
                    : `<span class="text-secondary" style="font-size:0.85rem;">Not specified</span>`
                }
              </div>
              ${
                project.services?.length
                  ? `<div>
                       <div class="text-muted" style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Services Delivered</div>
                       <div class="chip-list">${project.services.map((s) => `<span class="badge badge-neutral">${escapeHtml(s.name)}</span>`).join('')}</div>
                     </div>`
                  : ''
              }
              ${
                project.links?.length
                  ? `<div>
                       <div class="text-muted" style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Additional Links</div>
                       <div style="display:flex;flex-direction:column;gap:6px;">
                         ${project.links
                           .map(
                             (lnk) => `
                           <a href="${escapeHtml(lnk.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="justify-content:space-between;" data-demo-btn="${escapeHtml(lnk.link_type)}">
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
        </aside>
      </div>

      ${
        prevProj || nextProj
          ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;background:var(--color-white);border:1px solid var(--color-border);border-radius:var(--radius-lg);">
               ${
                 prevProj
                   ? `<a href="project-details.html?id=${prevProj.id}" class="btn btn-secondary btn-sm"><i data-lucide="arrow-left"></i> ${escapeHtml(prevProj.title)}</a>`
                   : '<span></span>'
               }
               ${
                 nextProj
                   ? `<a href="project-details.html?id=${nextProj.id}" class="btn btn-secondary btn-sm">${escapeHtml(nextProj.title)} <i data-lucide="arrow-right"></i></a>`
                   : '<span></span>'
               }
             </div>`
          : ''
      }
    `;

    refreshIcons();

    document.getElementById('copy-demo-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(project.website_demo_url);
        showToast({ title: 'Live Demo URL copied', message: project.website_demo_url, type: 'success' });
      } catch {
        showToast({ title: 'Demo URL', message: project.website_demo_url, type: 'info' });
      }
    });

    root.querySelectorAll('[data-demo-btn]').forEach((el) => {
      el.addEventListener('click', () => {
        logActivity({
          activityType: 'demo_clicked',
          projectId: project.id,
          targetLabel: `${project.title} (${el.dataset.demoBtn})`,
        });
      });
    });

    document.getElementById('copy-share-btn')?.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname.replace('project-details.html', 'presentation.html')}?id=${project.id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast({ title: 'Presentation link copied', message: shareUrl, type: 'success' });
      } catch {
        showToast({ title: 'Share URL', message: shareUrl, type: 'info' });
      }
    });

    root.querySelectorAll('[data-lightbox-src]').forEach((el) => {
      el.addEventListener('click', () => {
        const src = el.dataset.lightboxSrc;
        if (!src) return;
        const box = document.createElement('div');
        box.className = 'lightbox-backdrop';
        box.innerHTML = `<img src="${escapeHtml(src)}" class="lightbox-img" alt="">`;
        box.addEventListener('click', () => box.remove());
        document.body.appendChild(box);
      });
    });
  } catch (err) {
    root.innerHTML = renderErrorState({
      title: 'Project unavailable',
      message: err.message,
    });
    refreshIcons();
  }
}
