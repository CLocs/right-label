import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_BODY_BYTES, pasteAllowed, readJsonCapped, type Limiter } from "../src/pasteGuard.ts";

const post = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Request("https://api.test/api/paste", { method: "POST", body, headers, duplex: "half" } as RequestInit);

test("reads a small JSON body", async () => {
  const r = await readJsonCapped(post(JSON.stringify({ url: "https://bydash.com/x" })));
  assert.deepEqual(r, { ok: true, body: { url: "https://bydash.com/x" } });
});

test("refuses a body over the cap, by header or by bytes read", async () => {
  const big = JSON.stringify({ url: "x".repeat(MAX_BODY_BYTES) });
  assert.equal((await readJsonCapped(post(big))).ok, false);
  assert.deepEqual(await readJsonCapped(post("{}", { "Content-Length": "999999" })), { ok: false, status: 413, error: "That request is too large." });

  // A streamed body with no length is cut off once it passes the cap.
  let sent = 0;
  const endless = new ReadableStream<Uint8Array>({
    pull(c) {
      sent += 1024;
      c.enqueue(new Uint8Array(1024));
    },
  });
  const r = await readJsonCapped(post(endless));
  assert.equal(r.ok ? 0 : r.status, 413);
  assert.ok(sent <= MAX_BODY_BYTES + 3 * 1024);
});

test("refuses a body that isn't JSON", async () => {
  const r = await readJsonCapped(post("not json"));
  assert.equal(r.ok ? 0 : r.status, 400);
});

function counter(limit: number): Limiter & { keys: string[] } {
  const seen = new Map<string, number>();
  const keys: string[] = [];
  return {
    keys,
    async limit({ key }) {
      keys.push(key);
      const n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      return { success: n <= limit };
    },
  };
}

test("limits each caller, and everyone together", async () => {
  const perIp = counter(2);
  const all = counter(3);
  const from = (ip: string) => post("{}", { "CF-Connecting-IP": ip });
  assert.equal(await pasteAllowed(from("1.1.1.1"), perIp, all), true);
  assert.equal(await pasteAllowed(from("1.1.1.1"), perIp, all), true);
  assert.equal(await pasteAllowed(from("1.1.1.1"), perIp, all), false); // third from one caller
  assert.equal(await pasteAllowed(from("2.2.2.2"), perIp, all), true); // third overall
  assert.equal(await pasteAllowed(from("3.3.3.3"), perIp, all), false); // fourth overall
  assert.deepEqual(perIp.keys.slice(0, 1), ["paste:1.1.1.1"]);
});

test("without bindings (local dev) every paste is allowed", async () => {
  assert.equal(await pasteAllowed(post("{}"), undefined, undefined), true);
});
