import { test } from "node:test";
import assert from "node:assert/strict";
import { BlobNotFoundError } from "@vercel/blob";
import {
  eventConfig,
  judgePass,
  session,
  usage,
  cookieName,
  deviceName,
} from "../lib/judge-server";
import { clarify } from "../lib/clarify-server";
const key = "TEST-JUDG-KEYS-ABCD";
const browser = "a".repeat(32);
const until = Date.now() + 86400000;
const env = {
  NEGADE_JUDGE_ACCESS: JSON.stringify({ key, until }),
  NEGADE_OWNER_CODE: "x".repeat(32),
  OPENAI_API_KEY: "fake-key",
  BLOB_READ_WRITE_TOKEN: "fake-blob",
};

const cookies = (device: string, code = key) =>
  cookieName + "=" + code + "; " + deviceName + "=" + device;
const login = (device: string) =>
  session(
    new Request("https://example.test", {
      headers: { cookie: cookies(device) },
    }),
    env,
  );
test("one judge key signs in separate browsers and expires", () => {
  assert.equal(eventConfig(env, until), null);
  assert.equal(eventConfig({ ...env, NEGADE_OWNER_CODE: key }), null);
  assert.equal(judgePass(env, env.NEGADE_OWNER_CODE), null);
  assert.equal(login(browser)?.browser, browser);
  assert.equal(login("b".repeat(32))?.browser, "b".repeat(32));
  assert.equal(login(""), null);
});
test("browser allowance and the shared pool are both enforced", async () => {
  const sizes = new Map<string, number>();
  const sdk: NonNullable<Parameters<typeof usage>[2]> = {
    BlobNotFoundError,
    async head(path) {
      if (!sizes.has(path)) throw new BlobNotFoundError();
      return {
        size: sizes.get(path),
        etag: String(sizes.get(path)),
      } as Awaited<ReturnType<typeof sdk.head>>;
    },
    async put(path, body, options) {
      assert.equal(options.access, "private");
      assert.ok(!path.includes(key));
      assert.equal(
        options.ifMatch,
        sizes.has(path) ? String(sizes.get(path)) : undefined,
      );
      sizes.set(path, (body as Buffer).length);
      return {} as Awaited<ReturnType<typeof sdk.put>>;
    },
  };
  const pass = login(browser)!;
  const prefix = "negade/judges-shared-v1/";
  sizes.set(prefix + "browser-" + browser + ".bin", 10);
  assert.deepEqual(await usage(pass, false, sdk), {
    remaining: 10,
    reserved: false,
  });
  for (let i = 0; i < 10; i++)
    assert.equal((await usage(pass, true, sdk)).remaining, 9 - i);
  assert.equal(sizes.get(prefix + "all.bin"), 10);
  assert.deepEqual(await usage(pass, true, sdk), {
    remaining: 0,
    reserved: false,
  });
  assert.equal((await usage(login("b".repeat(32))!, false, sdk)).remaining, 10);
  for (let i = 1; i < 10; i++) {
    const next = login(i.toString(16).repeat(32))!;
    for (let j = 0; j < 10; j++)
      assert.ok((await usage(next, true, sdk)).reserved);
  }
  assert.deepEqual(await usage(login("b".repeat(32))!, true, sdk), {
    remaining: 0,
    reserved: false,
  });
});
test("judge requests need a valid session and explicit consent before any provider call", async () => {
  for (const [code, consent, status] of [
    ["wrong", true, 403],
    [key, false, 400],
  ] as const) {
    const body = JSON.stringify({ chat: "Just two", lang: "en", consent });
    const req = new Request("https://example.test", {
      method: "POST",
      body,
      headers: {
        "x-negade-judge": "1",
        "content-type": "application/json",
        "content-length": String(body.length),
        cookie: cookies(browser, code),
      },
    });
    const r = await clarify(req, env, async () => {
      throw Error("unexpected request");
    });
    assert.equal(r.status, status);
  }
});
