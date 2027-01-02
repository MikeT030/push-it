export interface DemoCredentials {
  email: string;
  password: string;
}

type DemoAccountResult =
  | { available: true; credentials: DemoCredentials }
  | { available: false; message: string };

const fallback = "Could not start demo. Please try again.";

export const readDemoAccountResponse = async (res: Response): Promise<DemoAccountResult> => {
  const data = await res.json().catch(() => null);
  const message = typeof data?.error === "string" && data.error ? data.error : fallback;
  // A daily limit or full pool is an expected refusal, not an application failure.
  if (res.status === 429) return { available: false, message };
  if (res.ok && data?.available === false) return { available: false, message };
  if (!res.ok || typeof data?.email !== "string" || !data.email ||
      typeof data?.password !== "string" || !data.password) throw new Error(message);
  return { available: true, credentials: { email: data.email, password: data.password } };
};

/**
 * Starts a public demo. Calls the function's direct address on purpose: the default
 * backend URL goes through a proxy that replaces every visitor's network address with
 * its own, which would turn "one demo per network per day" into one demo for everybody.
 */
export const requestDemoAccount = async (): Promise<DemoAccountResult> => {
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
  return readDemoAccountResponse(res);
};
