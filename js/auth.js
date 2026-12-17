// ==========================================================================
// OZMO INNOVATIONS — AUTHENTICATION MODULE
// ==========================================================================

import { isSupabaseConfigured } from './config.js';
import { getSupabaseClient, requireSupabaseClient, setAuthPersistenceMode } from './supabase-client.js';
import { escapeHtml, refreshIcons, showToast } from './components.js';

export async function fetchCurrentAuthProfile() {
  const supabase = getSupabaseClient();
  if (!supabase) return { user: null, profile: null, unconfigured: true };

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    return { user: null, profile: null, unconfigured: false };
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userData.user.id)
    .single();

  if (profErr || !profile) {
    return { user: userData.user, profile: null, error: profErr?.message || 'Profile missing' };
  }

  return { user: userData.user, profile, unconfigured: false };
}

export function getDashboardUrlForRole(role) {
  return role === 'admin' ? 'admin.html' : 'staff.html';
}

export async function signInWithEmail(email, password, rememberMe = true) {
  const supabase = requireSupabaseClient();
  setAuthPersistenceMode(rememberMe);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.user) {
    throw new Error('Authentication succeeded without a user session.');
  }

  const { data: profile, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  if (profErr || !profile) {
    await supabase.auth.signOut();
    throw new Error('No user profile found in Supabase. Ask an Administrator to provision your account.');
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    throw new Error('Your account has been deactivated. Contact an Administrator.');
  }

  // Record last_login_at (non-blocking if trigger/network hiccups)
  await supabase
    .from('profiles')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', data.user.id);

  return { user: data.user, profile };
}

export async function sendPasswordReset(email) {
  const supabase = requireSupabaseClient();
  const redirectTo = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, 'login.html')}`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });
  if (error) throw new Error(error.message);
}

export async function updatePassword(newPassword) {
  const supabase = requireSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function signOut() {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  window.location.href = 'login.html';
}

/* Login Page Controller */
export async function initLoginPage() {
  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;

  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const rememberInput = document.getElementById('remember-me');
  const togglePwBtn = document.getElementById('toggle-password-btn');
  const submitBtn = document.getElementById('login-submit-btn');
  const alertBox = document.getElementById('auth-alert-box');
  const forgotToggleBtn = document.getElementById('forgot-password-btn');
  const backToLoginBtn = document.getElementById('back-to-login-btn');
  const forgotForm = document.getElementById('forgot-form');
  const recoveryForm = document.getElementById('recovery-form');
  const configBanner = document.getElementById('supabase-config-banner');

  const showAlert = (msg, type = 'error') => {
    alertBox.className = `auth-alert auth-alert-${type}`;
    alertBox.innerHTML = `
      <i data-lucide="${type === 'success' ? 'check-circle-2' : 'alert-circle'}" style="width:16px;height:16px;flex-shrink:0;margin-top:1px;"></i>
      <span>${escapeHtml(msg)}</span>
    `;
    alertBox.classList.remove('hidden');
    refreshIcons();
  };

  const clearAlert = () => {
    alertBox.classList.add('hidden');
    alertBox.innerHTML = '';
  };

  // Check configuration state
  if (!isSupabaseConfigured()) {
    configBanner?.classList.remove('hidden');
  }

  // Check URL error flags
  const params = new URLSearchParams(window.location.search);
  if (params.get('error') === 'deactivated') {
    showAlert('Your account is currently deactivated. Please contact your Administrator.');
  } else if (params.get('error') === 'unauthorized') {
    showAlert('Please sign in with an authorized OZMO Innovations account.');
  }

  // Detect Supabase Password Recovery mode
  const isRecoveryHash = window.location.hash.includes('type=recovery');
  const supabase = getSupabaseClient();

  if (supabase) {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        loginForm.classList.add('hidden');
        forgotForm?.classList.add('hidden');
        recoveryForm?.classList.remove('hidden');
      }
    });
  }

  if (isRecoveryHash) {
    loginForm.classList.add('hidden');
    forgotForm?.classList.add('hidden');
    recoveryForm?.classList.remove('hidden');
  } else if (isSupabaseConfigured()) {
    // Redirect already-authenticated active user straight to their workspace
    try {
      const { user, profile } = await fetchCurrentAuthProfile();
      if (user && profile && profile.is_active) {
        const redirectTarget = params.get('redirect');
        if (redirectTarget && !redirectTarget.includes('login.html')) {
          window.location.replace(redirectTarget);
        } else {
          window.location.replace(getDashboardUrlForRole(profile.role));
        }
        return;
      }
    } catch {
      // Remain on login page
    }
  }

  // Show/hide password toggle
  togglePwBtn?.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePwBtn.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}" style="width:16px;height:16px;"></i>`;
    refreshIcons();
  });

  // Switch to Forgot Password
  forgotToggleBtn?.addEventListener('click', () => {
    clearAlert();
    loginForm.classList.add('hidden');
    forgotForm.classList.remove('hidden');
  });

  backToLoginBtn?.addEventListener('click', () => {
    clearAlert();
    forgotForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
  });

  // Submit Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      showAlert('Please enter both your email address and password.');
      return;
    }

    submitBtn.disabled = true;
    const origText = submitBtn.innerHTML;
    submitBtn.innerHTML = `<i data-lucide="loader-2" class="spin"></i> Signing in...`;
    refreshIcons();

    try {
      const { profile } = await signInWithEmail(email, password, rememberInput?.checked ?? true);
      showToast({ title: 'Welcome back', message: `Signed in as ${profile.full_name}`, type: 'success' });
      const redirectTarget = params.get('redirect');
      if (redirectTarget && !redirectTarget.includes('login.html')) {
        window.location.href = redirectTarget;
      } else {
        window.location.href = getDashboardUrlForRole(profile.role);
      }
    } catch (err) {
      showAlert(err.message || 'Unable to sign in. Verify your credentials.');
      submitBtn.disabled = false;
      submitBtn.innerHTML = origText;
      refreshIcons();
    }
  });

  // Submit Forgot Password
  forgotForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();
    const email = document.getElementById('forgot-email')?.value.trim();
    if (!email) {
      showAlert('Enter your account email address.');
      return;
    }

    const btn = document.getElementById('forgot-submit-btn');
    btn.disabled = true;
    try {
      await sendPasswordReset(email);
      showAlert('Password reset instructions have been sent to your email.', 'success');
    } catch (err) {
      showAlert(err.message || 'Failed to send password reset email.');
    } finally {
      btn.disabled = false;
    }
  });

  // Submit Password Recovery Update
  recoveryForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();
    const newPw = document.getElementById('recovery-password')?.value || '';
    const confirmPw = document.getElementById('recovery-password-confirm')?.value || '';
    if (newPw.length < 8) {
      showAlert('New password must be at least 8 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      showAlert('Passwords do not match.');
      return;
    }

    const btn = document.getElementById('recovery-submit-btn');
    btn.disabled = true;
    try {
      await updatePassword(newPw);
      showAlert('Password updated successfully. Redirecting...', 'success');
      const { profile } = await fetchCurrentAuthProfile();
      setTimeout(() => {
        window.location.href = profile ? getDashboardUrlForRole(profile.role) : 'login.html';
      }, 900);
    } catch (err) {
      showAlert(err.message || 'Failed to update password.');
      btn.disabled = false;
    }
  });
}
