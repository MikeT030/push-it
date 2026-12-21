import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/** Safari on iOS only blurs with -webkit-backdrop-filter, so every blur must carry both, with the same value. */
const files = [...new Bun.Glob("**/*.{css,ts,tsx}").scanSync("src")].filter((f) => !f.endsWith(".test.js"));

const missing = [];
for (const file of files) {
  const lines = readFileSync(`src/${file}`, "utf8").split("\n");
  lines.forEach((line, i) => {
    const near = [lines[i - 1] ?? "", line, lines[i + 1] ?? ""].join("\n");
    const css = line.match(/^\s*backdrop-filter:\s*([^;]+);/);
    if (css && !near.includes(`-webkit-backdrop-filter: ${css[1].trim()};`)) missing.push(`${file}:${i + 1}`);
    for (const m of line.matchAll(/(?<![A-Za-z])backdropFilter:\s*(['"`][^'"`]+['"`])/g)) {
      if (!near.includes(`WebkitBackdropFilter: ${m[1]}`)) missing.push(`${file}:${i + 1}`);
    }
  });
}

describe("backdrop blur", () => {
  test("every backdrop-filter has a -webkit-backdrop-filter twin with the same value", () => {
    expect(files.length).toBeGreaterThan(50);
    expect(missing).toEqual([]);
  });
});
