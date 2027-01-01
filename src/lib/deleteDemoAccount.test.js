import { afterAll, beforeAll, beforeEach, expect, mock, test } from "bun:test";

// Runs the real backend handler with a stubbed runtime and backend client.
const realDeno = globalThis.Deno;
const DEMO = "00000000-0000-4000-8000-000000000001";
const REAL = "00000000-0000-4000-8000-000000000002";
const MARKED = "00000000-0000-4000-8000-000000000003";
const NO_PROFILE = "00000000-0000-4000-8000-000000000004";
const profiles = { [DEMO]: { is_test: true }, [REAL]: { is_test: false }, [MARKED]: { is_test: false } };
const metadata = { [MARKED]: { is_test: true, is_demo: true }, [NO_PROFILE]: { is_demo: true } };
let handler;
let isAdmin;
let deleted;

beforeAll(async () => {
  globalThis.Deno = { env: { get: () => "stub" }, serve: (h) => { handler = h; } };
  mock.module("npm:@supabase/supabase-js@2", () => ({
    createClient: () => ({
      auth: {
        getClaims: async () => ({ data: { claims: { sub: "caller" } }, error: null }),
        admin: {
          getUserById: async (id) => ({ data: { user: { id, user_metadata: metadata[id] ?? {} } } }),
          deleteUser: async (id) => { deleted.push(id); return { error: null }; },
        },
      },
      rpc: async () => ({ data: isAdmin, error: null }),
      from: () => ({
        select: () => ({ eq: (_c, id) => ({ maybeSingle: async () => ({ data: profiles[id] ?? null, error: null }) }) }),
        delete: () => ({ eq: async () => ({ error: null }) }),
      }),
    }),
  }));
  await import("../../supabase/functions/delete-demo-account/index.ts");
});
beforeEach(() => { isAdmin = true; deleted = []; });
afterAll(() => { globalThis.Deno = realDeno; });

const remove = (user_id) => handler(new Request("http://fn", {
  method: "POST", headers: { Authorization: "Bearer valid" }, body: JSON.stringify({ user_id }),
}));

test("an account whose profile is a demo is deleted", async () => {
  expect((await remove(DEMO)).status).toBe(200);
  expect(deleted).toEqual([DEMO]);
});

test.each([["a real account", REAL], ["a real account with a demo marker in its sign-in metadata", MARKED], ["an account without a profile", NO_PROFILE]])(
  "%s is never deleted", async (_name, id) => {
    expect((await remove(id)).status).toBe(400);
    expect(deleted).toEqual([]);
  });

test("non-admins cannot delete demo accounts", async () => {
  isAdmin = false;
  expect((await remove(DEMO)).status).toBe(403);
  expect(deleted).toEqual([]);
});
