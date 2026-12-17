// ============================================================================
// OZMO INNOVATIONS — SECURE STAFF MANAGEMENT EDGE FUNCTION
// Deploy: supabase functions deploy manage-staff
// Requires env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Server environment is missing Supabase credentials.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header.' }, 401);
    }

    // 1. Verify caller identity using user-scoped client
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return jsonResponse({ error: 'Invalid or expired session token.' }, 401);
    }

    // 2. Initialize privileged admin client (server-side only)
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // 3. Verify caller is an active ADMIN in public.profiles
    const { data: callerProfile, error: profileErr } = await adminClient
      .from('profiles')
      .select('id, role, is_active')
      .eq('id', userData.user.id)
      .single();

    if (profileErr || !callerProfile || callerProfile.role !== 'admin' || !callerProfile.is_active) {
      return jsonResponse({ error: 'Forbidden: Active Administrator privileges required.' }, 403);
    }

    const payload = await req.json();
    const action = payload?.action;

    switch (action) {
      case 'create_staff': {
        const fullName = String(payload.full_name ?? '').trim();
        const email = String(payload.email ?? '').trim().toLowerCase();
        const password = String(payload.password ?? '');
        const role = payload.role === 'admin' ? 'admin' : 'staff';

        if (fullName.length < 2) {
          return jsonResponse({ error: 'Full name must be at least 2 characters.' }, 400);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse({ error: 'Valid email address is required.' }, 400);
        }
        if (password.length < 8) {
          return jsonResponse({ error: 'Initial password must be at least 8 characters.' }, 400);
        }

        const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName },
          app_metadata: { role },
        });

        if (createErr || !created?.user) {
          return jsonResponse({ error: createErr?.message ?? 'Failed to create staff auth user.' }, 400);
        }

        const { data: profile, error: upsertErr } = await adminClient
          .from('profiles')
          .upsert({
            id: created.user.id,
            full_name: fullName,
            email,
            role,
            is_active: true,
          })
          .select()
          .single();

        if (upsertErr) {
          return jsonResponse({ error: upsertErr.message }, 400);
        }

        return jsonResponse({ profile }, 201);
      }

      case 'toggle_active': {
        const targetId = String(payload.user_id ?? '');
        const isActive = Boolean(payload.is_active);

        if (!targetId) {
          return jsonResponse({ error: 'user_id is required.' }, 400);
        }
        if (targetId === callerProfile.id && !isActive) {
          return jsonResponse({ error: 'You cannot deactivate your own active admin account.' }, 400);
        }

        const { error: banErr } = await adminClient.auth.admin.updateUserById(targetId, {
          ban_duration: isActive ? 'none' : '876000h',
        });
        if (banErr) {
          return jsonResponse({ error: banErr.message }, 400);
        }

        const { data: updated, error: updateErr } = await adminClient
          .from('profiles')
          .update({ is_active: isActive })
          .eq('id', targetId)
          .select()
          .single();

        if (updateErr) {
          return jsonResponse({ error: updateErr.message }, 400);
        }

        return jsonResponse({ profile: updated });
      }

      case 'reset_password': {
        const targetId = String(payload.user_id ?? '');
        const newPassword = String(payload.password ?? '');

        if (!targetId || newPassword.length < 8) {
          return jsonResponse({ error: 'Valid user_id and password (min 8 chars) are required.' }, 400);
        }

        const { error: pwErr } = await adminClient.auth.admin.updateUserById(targetId, {
          password: newPassword,
        });
        if (pwErr) {
          return jsonResponse({ error: pwErr.message }, 400);
        }

        return jsonResponse({ success: true });
      }

      case 'update_staff': {
        const targetId = String(payload.user_id ?? '');
        const fullName = String(payload.full_name ?? '').trim();
        const role = payload.role === 'admin' ? 'admin' : 'staff';

        if (!targetId || fullName.length < 2) {
          return jsonResponse({ error: 'Valid user_id and full_name are required.' }, 400);
        }
        if (targetId === callerProfile.id && role !== 'admin') {
          return jsonResponse({ error: 'You cannot demote your own administrator role.' }, 400);
        }

        await adminClient.auth.admin.updateUserById(targetId, {
          user_metadata: { full_name: fullName },
          app_metadata: { role },
        });

        const { data: updated, error: updErr } = await adminClient
          .from('profiles')
          .update({ full_name: fullName, role })
          .eq('id', targetId)
          .select()
          .single();

        if (updErr) {
          return jsonResponse({ error: updErr.message }, 400);
        }

        return jsonResponse({ profile: updated });
      }

      default:
        return jsonResponse({ error: `Unsupported action: ${String(action)}` }, 400);
    }
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Unexpected server error.' }, 500);
  }
});
