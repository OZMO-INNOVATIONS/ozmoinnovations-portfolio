// ==========================================================================
// OZMO INNOVATIONS — SERVER-VERIFIED ROUTE & ROLE PERMISSIONS
// ==========================================================================

import { isSupabaseConfigured } from './config.js';
import { getSupabaseClient } from './supabase-client.js';
import { fetchCurrentAuthProfile, getDashboardUrlForRole, signOut } from './auth.js';
import { getPreviewRole, setPreviewRole } from './preview-adapter.js';

function mountPreviewBanner(role) {
  if (document.getElementById('ozmo-preview-pill')) return;
  const pill = document.createElement('div');
  pill.id = 'ozmo-preview-pill';
  pill.style.cssText =
    'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:75;background:#141414;color:#FFFFFF;padding:6px 12px;border-radius:9999px;font-size:12px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,0.18);border:1px solid rgba(255,255,255,0.12);';
  pill.innerHTML = `
    <span style="width:7px;height:7px;border-radius:50%;background:#2BEE34;display:inline-block;"></span>
    <span>UI Preview Mode (${role.toUpperCase()})</span>
    <a href="admin.html?previewRole=admin" style="color:#2BEE34;font-weight:600;text-decoration:underline;">Admin</a>
    <a href="staff.html?previewRole=staff" style="color:#2BEE34;font-weight:600;text-decoration:underline;">Staff</a>
    <a href="presentation.html?id=proj-ama-garage" style="color:#E4E4E7;text-decoration:underline;">Presentation</a>
    <a href="login.html" style="color:#A1A1AA;">Login</a>
  `;
  document.body.appendChild(pill);
}

/**
 * Verifies authenticated Supabase user + live PostgreSQL profile + role.
 * When Supabase is not yet configured in js/env.js, allows UI Preview Mode.
 */
export async function requireAuth({ allowedRoles = null } = {}) {
  const loader = document.getElementById('page-gate-loader');

  if (!isSupabaseConfigured()) {
    const previewRole = getPreviewRole() || (allowedRoles?.includes('admin') && !allowedRoles?.includes('staff') ? 'admin' : 'staff');
    setPreviewRole(previewRole);
    const { user, profile } = await fetchCurrentAuthProfile();
    if (loader) loader.classList.add('hidden');
    if (!window.location.pathname.endsWith('presentation.html')) {
      mountPreviewBanner(profile?.role || previewRole);
    }
    return { user, profile };
  }

  try {
    const { user, profile } = await fetchCurrentAuthProfile();

    if (!user) {
      const currentTarget = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
      window.location.replace(`login.html?redirect=${currentTarget}`);
      return null;
    }

    if (!profile) {
      await signOut();
      return null;
    }

    if (!profile.is_active) {
      const supabase = getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
      window.location.replace('login.html?error=deactivated');
      return null;
    }

    if (Array.isArray(allowedRoles) && !allowedRoles.includes(profile.role)) {
      window.location.replace(getDashboardUrlForRole(profile.role));
      return null;
    }

    if (loader) {
      loader.classList.add('hidden');
    }

    return { user, profile };
  } catch (err) {
    console.error('Auth verification failed:', err);
    window.location.replace('login.html?error=unauthorized');
    return null;
  }
}

export function isAdminRole(profile) {
  return Boolean(profile && profile.role === 'admin' && profile.is_active);
}
