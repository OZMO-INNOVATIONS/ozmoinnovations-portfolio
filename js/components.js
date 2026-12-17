// ==========================================================================
// OZMO INNOVATIONS — REUSABLE UI COMPONENTS & HELPERS
// ==========================================================================

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function isValidHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(value) {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDate(value);
}

export function getInitials(name) {
  const parts = String(name || 'OZ').trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'OZ';
}

export function debounce(fn, delay = 260) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

/* Toast Notifications */
function ensureToastContainer() {
  let container = document.getElementById('ozmo-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'ozmo-toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

export function showToast({ title, message = '', type = 'info', duration = 3600 }) {
  const container = ensureToastContainer();
  const iconMap = {
    success: 'check-circle-2',
    error: 'alert-circle',
    warning: 'alert-triangle',
    info: 'info',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i data-lucide="${iconMap[type] || 'info'}" class="toast-icon"></i>
    <div class="toast-content">
      <div class="toast-title">${escapeHtml(title)}</div>
      ${message ? `<div class="toast-message">${escapeHtml(message)}</div>` : ''}
    </div>
  `;

  container.appendChild(toast);
  refreshIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 180ms ease';
    setTimeout(() => toast.remove(), 200);
  }, duration);
}

/* Modals */
let activeModalBackdrop = null;

export function closeModal() {
  if (activeModalBackdrop) {
    activeModalBackdrop.remove();
    activeModalBackdrop = null;
  }
}

export function openModal({ title, bodyHtml, footerHtml = '', size = 'md', onMount = null }) {
  closeModal();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-dialog ${size === 'lg' ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
      <div class="modal-header">
        <h3 class="modal-title">${escapeHtml(title)}</h3>
        <button type="button" class="btn btn-ghost btn-icon" data-modal-close aria-label="Close modal">
          <i data-lucide="x"></i>
        </button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>
  `;

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  const escHandler = (e) => {
    if (e.key === 'Escape') {
      closeModal();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  document.body.appendChild(backdrop);
  activeModalBackdrop = backdrop;
  refreshIcons();

  if (typeof onMount === 'function') {
    onMount(backdrop);
  }
  return backdrop;
}

export function confirmDialog({
  title = 'Confirm action',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      closeModal();
      resolve(result);
    };

    const backdrop = openModal({
      title,
      bodyHtml: `<p class="text-secondary" style="font-size:0.9rem;line-height:1.6;">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" data-confirm-cancel>${escapeHtml(cancelText)}</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok>${escapeHtml(confirmText)}</button>
      `,
      onMount(el) {
        el.querySelector('[data-confirm-cancel]')?.addEventListener('click', () => finish(false));
        el.querySelector('[data-confirm-ok]')?.addEventListener('click', () => finish(true));
        el.querySelector('[data-modal-close]')?.addEventListener('click', () => finish(false));
      },
    });

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) finish(false);
    });
  });
}

/* Loading, Empty & Error States */
export function renderSkeletonCards(count = 6) {
  return `
    <div class="projects-grid">
      ${Array.from({ length: count })
        .map(
          () => `
        <div class="project-card">
          <div class="skeleton" style="aspect-ratio:16/10;border-radius:0;"></div>
          <div class="project-card-body">
            <div class="skeleton" style="height:12px;width:40%;"></div>
            <div class="skeleton" style="height:20px;width:78%;"></div>
            <div class="skeleton" style="height:14px;width:95%;"></div>
            <div class="skeleton" style="height:14px;width:65%;"></div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

export function renderEmptyState({
  icon = 'folder-open',
  title = 'No records found',
  description = 'Try adjusting your search or filter criteria.',
  actionHtml = '',
}) {
  return `
    <div class="state-box">
      <div class="state-icon"><i data-lucide="${escapeHtml(icon)}"></i></div>
      <div class="state-title">${escapeHtml(title)}</div>
      <p class="state-description">${escapeHtml(description)}</p>
      ${actionHtml ? `<div style="margin-top:8px;">${actionHtml}</div>` : ''}
    </div>
  `;
}

export function renderErrorState({
  title = 'Unable to load data',
  message = 'Please verify your Supabase connection and permissions.',
  retryBtnId = '',
}) {
  return `
    <div class="state-box">
      <div class="state-icon" style="color:var(--color-danger);background:var(--color-danger-soft);border-color:var(--color-danger-border);">
        <i data-lucide="alert-triangle"></i>
      </div>
      <div class="state-title">${escapeHtml(title)}</div>
      <p class="state-description">${escapeHtml(message)}</p>
      ${
        retryBtnId
          ? `<button type="button" class="btn btn-secondary btn-sm" id="${escapeHtml(retryBtnId)}" style="margin-top:8px;">
               <i data-lucide="refresh-cw"></i> Try again
             </button>`
          : ''
      }
    </div>
  `;
}

export function renderStatusBadge(status) {
  if (status === 'completed') {
    return `<span class="badge badge-completed"><span class="badge-dot"></span>Completed</span>`;
  }
  if (status === 'ongoing') {
    return `<span class="badge badge-ongoing"><span class="badge-dot"></span>Ongoing</span>`;
  }
  if (status === 'active') {
    return `<span class="badge badge-completed"><span class="badge-dot"></span>Active</span>`;
  }
  if (status === 'coming_soon') {
    return `<span class="badge badge-info"><span class="badge-dot"></span>Coming Soon</span>`;
  }
  return `<span class="badge badge-neutral">${escapeHtml(status)}</span>`;
}

/* Mobile Sidebar Binding */
export function bindMobileSidebar() {
  const sidebar = document.getElementById('app-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const openBtn = document.getElementById('mobile-menu-btn');

  if (!sidebar || !backdrop || !openBtn) return;

  const toggle = (open) => {
    sidebar.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
  };

  openBtn.addEventListener('click', () => toggle(!sidebar.classList.contains('open')));
  backdrop.addEventListener('click', () => toggle(false));

  sidebar.addEventListener('click', (e) => {
    if (window.innerWidth <= 980 && e.target.closest('.nav-item')) {
      toggle(false);
    }
  });
}
