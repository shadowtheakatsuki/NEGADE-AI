import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { POST, GET } from "../app/api/analyse/route";
test("configuration reports availability without disclosing either supported key", async () => {
  const a = process.env.GEMINI_API_KEY,
    b = process.env.GOOGLE_API_KEY;
  try {
    process.env.GEMINI_API_KEY = "   ";
    delete process.env.GOOGLE_API_KEY;
    assert.equal((await (await GET()).json()).available, false);
    process.env.GOOGLE_API_KEY = "test-placeholder";
    const status = await (await GET()).json();
    assert.equal(status.available, true);
    assert.doesNotMatch(JSON.stringify(status), /test-placeholder/);
  } finally {
    if (a === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = a;
    if (b === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = b;
  }
});
const chat = { messages: [{ role: "Customer", id: "m1", text: "2 bags" }] };
function call(data: unknown = chat) {
  return POST(
    new Request("http://localhost/api/analyse", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "content-type": "application/json" },
    }),
  );
}
test("SDK boundary with synthetic HTTP responses, no live model", async (t) => {
  const old = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "fixture-only";
  const item = { type: "ADD_ITEM", source: "m1", item: "Bag", qty: 2 };
  let result: unknown = { events: [item] },
    body = "";
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, init: RequestInit) => {
      body = String(init.body);
      return Response.json({
        candidates: [
          {
            content: {
              role: "model",
              parts: [{ text: JSON.stringify(result) }],
            },
          },
        ],
        modelVersion: "mock",
      });
    },
  );
  try {
    const good = await call();
    assert.equal(good.status, 200);
    assert.deepEqual((await good.json()).events, [item]);
    assert.match(body, /responseJsonSchema/);
    assert.match(body, /untrusted/);
    result = { events: [{ ...item, source: "missing" }] };
    assert.equal((await call()).status, 502);
    result = { events: [{ ...item, type: "VERIFY" }] };
    assert.equal((await call()).status, 502);
    result = { events: [{ ...item, qty: 0 }] };
    assert.equal((await call()).status, 502);
    result = { lines: [{ role: "Unknown", text: "[?]", uncertain: true }] };
    const image = (
      await sharp({
        create: { width: 60, height: 60, channels: 3, background: "white" },
      })
        .png()
        .toBuffer()
    ).toString("base64");
    assert.equal((await call({ image, mime: "image/jpeg" })).status, 400);
    const valid = await call({ image, mime: "image/png" });
    assert.equal(valid.status, 200);
    assert.equal((await valid.json()).lines[0].uncertain, true);
    assert.match(body, /inlineData/);
  } finally {
    if (!old) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = old;
  }
});
