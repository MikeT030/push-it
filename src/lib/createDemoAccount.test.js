import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";

// Runs the real backend handler with a stubbed runtime and network.
const realFetch = globalThis.fetch;
const realDeno = globalThis.Deno;
let handler;
let isAdmin;
let created;
let activeDemos;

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
    if (url.includes("select=id")) {
      return Response.json(Array.from({ length: activeDemos }, (_, i) => ({ id: `demo-${i}` })));
    }
    if (url.endsWith("/auth/v1/admin/users")) { created += 1; return Response.json({ id: "demo" }); }
    return new Response(null, { status: 204 });
  };
  await import("../../supabase/functions/create-demo-account/index.ts");
});
beforeEach(() => { isAdmin = false; created = 0; activeDemos = 0; });
afterAll(() => { globalThis.fetch = realFetch; globalThis.Deno = realDeno; });

const call = (token) => handler(new Request("http://fn", {
  method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {},
}));

test("signed-out visitors get a demo account while the pool has room", async () => {
  activeDemos = 24;
  const res = await call();
  expect(res.status).toBe(200);
  expect(created).toBe(1);
  const body = await res.json();
  expect(body.email).toMatch(/^demo\+[a-z0-9]{6}@pushit\.demo$/);
  expect(body.password.length).toBeGreaterThan(8);
});

test("signed-out visitors are refused once 25 demo accounts are active", async () => {
  activeDemos = 25;
  const res = await call();
  expect(res.status).toBe(429);
  expect((await res.json()).error).toContain("fully booked");
  expect(created).toBe(0);
});

test("signed-in non-admins cannot create demo accounts", async () => {
  isAdmin = false;
  const res = await call("valid");
  expect(res.status).toBe(403);
  expect(created).toBe(0);
});

test("admins create demo accounts even when the public pool is full", async () => {
  activeDemos = 25;
  isAdmin = true;
  expect((await call("valid")).status).toBe(200);
  expect(created).toBe(1);
});
