// ==========================================================================
// OZMO INNOVATIONS — SERVER-VERIFIED ROUTE & ROLE PERMISSIONS
// ==========================================================================

import { getSupabaseClient } from './supabase-client.js';
import { fetchCurrentAuthProfile, getDashboardUrlForRole, signOut } from './auth.js';

/**
 * Verifies authenticated session + profile + role.
 * Never allows unauthenticated bypass into Admin or Staff portals.
 */
export async function requireAuth({ allowedRoles = null } = {}) {
  const loader = document.getElementById('page-gate-loader');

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
