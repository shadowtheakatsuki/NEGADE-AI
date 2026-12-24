import { test } from "node:test";
import assert from "node:assert/strict";
import * as route from "../app/api/analyse/route";
test("only a read-only description is exposed, no transcript endpoint", async () => {
  assert.deepEqual(Object.keys(route), ["GET"]);
  assert.deepEqual(await route.GET().json(), {
    available: false,
    mode: "local",
    input: "text",
    languages: ["am", "en"],
  });
});
