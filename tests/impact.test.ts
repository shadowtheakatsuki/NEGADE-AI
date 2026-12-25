import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, current, replay } from "../lib/engine";
import { rules } from "../lib/rules";
import { estimate, latestChange } from "../lib/impact";
import { manual } from "../lib/samples";
const parseOrder = (text: string) => rules(parse(text));
const pitch = "Three bags at 800 birr each, please.\nሁለት ብቻ";
const price = "Customer: Three bags, please.\nSeller: 800 birr each.";
test("a customer quote gives a traceable estimate until explicitly approved", () => {
  const steps = parseOrder(pitch);
  const history = replay(steps);
  const r = history[1];
  assert.equal(r.total, 0);
  assert.equal(estimate(r), 160000);
  assert.equal(r.due, 0);
  assert.equal(r.issues[0]?.proposalFor, "Bag");
  assert.equal(r.issues[0]?.source, 0);
  assert.equal(r.lines[0].refs.qty, 1);
  assert.deepEqual(latestChange(history), {
    source: 1,
    item: "Bag",
    from: 3,
    to: 2,
    before: 240000,
    after: 160000,
    delta: -80000,
    estimate: true,
  });
  const ok = current([
    ...steps,
    manual("Approved", { type: "SET_UNIT_PRICE", item: "Bag", amount: 80000 }),
  ]);
  assert.equal(ok.total, 160000);
  assert.equal(ok.issues.length, 0);
  assert.equal(ok.lines[0].proposed, undefined);
});
test("adjacent quoted turns copied from the description", () => {
  const r = current(
    parseOrder("“Three bags at 800 birr each, please.” “ሁለት ብቻ”"),
  );
  assert.equal(estimate(r), 160000);
  assert.equal(r.lines.length, 1);
});
test("Amharic price proposals are also provisional", () => {
  const r = current(parseOrder("ሦስት ቦርሳ አንዱ 800 ብር\nሁለት ብቻ"));
  assert.equal(estimate(r), 160000);
  assert.equal(r.total, 0);
  assert.equal(r.issues.length, 1);
});
test("a later seller price replaces a buyer proposal", () => {
  const r = current(parseOrder(pitch + "\nSeller: 850 each"));
  assert.equal(r.total, 170000);
  assert.equal(r.issues.length, 0);
});
test("a second buyer quote cannot replace the seller price", () => {
  const r = current(parseOrder(price + "\n2 bags at 400 birr each"));
  assert.equal(r.total, 240000);
  assert.ok(r.issues.length);
});
for (const correction of [
  "Hulet ብቻ",
  "2 bicha",
  "2ብቻ",
  "ሁለት፡ብቻ።",
  "ሁለት ቦርሳ ብቻ",
  "Two only",
  "ሁለት ብቻ ይሁን",
]) {
  test("seller quote survives " + correction, () => {
    const hist = replay(
      parseOrder(price + "\n" + correction + "\nCustomer: I paid 1600 birr."),
    );
    const r = hist.at(-1)!;
    assert.equal(r.lines.length, 1);
    assert.equal(r.lines[0].qty, 2);
    assert.equal(r.total, 160000);
    assert.equal(r.issues.length, 0);
    assert.equal(latestChange(hist)?.delta, -80000);
    assert.equal(r.claimed, r.due);
    assert.equal(r.paid, 0);
  });
}
for (const hint of [
  "2 onli",
  "ሁለት ብጫ",
  "2 ብር ብቻ",
  "0 ብቻ",
  "ሁለት ብቻ?",
  "2 or 3?",
]) {
  test("no automatic edits on " + hint, () => {
    const r = current(parseOrder(price + "\n" + hint));
    assert.equal(r.lines.length, 1);
    assert.equal(r.total, 240000);
    assert.ok(r.issues.length);
  });
}
test("a named correction resolves a mixed-language basket", () => {
  const r = current(
    parseOrder("3 bags and a cap\nSeller: 800 per bag, cap 100\nሁለት ቦርሳ ብቻ"),
  );
  assert.equal(r.total, 170000);
  assert.equal(r.issues.length, 0);
});
test("cancelled orders suppress estimates and previous changes", () => {
  const h = replay(parseOrder(pitch + "\nCancel the whole order"));
  assert.equal(estimate(h.at(-1)!), null);
  assert.equal(latestChange(h), null);
});

import { reviseChat } from "../lib/rules";
for (const wording of [
  "ሁለትብቻ",
  "ሁለት ብቻ፣ እባክዎ።",
  "እባክዎን፣ ሁለት ብቻ",
  "2 ብቻ ነው",
  "ሁለት ብቻ እባክዎን",
]) {
  test("polite or compact correction " + wording, () => {
    const r = current(parseOrder(price + "\n" + wording));
    assert.deepEqual(
      [r.total, r.issues.length, r.lines.length],
      [160000, 0, 1],
    );
  });
}
test("a merchant's unit price survives editing an earlier quantity", () => {
  const edited = reviseChat(
    [
      ...parseOrder(price + "\nJust two"),
      manual("agreed price", {
        type: "SET_UNIT_PRICE",
        item: "Bag",
        amount: 72550,
      }),
    ],
    2,
    parse("Just one")[0],
  );
  assert.equal(current(edited).total, 72550);
  assert.equal(current(edited).lines[0].refs.price, 3);
  assert.equal(current(reviseChat(edited, 2)).total, 217650);
});
test("editing a quote requires a new approval but changing quantity preserves the price", () => {
  const s = parseOrder(pitch);
  const approved = [
    ...s,
    manual("quote", {
      type: "SET_UNIT_PRICE",
      item: "Bag",
      amount: 80000,
      approvedSource: s[0].id,
    }),
  ];
  assert.equal(
    current(reviseChat(approved, 1, parse("Just one")[0])).total,
    80000,
  );
  const amended = current(
    reviseChat(approved, 0, parse("3 bags at 900 birr each")[0]),
  );
  assert.equal(amended.due, 0);
  assert.equal(estimate(amended), 180000);
  assert.ok(amended.issues.some((i) => i.proposalFor === "Bag"));
});
test("same transfer in two languages is a review, not a second payment", () => {
  const order = parseOrder(price + "\nሁለት ብቻ\nI paid 1600 birr\n1600 ብር ልኬያለሁ");
  const r = current(order);
  assert.deepEqual(
    [r.total, r.claimed, r.paid, r.due, r.issues.length],
    [160000, 160000, 0, 160000, 1],
  );
  assert.equal(
    current([...order, manual("verified", { type: "VERIFY", amount: 160000 })])
      .due,
    0,
  );
});
test("a pending quote has no payable balance to compare to a transfer", () => {
  const r = current(parseOrder(pitch + "\nI paid 1600"));
  assert.equal(r.claimed, 160000);
  assert.equal(r.issues.length, 1);
  assert.equal(r.issues[0].proposalFor, "Bag");
});
test("verification locks edits and deletion of historical chat", () => {
  const s = [
    ...parseOrder(price),
    manual("bank checked", { type: "VERIFY", amount: 160000 }),
  ];
  assert.equal(reviseChat(s, 0), s);
  assert.equal(current(s).due, 80000);
});
test("unrelated names never redirect a financial change", () => {
  const s = [
    ...parseOrder(price),
    manual("manual price", {
      type: "SET_UNIT_PRICE",
      amount: 71000,
      item: "Bag",
    }),
  ];
  const r = current(reviseChat(s, 0, parse("3 bottles")[0]));
  assert.equal(r.total, 240000);
  assert.ok(r.issues.length);
});
