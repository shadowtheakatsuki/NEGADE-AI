import { test } from "node:test";
import assert from "node:assert/strict";
import { available, clarify } from "../lib/clarify-server";
import { checkHint, supportedLine } from "../lib/clarify";
const env = {
  OPENAI_API_KEY: "fake-key",
  NEGADE_OWNER_CODE: "a".repeat(32),
  UPSTASH_REDIS_REST_URL: "https://fake.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "fake-redis",
};
const line = "ሁለት ብቻ";
const hint = { quote: "ሁለት", topic: "quantity" };
function request(text = line, consent = true, code = env.NEGADE_OWNER_CODE) {
  const body = JSON.stringify({ line: text, consent });
  return new Request("https://example.test/api/clarify", {
    method: "POST",
    body,
    headers: {
      "Content-Length": String(Buffer.byteLength(body)),
      "content-type": "application/json",
      "x-negade-code": code,
    },
  });
}
function completion(value: object = hint) {
  return Response.json({
    status: "completed",
    output: [
      { type: "reasoning" },
      {
        type: "message",
        content: [{ type: "output_text", text: JSON.stringify(value) }],
      },
    ],
  });
}
test("no key or hosted durable quota means no provider call", async () => {
  assert.equal(available({ ...env, OPENAI_API_KEY: "" }), false);
  assert.equal(
    available({
      ...env,
      VERCEL: "1",
      UPSTASH_REDIS_REST_URL: "",
      NEGADE_LOCAL_LEDGER: "1",
    }),
    false,
  );
  assert.equal((await clarify(request(), {})).status, 503);
});
test("reject missing consent, incorrect owner code and excessive input before reserving", async () => {
  let count = 0;
  const send = async () => {
    count++;
    return Response.json({});
  };
  for (const r of [
    request(line, false),
    request(line, true, "incorrect"),
    request("a\nb"),
    request("ሀ".repeat(201)),
  ])
    assert.ok((await clarify(r, env, send)).status >= 400);
  assert.equal(count, 0);
  assert.equal(supportedLine("sk-" + "x".repeat(30)), false);
});
test("provider gets one line, no code, no stored response and a fixed output ceiling", async () => {
  const calls: RequestInit[] = [];
  const r = await clarify(request(), env, async (url, init) => {
    calls.push(init!);
    return String(url) === env.UPSTASH_REDIS_REST_URL
      ? Response.json({ result: 5000 })
      : completion();
  });
  assert.deepEqual(await r.json(), hint);
  assert.equal(calls.length, 2);
  assert.deepEqual(JSON.parse(String(calls[0].body)), [
    "INCR",
    "negade:clarify:lifetime",
  ]);
  const b = JSON.parse(String(calls[1].body));
  assert.equal(b.input, line);
  assert.equal(b.model, "gpt-5-nano");
  assert.equal(b.store, false);
  assert.equal(b.max_output_tokens, 384);
  assert.equal(b.reasoning.effort, "minimal");
  assert.ok(!JSON.stringify(calls).includes(env.NEGADE_OWNER_CODE));
});
test("shared counter rejects exhausted, failed and malformed reservations", async () => {
  for (const result of [5001, null, 0, "1"]) {
    let count = 0;
    const response = await clarify(request(), env, async () => {
      count++;
      return Response.json({ result });
    });
    assert.equal(count, 1);
    assert.equal(response.status, result === 5001 ? 429 : 503);
  }
});
test("invalid outputs and errors leave the order alone without retries", async () => {
  for (const value of [
    completion({ topic: "payment", quote: "unrelated" }),
    completion({ ...hint, topic: "VERIFY" }),
    Response.json({ status: "incomplete" }),
    new Response("", { status: 429 }),
  ]) {
    let n = 0;
    const response = await clarify(request(), env, async () =>
      ++n === 1 ? Response.json({ result: 42 }) : value,
    );
    assert.equal(n, 2);
    assert.ok(response.status >= 400);
    assert.deepEqual(await response.json(), {});
  }
  assert.deepEqual(checkHint({ ...hint, amount: 1234 }, line), hint);
  assert.equal(checkHint({ topic: "constructor", quote: line }, line), null);
});
