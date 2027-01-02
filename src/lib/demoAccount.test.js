import { expect, test } from "bun:test";
import { readDemoAccountResponse } from "./demoAccount";

test("structured network limit responses remain notices and never expose credentials", async () => {
  const message = "A demo was already started from your network today. Please try again tomorrow.";
  expect(await readDemoAccountResponse(Response.json({ available: false, code: "DEMO_NETWORK_LIMIT", error: message })))
    .toEqual({ available: false, message });
});

test("structured full-pool responses remain notices", async () => {
  const message = "The demo is fully booked right now. Please try again later.";
  expect(await readDemoAccountResponse(Response.json({ available: false, code: "DEMO_FULL", error: message })))
    .toEqual({ available: false, message });
});

test("the network's daily demo limit is an expected refusal without credentials", async () => {
  const message = "A demo was already started from your network today. Please try again tomorrow.";
  expect(await readDemoAccountResponse(Response.json({ error: message }, { status: 429 })))
    .toEqual({ available: false, message });
});

test("a full demo pool is an expected refusal", async () => {
  const message = "The demo is fully booked right now. Please try again later.";
  expect(await readDemoAccountResponse(Response.json({ error: message }, { status: 429 })))
    .toEqual({ available: false, message });
});

test("successful demo responses return credentials", async () => {
  const credentials = { email: "demo@example.com", password: "test-password" };
  expect(await readDemoAccountResponse(Response.json(credentials)))
    .toEqual({ available: true, credentials });
});

test("unexpected server failures remain errors", async () => {
  await expect(readDemoAccountResponse(Response.json({ error: "Failed to create demo account" }, { status: 500 })))
    .rejects.toThrow("Failed to create demo account");
});

test("malformed success responses cannot proceed to sign-in", async () => {
  await expect(readDemoAccountResponse(Response.json({ email: 123, password: "test" })))
    .rejects.toThrow("Could not start demo. Please try again.");
});