import { afterEach, describe, expect, mock, setSystemTime, test } from "bun:test";
import { calendarYearSnapshot, subscribeCalendarYear } from "./calendarYearStore";

afterEach(() => setSystemTime());

describe("consistent year snapshots", () => {
  test("an existing guard and new Welcome both read the new year before the next timer tick", () => {
    setSystemTime(new Date("2026-12-31T22:59:59Z"));
    const guardSnapshot = calendarYearSnapshot;
    expect(guardSnapshot()).toBe(2026);
    setSystemTime(new Date("2026-12-31T23:00:00Z"));
    expect(guardSnapshot()).toBe(2027);
    expect(calendarYearSnapshot()).toBe(guardSnapshot());
  });

  test("focus, resume and periodic checks notify readers and clean up on unmount", () => {
    const oldWindow = globalThis.window;
    const oldDocument = globalThis.document;
    const target = new EventTarget();
    const doc = new EventTarget();
    let tick;
    const clear = mock();
    target.setInterval = (callback, milliseconds) => {
      expect(milliseconds).toBe(60_000);
      tick = callback;
      return 7;
    };
    target.clearInterval = clear;
    globalThis.window = target;
    globalThis.document = doc;
    try {
      const notify = mock();
      const unsubscribe = subscribeCalendarYear(notify);
      target.dispatchEvent(new Event("focus"));
      doc.dispatchEvent(new Event("visibilitychange"));
      tick();
      expect(notify).toHaveBeenCalledTimes(3);
      unsubscribe();
      expect(clear).toHaveBeenCalledWith(7);
      target.dispatchEvent(new Event("focus"));
      doc.dispatchEvent(new Event("visibilitychange"));
      expect(notify).toHaveBeenCalledTimes(3);
    } finally {
      if (oldWindow === undefined) delete globalThis.window;
      else globalThis.window = oldWindow;
      if (oldDocument === undefined) delete globalThis.document;
      else globalThis.document = oldDocument;
    }
  });
});