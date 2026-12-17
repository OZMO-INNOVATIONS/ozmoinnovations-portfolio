// ==========================================================================
// OZMO INNOVATIONS — SUPABASE CLIENT SINGLETON
// ==========================================================================

import { getSupabaseConfig, isSupabaseConfigured } from './config.js';
import { createPreviewClient } from './preview-adapter.js';

const SESSION_PREF_KEY = 'ozmo_auth_session_only';

function createAuthStorageAdapter() {
  return {
    getItem(key) {
      if (window.sessionStorage.getItem(SESSION_PREF_KEY) === '1') {
        return window.sessionStorage.getItem(key);
      }
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    },
    setItem(key, value) {
      if (window.sessionStorage.getItem(SESSION_PREF_KEY) === '1') {
        window.sessionStorage.setItem(key, value);
      } else {
        window.localStorage.setItem(key, value);
      }
    },
    removeItem(key) {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    },
  };
}

export function setAuthPersistenceMode(rememberMe) {
  if (rememberMe) {
    window.sessionStorage.removeItem(SESSION_PREF_KEY);
  } else {
    window.sessionStorage.setItem(SESSION_PREF_KEY, '1');
  }
}

let clientInstance = null;

export function getSupabaseClient() {
  if (clientInstance) return clientInstance;
  if (!isSupabaseConfigured()) {
    clientInstance = createPreviewClient();
    return clientInstance;
  }
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    throw new Error('Supabase JS library failed to load. Check network or CDN script tag.');
  }

  const { url, anonKey } = getSupabaseConfig();
  clientInstance = window.supabase.createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: createAuthStorageAdapter(),
    },
  });

  return clientInstance;
}

export function requireSupabaseClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase is not configured. Update js/env.js with your SUPABASE_URL and SUPABASE_ANON_KEY.');
  }
  return client;
}
