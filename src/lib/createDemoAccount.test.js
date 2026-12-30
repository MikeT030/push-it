import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";

// Runs the real backend handler with a stubbed runtime and network.
const realFetch = globalThis.fetch;
const realDeno = globalThis.Deno;
let handler;
let isAdmin;
let created;

beforeAll(async () => {
  globalThis.Deno = {
    env: { get: (k) => (k === "SUPABASE_URL" ? "http://backend" : "service") },
    serve: (h) => { handler = h; },
  };
  globalThis.fetch = async (url, init) => {
    if (url.endsWith("/auth/v1/user")) {
      return init.headers.Authorization === "Bearer valid"
        ? Response.json({ id: "caller" })
        : Response.json({}, { status: 401 });
    }
    if (url.endsWith("/rpc/has_role")) {
      expect(JSON.parse(init.body)).toEqual({ _user_id: "caller", _role: "admin" });
      return Response.json(isAdmin);
    }
    if (url.endsWith("/auth/v1/admin/users")) { created += 1; return Response.json({ id: "demo" }); }
    return new Response(null, { status: 204 });
  };
  await import("../../supabase/functions/create-demo-account/index.ts");
});
beforeEach(() => { isAdmin = false; created = 0; });
afterAll(() => { globalThis.fetch = realFetch; globalThis.Deno = realDeno; });

const call = (token) => handler(new Request("http://fn", {
  method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {},
}));

test("only admins can create demo accounts", async () => {
  expect((await call()).status).toBe(401);
  expect((await call("invalid")).status).toBe(401);
  expect((await call("valid")).status).toBe(403);
  expect(created).toBe(0);
  isAdmin = true;
  expect((await call("valid")).status).toBe(200);
  expect(created).toBe(1);
});
