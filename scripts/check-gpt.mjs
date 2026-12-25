// Run from the repository root with Node 22.18+ and a project key in the environment.
import { registerHooks } from "node:module";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

// Node resolves the extensionless imports used by Next in the two server modules.
registerHooks({
  resolve(id, context, next) {
    if (id === "./clarify" || id === "./engine" || id === "./judge-server")
      return next(id + ".ts", context);
    return next(id, context);
  },
});
const { parse, current } = await import("../lib/engine.ts");
const { rules } = await import("../lib/rules.ts");
const { clarify } = await import("../lib/clarify-server.ts");
const { estimates } = await import("../lib/clarify.ts");
const line = "I paid 175 birr.";
const chat = [
  "Customer: I need seven blue pens.",
  "Seller: 35 birr each.",
  "Customer: አምስት ብቻ።",
  "Customer: " + line,
].join("\n");
const r = current(rules(parse(chat)));
assert.equal(r.lines[0].qty, 5);
assert.equal(r.total, 17500);
assert.equal(r.claimed, 17500);
assert.equal(r.paid, 0);
assert.equal(r.due, 17500);
console.log("LOCAL PASS · 5 pens × 35 ETB · 175 ETB due");
if (process.argv.includes("--local-only")) {
  console.log("GPT skipped. No network request.");
} else if (!process.env.OPENAI_API_KEY) {
  console.error("GPT unavailable. Set OPENAI_API_KEY in your own environment.");
  process.exitCode = 1;
} else {
  const body = JSON.stringify({ chat, lang: "en", consent: true });
  const code = randomBytes(32).toString("hex");
  const env = {
    ...process.env,
    NEGADE_OWNER_CODE: code,
    NEGADE_LOCAL_LEDGER: "1",
  };
  const request = new Request("http://localhost/api/clarify", {
    method: "POST",
    headers: {
      "x-negade-code": code,
      "Content-Type": "application/json",
      "Content-Length": String(Buffer.byteLength(body)),
    },
    body,
  });
  console.log(
    "Checking GPT-6 Luna with a fictional conversation. One paid request at most.",
  );
  const reply = await clarify(request, env);
  const result = await reply.json();
  if (!reply.ok) throw Error("GPT did not pass. Server status " + reply.status);
  assert.equal(result.items[0].quantity, 5);
  assert.equal(result.reportedPaid, 175);
  assert.equal(estimates(result).subtotal, 17500);
  console.log("GPT PASS", JSON.stringify(result));
}
