import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";

// Runs the real backend handler with a stubbed runtime and network.
const realFetch = globalThis.fetch;
const realDeno = globalThis.Deno;
let handler;
let isAdmin;
let created;
let activeDemos;
let claims;
let createFails;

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
    if (url.endsWith("/rpc/claim_demo_network")) {
      const { _network_hash } = JSON.parse(init.body);
      expect(_network_hash).toMatch(/^[0-9a-f]{64}$/);
      if (claims.has(_network_hash)) return Response.json(false);
      claims.add(_network_hash);
      return Response.json(true);
    }
    if (url.includes("/demo_network_claims?") && init.method === "DELETE") {
      claims.delete(url.split("network_hash=eq.")[1]);
      return new Response(null, { status: 204 });
    }
    if (url.includes("select=id")) {
      return Response.json(Array.from({ length: activeDemos }, (_, i) => ({ id: `demo-${i}` })));
    }
    if (url.endsWith("/auth/v1/admin/users") && createFails) return Response.json({}, { status: 500 });
    if (url.endsWith("/auth/v1/admin/users")) { created += 1; return Response.json({ id: "demo" }); }
    return new Response(null, { status: 204 });
  };
  await import("../../supabase/functions/create-demo-account/index.ts");
});
beforeEach(() => { isAdmin = false; created = 0; activeDemos = 0; claims = new Set(); createFails = false; });
afterAll(() => { globalThis.fetch = realFetch; globalThis.Deno = realDeno; });

const call = (token, ip = "203.0.113.7", extra = {}) => handler(new Request("http://fn", {
  method: "POST", headers: { "cf-connecting-ip": ip, ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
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
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.available).toBe(false);
  expect(body.code).toBe("DEMO_FULL");
  expect(body.email).toBeUndefined();
  expect(body.password).toBeUndefined();
  expect(body.error).toContain("fully booked");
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

test("a network gets one demo per day, and faked forwarding headers do not help", async () => {
  expect((await call()).status).toBe(200);
  const again = await call(undefined, "203.0.113.7", { "x-forwarded-for": "1.2.3.4" });
  expect(again.status).toBe(200);
  const body = await again.json();
  expect(body.available).toBe(false);
  expect(body.code).toBe("DEMO_NETWORK_LIMIT");
  expect(body.email).toBeUndefined();
  expect(body.password).toBeUndefined();
  expect(body.error).toContain("already started from your network");
  expect((await call(undefined, "203.0.113.8")).status).toBe(200);
  expect(created).toBe(2);
});

test("IPv6 addresses in the same /64 count as one network", async () => {
  expect((await call(undefined, "2001:db8:0:1::5")).status).toBe(200);
  const denied = await call(undefined, "2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd");
  expect(denied.status).toBe(200);
  expect((await denied.json()).available).toBe(false);
  expect((await call(undefined, "2001:db8:0:2::5")).status).toBe(200);
});

test("admins are not limited per network", async () => {
  isAdmin = true;
  expect((await call("valid")).status).toBe(200);
  expect((await call("valid")).status).toBe(200);
});

test("a failed demo does not use up the network's daily demo", async () => {
  createFails = true;
  expect((await call()).status).toBe(500);
  createFails = false;
  expect((await call()).status).toBe(200);
});
