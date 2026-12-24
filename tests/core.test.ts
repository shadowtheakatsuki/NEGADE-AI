import { test } from "node:test";
import assert from "node:assert/strict";
import { dataset, shape, score } from "../lib/dataset";
import {
  current,
  parse,
  attach,
  output,
  minor,
  mask,
  replay,
  Step,
} from "../lib/engine";
import { demo, manual, samples, sampleIndex } from "../lib/samples";
import { rules } from "../lib/rules";
for (const [i, c] of dataset.entries())
  test(c.group + " " + i, () => {
    const steps = parse(c.chat).map((m, j) => ({
      ...m,
      origin: "sample" as const,
      actions: c.actions[j],
    }));
    const actual = shape(current(steps));
    assert.deepEqual(actual, c.expected);
    assert.ok(score(actual, c.expected).every(Boolean));
  });
test("time machine and evidence", () => {
  const states = replay(demo(0).steps);
  assert.deepEqual(
    states.map((r) => r.total),
    [0, 360000, 360000, 360000, 360000],
  );
  assert.equal(states[2].lines[1].refs.price, 1);
  assert.equal(states[2].lines[0].refs.qty, 2);
  assert.equal(states[4].paid, 0);
  assert.equal(states[4].claimed, 100000);
  assert.equal(states[4].due, 360000);
});
test("local grammar on hero transcript", () => {
  const rows = rules(
    parse(
      demo(0)
        .steps.map((m) => m.role + ": " + m.text)
        .join("\n"),
    ),
  );
  const r = current(rows);
  assert.equal(r.claimed, 100000);
  assert.equal(r.method, "Pickup");
  assert.deepEqual(
    r.lines.map((l) => l.qty),
    [2, 1],
  );
  assert.equal(r.total, 360000);
});
test("idempotent repeats and conflicting sources", () => {
  const a = demo(0).steps;
  const r = current([...a, a[4], { ...a[4], id: "new" }]);
  assert.equal(r.claimed, 100000);
  assert.equal(r.status, "Needs review");
  assert.throws(() =>
    attach(a, { events: [{ type: "CANCEL_ORDER", source: "bad" }] }),
  );
});
test("invalid amount, quantity, and model verification rejected", () => {
  for (const event of [
    { type: "VERIFY" },
    { type: "ADD_ITEM", qty: -1 },
    { type: "SET_UNIT_PRICE", amount: -1 },
    { type: "REPORT_PAYMENT", amount: 1.23 },
    { type: "CANCEL_ORDER", code: "x" },
  ])
    assert.equal(
      output.safeParse({ events: [{ ...event, source: "m1" }] }).success,
      false,
    );
  assert.equal(minor("1.01"), 101);
  assert.ok(Number.isNaN(minor("0.001")));
});
test("only merchant may verify and seller may quote", () => {
  const a = demo(0).steps,
    change: Step = {
      ...a[0],
      id: "x",
      actions: [
        { type: "SET_UNIT_PRICE", item: "Black hoodie", amount: 1 },
        { type: "VERIFY", amount: 100000 },
      ],
    };
  const r = current([...a, change]);
  assert.equal(r.paid, 0);
  assert.equal(r.total, 360000);
  const ok = current([
    ...a,
    manual("Verified", { type: "VERIFY", amount: 100000 }),
  ]);
  assert.equal(ok.due, 260000);
  assert.equal(ok.claimed, 0);
});
test("ambiguity preserved then resolved", () => {
  const a = demo(2).steps,
    r = current(a);
  assert.equal(r.issues[0].qty, 4);
  const b = current([
    ...a,
    manual(
      "four cables",
      { type: "UPDATE_QUANTITY", item: "USB-C cable", qty: 4 },
      { type: "RESOLVE", resolve: r.issues[0].id },
    ),
  ]);
  assert.equal(b.issues.length, 0);
  assert.equal(b.total, 290000);
});
test("reorders model results by message ID", () => {
  const a = demo(0).steps.slice(0, 2);
  a[1].text = "15 birr each";
  assert.equal(
    current(
      attach(a, {
        events: [
          { type: "SET_UNIT_PRICE", source: "m1", item: "Hat", amount: 1500 },
          { type: "ADD_ITEM", source: "m0", item: "Hat", qty: 2 },
        ],
      }),
    ).total,
    3000,
  );
});
test("privacy masking", () => {
  assert.ok(!mask("+251 911 123 456 / account 33123").includes("911"));
  assert.equal(mask("1200 ብር"), "1200 ብር");
});
test("unsubstantiated amounts create review events", () => {
  const a = demo(0).steps.slice(0, 2);
  const b = current(
    attach(a, {
      events: [
        { type: "ADD_ITEM", source: "m0", qty: 3, item: "Hoodie" },
        { type: "SET_UNIT_PRICE", source: "m1", item: "Hoodie", amount: 1 },
      ],
    }),
  );
  assert.equal(b.total, 0);
  assert.equal(b.status, "Needs review");
});
test("duplicate events on the same message do not double charge", () => {
  const a = demo(0).steps;
  const b = current([
    ...a.slice(0, 4),
    { ...a[4], actions: [...a[4].actions, ...a[4].actions] },
  ]);
  assert.equal(b.claimed, 100000);
});
test("offline ambiguity never guesses between products", () => {
  const b = current(rules(parse("2 shoes and 3 shirts\nMake it four")));
  assert.equal(b.issues[0].qty, 4);
  assert.deepEqual(
    b.lines.map((l) => l.qty),
    [2, 3],
  );
});
test("invalid payment amount cannot reduce balance", () => {
  const a = demo(0).steps;
  assert.equal(
    current([...a, manual("invalid", { type: "VERIFY", amount: 400000 })]).due,
    360000,
  );
});
test("every sample URL resolves to a distinct prepared transcript", () => {
  assert.equal(new Set(samples.map((_, i) => demo(i).id)).size, samples.length);
  for (const [i, sample] of samples.entries()) {
    assert.equal(sampleIndex(String(i)), i);
    assert.ok(sample.rows[sample.focus].text.length > 0);
    assert.ok(sample.rows[sample.focus].actions.length > 0);
    const steps = demo(i).steps;
    assert.equal(current(steps).issues.length, i === 2 ? 1 : 0);
    assert.equal(current(steps).paid, 0);
    for (const s of steps) assert.equal(s.origin, "sample");
  }
  for (const id of [
    null,
    "",
    "-1",
    String(samples.length),
    "0a",
    "2.5",
    "00",
    " 3",
  ])
    assert.equal(sampleIndex(id), undefined);
});
test("flower chat doubles the quantity before pickup removes delivery", () => {
  const states = replay(demo(4).steps);
  assert.deepEqual(
    states.map((r) => r.total),
    [0, 110000, 210000, 200000],
  );
  assert.equal(states[3].method, "Pickup");
  assert.equal(states[3].lines[0].refs.qty, 2);
});
test("bookshop discount is applied once across the full order", () => {
  const r = current(demo(5).steps);
  assert.equal(r.subtotal, 70000);
  assert.equal(r.discount, 10000);
  assert.equal(r.refs.discount, 3);
  assert.equal(r.due, 60000);
});
test("shoe exchange keeps the quantity and records the new seller price", () => {
  const states = replay(demo(6).steps);
  assert.equal(states[1].lines[0].name, "Sneakers · 38");
  assert.equal(states[2].total, states[1].total);
  assert.equal(states[3].lines.length, 1);
  assert.equal(states[3].lines[0].qty, 1);
  assert.deepEqual(states[3].lines[0].refs, { qty: 0, name: 2, price: 3 });
});
test("cancelled lunch retains its evidence and removes the payable amount", () => {
  const states = replay(demo(7).steps);
  assert.equal(states[2].total, 42000);
  assert.equal(states[3].status, "Cancelled");
  assert.equal(states[3].refs.state, 3);
  assert.equal(states[3].due, 0);
});
test("separate samples with expected totals", () => {
  assert.deepEqual(
    samples.map((_, i) => current(demo(i).steps).total),
    [360000, 102000, 220000, 405000, 200000, 60000, 185000, 0],
  );
});
