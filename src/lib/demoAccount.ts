export interface DemoCredentials {
  email: string;
  password: string;
}

/**
 * Starts a public demo. Calls the function's direct address on purpose: the default
 * backend URL goes through a proxy that replaces every visitor's network address with
 * its own, which would turn "one demo per network per day" into one demo for everybody.
 */
export const requestDemoAccount = async (): Promise<DemoCredentials> => {
  const fallback = "Could not start demo. Please try again.";
  let res: Response;
  try {
    res = await fetch(
      `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/create-demo-account`,
      {
        method: "POST",
        headers: {
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
        },
        body: "{}",
      },
    );
  } catch {
    throw new Error(fallback);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.email || !data?.password) throw new Error(data?.error ?? fallback);
  return { email: data.email, password: data.password };
};
