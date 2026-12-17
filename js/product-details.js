// ==========================================================================
// OZMO INNOVATIONS — PRODUCT DETAILS & SHOWCASE CONTROLLER
// ==========================================================================

import { requireAuth, isAdminRole } from './permissions.js';
import { fetchProductById } from './products.js';
import { logActivity } from './analytics.js';
import { escapeHtml, refreshIcons, renderErrorState, renderStatusBadge } from './components.js';

export async function initProductDetailsPage() {
  const auth = await requireAuth({ allowedRoles: ['admin', 'staff'] });
  if (!auth) return;

  const isAdmin = isAdminRole(auth.profile);
  const backEl = document.getElementById('prod-back-link');
  if (backEl) {
    backEl.href = isAdmin ? 'admin.html?view=products' : 'staff.html?section=products';
  }

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');
  const root = document.getElementById('product-details-root');

  if (!productId) {
    root.innerHTML = renderErrorState({ title: 'Missing product ID', message: 'Select an OZMO product to view.' });
    refreshIcons();
    return;
  }

  try {
    const product = await fetchProductById(productId);
    document.title = `${product.name} — OZMO Products`;

    logActivity({
      activityType: 'product_viewed',
      productId: product.id,
      targetLabel: product.name,
    });

    const ctaButtons = [];
    if (product.demo_url) {
      ctaButtons.push(`
        <a href="${escapeHtml(product.demo_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-lg">
          <i data-lucide="external-link"></i> Open Live Demo
        </a>
      `);
    }
    if (product.website_url) {
      ctaButtons.push(`
        <a href="${escapeHtml(product.website_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">
          <i data-lucide="globe"></i> Product Website
        </a>
      `);
    }
    if (product.video_url) {
      ctaButtons.push(`
        <a href="${escapeHtml(product.video_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-lg">
          <i data-lucide="video"></i> Watch Video Demo
        </a>
      `);
    }

    root.innerHTML = `
      <div class="presentation-hero-header animate-fade-in">
        <div>
          <div class="presentation-kicker">
            ${
              product.logo_url
                ? `<img src="${escapeHtml(product.logo_url)}" alt="" style="width:32px;height:32px;border-radius:8px;object-fit:contain;border:1px solid var(--color-border);padding:3px;">`
                : `<span class="brand-dot"></span>`
            }
            <span>OZMO Innovations Product</span>
            <span>·</span>
            ${renderStatusBadge(product.status)}
          </div>
          <h1 class="presentation-title">${escapeHtml(product.name)}</h1>
          ${product.tagline ? `<p class="presentation-client">${escapeHtml(product.tagline)}</p>` : ''}
        </div>
        <div class="presentation-cta-panel">
          ${ctaButtons.join('')}
        </div>
      </div>

      ${
        product.images?.[0]?.url
          ? `<div class="presentation-showcase-frame">
               <img src="${escapeHtml(product.images[0].url)}" alt="${escapeHtml(product.name)}">
             </div>`
          : ''
      }

      <div class="presentation-narrative-grid">
        <div>
          <div class="presentation-section-label">Product Overview</div>
          <p class="presentation-overview">${escapeHtml(product.description || 'Proprietary software platform by OZMO Innovations.')}</p>
        </div>

        <div class="presentation-meta-card">
          <div>
            <div class="presentation-section-label">Key Capabilities</div>
            ${
              product.features?.length
                ? `<ul style="display:flex;flex-direction:column;gap:8px;">
                    ${product.features
                      .map(
                        (f) => `
                      <li style="display:flex;align-items:flex-start;gap:8px;font-size:0.9rem;">
                        <i data-lucide="check-circle-2" style="width:16px;height:16px;color:var(--color-accent-text);flex-shrink:0;margin-top:3px;"></i>
                        <span>${escapeHtml(f)}</span>
                      </li>
                    `
                      )
                      .join('')}
                  </ul>`
                : `<p class="text-secondary">No features listed yet.</p>`
            }
          </div>
          ${
            product.pricing_info
              ? `<div>
                   <div class="presentation-section-label">Pricing</div>
                   <div style="font-weight:600;">${escapeHtml(product.pricing_info)}</div>
                 </div>`
              : ''
          }
        </div>
      </div>

      ${
        product.images?.length > 1
          ? `<div>
               <div class="presentation-section-label">Product Screenshots</div>
               <div class="presentation-gallery-grid">
                 ${product.images
                   .map(
                     (img) => `
                   <div class="presentation-gallery-card">
                     <img src="${escapeHtml(img.url || '')}" alt="${escapeHtml(product.name)}" loading="lazy">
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
  } catch (err) {
    root.innerHTML = renderErrorState({ title: 'Product unavailable', message: err.message });
    refreshIcons();
  }
}
