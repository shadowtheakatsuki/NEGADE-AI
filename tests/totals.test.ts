import { test } from "node:test";
import assert from "node:assert/strict";
import { current, parse } from "../lib/engine";
import { rules } from "../lib/rules";

test("120 synthetic order totals with discounts, deliveries, pickup and claims", () => {
  // The expected values are hand-specified integer santim, independent of
  // NEGADÉ's money parsing, order reducer and example fixtures.
  const prices = [
    ["25.75", 2575],
    ["1,200.20", 120020],
    ["800", 80000],
  ] as const;
  const changes = [
    ["ሁለት ብቻ", 2],
    ["፬ ብቻ", 4],
    ["Just one.", 1],
    ["sost bicha", 3],
  ] as const;
  let checks = 0;
  for (const product of ["scarves", "kettles", "pens", "shoes", "bags"]) {
    for (const [price, santim] of prices) {
      for (const [correction, count] of changes) {
        for (const pickup of [false, true]) {
          const chat = [
            "Five " + product,
            "Seller: " + price + " birr each",
            "Seller: delivery 30",
            correction,
            "Seller: discount 10",
            ...(pickup ? ["Pickup"] : []),
            "I paid 10 birr",
          ].join("\n");
          const r = current(rules(parse(chat)));
          const expected = count * santim - 1000 + (pickup ? 0 : 3000);
          assert.deepEqual(
            [r.total, r.due, r.paid, r.claimed, r.issues.length],
            [expected, expected, 0, 1000, 0],
            chat,
          );
          checks++;
        }
      }
    }
  }
  assert.equal(checks, 120);
});
