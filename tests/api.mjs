import assert from "node:assert/strict";
const url =
  (process.env.PREVIEW_URL || "http://127.0.0.1:3000") + "/api/analyse";
const status = await (await fetch(url)).json();
if (status.available)
  throw Error("Use an isolated, keyless local instance for this test.");
const post = (body, headers = {}) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  }).then((r) => r.status);
const m = { id: "a", role: "Customer", text: "ጫማ እፈልጋለሁ" };
assert.equal(
  await post({ messages: [m] }, { "content-type": "text/plain" }),
  403,
);
assert.equal(await post({ messages: [m, m] }), 400);
assert.equal(await post({ messages: [{ ...m, role: "Merchant" }] }), 400);
assert.equal(await post({ image: "abcd", mime: "image/gif" }), 400);
assert.equal(await post({ messages: [{ ...m, text: "x".repeat(1501) }] }), 400);
assert.equal(await post({ messages: [m] }), 503);
for (let i = 0; i < 5; i++) assert.equal(await post({}), 400);
assert.equal(await post({}), 429);
console.log("API checks passed");
