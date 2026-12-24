import assert from "node:assert/strict";
const url =
  (process.env.PREVIEW_URL || "http://127.0.0.1:3000") + "/api/analyse";
assert.equal((await (await fetch(url)).json()).mode, "local");
assert.equal((await fetch(url, { method: "POST", body: "test" })).status, 405);
