// Creates a throwaway demo account and returns its credentials.
// Signed-in admins create without limits. Anonymous visitors (the sign-in screen's
// "Try the demo" link) are allowed only while fewer than MAX_ACTIVE_DEMO_ACCOUNTS
// demo accounts are still unexpired, so the public link cannot be farmed.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DEMO_TTL_DAYS = 5;
const MAX_ACTIVE_DEMO_ACCOUNTS = 25;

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

// Demo accounts older than the TTL are already flagged "expired" in the admin card,
// so they do not count against the public pool.
const countActiveDemoAccounts = async (supabaseUrl: string, serviceKey: string) => {
  const cutoff = new Date(Date.now() - DEMO_TTL_DAYS * 86_400_000).toISOString();
  const res = await fetch(
    `${supabaseUrl}/rest/v1/profiles?select=id&is_test=eq.true&created_at=gt.${encodeURIComponent(cutoff)}`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Accept: 'application/json',
      },
    },
  );
  if (!res.ok) throw new Error(`demo count failed: ${res.status}`);
  const rows = await res.json();
  return Array.isArray(rows) ? rows.length : 0;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

    // A token that resolves to a real user must belong to an admin; anything else
    // (no token, or the anon key the client sends when signed out) is treated as
    // a public visitor and goes through the cap below.
    let isAdmin = false;
    const authHeader = req.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const callerRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: serviceKey, Authorization: authHeader },
      });
      const caller = callerRes.ok ? await callerRes.json() : null;
      if (caller?.id) {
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
        isAdmin = true;
      }
    }

    if (!isAdmin) {
      const active = await countActiveDemoAccounts(supabaseUrl, serviceKey);
      if (active >= MAX_ACTIVE_DEMO_ACCOUNTS) {
        return json({ error: 'The demo is fully booked right now. Please try again later.' }, 429);
      }
    }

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
