// Admin-only: creates a throwaway demo account and returns its credentials.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const randomSuffix = (n: number) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const arr = new Uint8Array(n);
  crypto.getRandomValues(arr);
  for (let i = 0; i < n; i++) s += chars[arr[i] % chars.length];
  return s;
};

const randomPassword = () => {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return btoa(String.fromCharCode(...arr)).replace(/[+/=]/g, '').slice(0, 20) + 'A1!';
};

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

    // The caller must be a signed-in admin before anything is created.
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const callerRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: serviceKey, Authorization: authHeader },
    });
    const caller = callerRes.ok ? await callerRes.json() : null;
    if (!caller?.id) return json({ error: 'Unauthorized' }, 401);

    const roleRes = await fetch(`${supabaseUrl}/rest/v1/rpc/has_role`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ _user_id: caller.id, _role: 'admin' }),
    });
    if (!roleRes.ok || (await roleRes.json()) !== true) return json({ error: 'Forbidden' }, 403);

    const suffix = randomSuffix(6).toLowerCase();
    const email = `demo+${suffix}@pushit.demo`;
    const password = randomPassword();
    const displayName = `Demo ${randomSuffix(4)}`;

    // 1) Create auth user (already confirmed).
    const createRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    const created = await createRes.json();
    if (!createRes.ok || !created?.id) {
      console.error('create-demo-account: user creation failed', createRes.status);
      return json({ error: 'Failed to create demo account' }, 500);
    }
    const userId = created.id as string;

    // 2) Seed profile — mark as test cohort but leave goal unset so the user
    //    is routed through /welcome to pick a goal (same as real signup).
    const patchRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}`, {
      method: 'PATCH',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        is_test: true,
        display_name: displayName,
      }),
    });
    if (!patchRes.ok) {
      console.error('create-demo-account: profile setup failed', patchRes.status);
      return json({ error: 'Failed to set up demo account' }, 500);
    }

    return json({ userId, email, password, displayName }, 200);
  } catch (e) {
    console.error('create-demo-account failed', e);
    return json({ error: 'Failed to create demo account' }, 500);
  }
});
