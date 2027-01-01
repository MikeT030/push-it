import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";

// Runs the real backend handler with a stubbed runtime and a database of 60 accounts.
const realFetch = globalThis.fetch;
const realDeno = globalThis.Deno;
const accounts = Array.from({ length: 60 }, (_, i) => `user${i + 1}@example.com`);
let handler;
let lookupFails;

beforeAll(async () => {
  globalThis.Deno = {
    env: { get: (k) => (k === "SUPABASE_URL" ? "http://backend" : "service") },
    serve: (h) => { handler = h; },
  };
  globalThis.fetch = async (url, init) => {
    if (lookupFails) return Response.json({ message: "down" }, { status: 500 });
    if (url.endsWith("/rpc/email_exists")) {
      return Response.json(accounts.includes(JSON.parse(init.body)._email.toLowerCase()));
    }
    // Listing accounts only ever returns the first 50.
    return Response.json({ users: accounts.slice(0, 50).map((email) => ({ email })) });
  };
  await import("../../supabase/functions/check-email-exists/index.ts");
});
beforeEach(() => { lookupFails = false; });
afterAll(() => { globalThis.fetch = realFetch; globalThis.Deno = realDeno; });

const check = (email) => handler(new Request("http://fn", { method: "POST", body: JSON.stringify({ email }) }));

test("an account beyond the first 50 is still recognised, ignoring case", async () => {
  expect(await (await check("User60@Example.com")).json()).toEqual({ exists: true });
});

test("an unregistered email is reported as new", async () => {
  expect(await (await check("new@example.com")).json()).toEqual({ exists: false });
});

test("a failed lookup is an error, not a new account", async () => {
  lookupFails = true;
  expect((await check("user1@example.com")).status).toBe(500);
});
