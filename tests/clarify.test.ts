import { test } from "node:test";
import assert from "node:assert/strict";
import { available, clarify, reserveBlob } from "../lib/clarify-server";
import { BlobNotFoundError } from "@vercel/blob";
import { checkAnalysis, estimates, supportedChat } from "../lib/clarify";
const env = {
  OPENAI_API_KEY: "fake-key",
  NEGADE_OWNER_CODE: "a".repeat(32),
  UPSTASH_REDIS_REST_URL: "https://fake.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "fake-redis",
};
const chat =
  "Customer: I need three bags.\nSeller: 1500 birr each.\nCustomer: ሁለት ብቻ";
const analysis = {
  customer: "",
  items: [{ name: "Bag", quantity: 2, unitPrice: 1500 }],
  delivery: "",
  deliveryFee: null,
  adjustment: 0,
  quotedTotal: null,
  reportedPaid: null,
  paymentNote: "",
  changes: ["Two bags instead of three"],
  missing: ["Delivery"],
  reply: "Would you like to pick up your two bags?",
};
test("private quota creates once, uses conditional writes and stops at 5000", async () => {
  const cfg = {
    OPENAI_API_KEY: "test",
    NEGADE_OWNER_CODE: env.NEGADE_OWNER_CODE,
    VERCEL: "1",
    BLOB_READ_WRITE_TOKEN: "private",
  };
  assert.equal(available(cfg), true);
  let size = 0,
    writes = 0;
  const sdk: Parameters<typeof reserveBlob>[1] = {
    BlobNotFoundError,
    async head() {
      if (!size) throw new BlobNotFoundError();
      return { size, etag: "current" } as Awaited<ReturnType<typeof sdk.head>>;
    },
    async put(_path, body, options) {
      assert.equal(options.access, "private");
      assert.equal(options.addRandomSuffix, false);
      if (!size) assert.equal(options.allowOverwrite, false);
      else assert.equal(options.ifMatch, "current");
      assert.equal((body as Buffer).length, size + 1);
      writes++;
      return {} as Awaited<ReturnType<typeof sdk.put>>;
    },
  };
  assert.equal(await reserveBlob("private", sdk), true);
  size = 4999;
  assert.equal(await reserveBlob("private", sdk), true);
  size = 5000;
  assert.equal(await reserveBlob("private", sdk), false);
  assert.equal(writes, 2);
  size = 12;
  await assert.rejects(
    reserveBlob("private", {
      ...sdk,
      async put() {
        throw new Error("conflict");
      },
    }),
    /conflict/,
  );
});
function request(text = chat, consent = true, code = env.NEGADE_OWNER_CODE) {
  const body = JSON.stringify({ chat: text, lang: "en", consent });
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
function completion(
  value: object = {
    ...analysis,
    fulfillment: "unknown",
    contactAvailable: false,
    timeAvailable: false,
  },
) {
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
    request(chat, false),
    request(chat, true, "incorrect"),
    request("  \n  "),
    request("ሀ".repeat(8001)),
  ])
    assert.ok((await clarify(r, env, send)).status >= 400);
  assert.equal(count, 0);
  assert.equal(supportedChat("sk-" + "x".repeat(30)), false);
});
test("provider gets full multilingual chat, no code, no stored response and a fixed output ceiling", async () => {
  const calls: RequestInit[] = [];
  const r = await clarify(request(), env, async (url, init) => {
    calls.push(init!);
    return String(url) === env.UPSTASH_REDIS_REST_URL
      ? Response.json({ result: 5000 })
      : completion();
  });
  assert.deepEqual(await r.json(), analysis);
  assert.equal(calls.length, 2);
  assert.deepEqual(JSON.parse(String(calls[0].body)), [
    "INCR",
    "negade:clarify:lifetime",
  ]);
  const b = JSON.parse(String(calls[1].body));
  assert.equal(b.input, chat);
  assert.equal(b.model, "gpt-6-luna");
  assert.equal(b.store, false);
  assert.equal(b.max_output_tokens, 1920);
  assert.equal(b.reasoning.effort, "none");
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
    completion({ ...analysis, reportedPaid: -1 }),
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
  assert.deepEqual(checkAnalysis({ ...analysis, amount: 1234 }), analysis);
  assert.equal(
    checkAnalysis({
      ...analysis,
      items: [{ name: "Bag", quantity: 2, unitPrice: 0.001 }],
    }),
    null,
  );
});
test("a replacement, delivery and reported deposit give an estimate only", () => {
  const a = {
    ...analysis,
    items: ["black", "brown", "beige"].map((name) => ({
      name,
      quantity: 1,
      unitPrice: 1500,
    })),
    deliveryFee: 150,
    reportedPaid: 2000,
  };
  assert.deepEqual(estimates(a), {
    subtotal: 450000,
    total: 465000,
    balance: 265000,
    conflict: false,
  });
  assert.equal(estimates({ ...a, quotedTotal: 4500 }).conflict, true);
  assert.equal(estimates({ ...a, quotedTotal: 4500 }).balance, null);
  assert.equal(estimates({ ...a, adjustment: -50.25 }).balance, 259975);
  assert.equal(estimates(analysis).total, null);
  assert.equal(estimates({ ...a, reportedPaid: null }).balance, null);
  assert.equal(estimates({ ...a, items: [] }).subtotal, null);
});

test("delivery and pickup checks catch omissions without returning contact data", async () => {
  for (const [fulfillment, contactAvailable, timeAvailable, expected] of [
    ["delivery", false, true, ["Phone number for delivery"]],
    ["delivery", true, true, []],
    ["pickup", false, false, ["Pickup time"]],
    ["pickup", false, true, []],
  ] as const) {
    const res = await clarify(request(), env, async (url) =>
      String(url) === env.UPSTASH_REDIS_REST_URL
        ? Response.json({ result: 1 })
        : completion({
            ...analysis,
            missing: [],
            fulfillment,
            contactAvailable,
            timeAvailable,
          }),
    );
    const data = await res.json();
    assert.deepEqual(data.missing, expected);
    assert.equal(data.contactAvailable, undefined);
  }
});
