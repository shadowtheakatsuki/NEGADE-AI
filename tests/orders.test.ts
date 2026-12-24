import { test } from "node:test";
import assert from "node:assert/strict";
import { dataset, shape } from "../lib/dataset";
import { current, parse, replay } from "../lib/engine";
import { demo, samples, manual } from "../lib/samples";
import { rules } from "../lib/rules";
const order = (chat: string) => current(rules(parse(chat)));
for (const [i, c] of dataset.entries()) {
  test("parse raw conversation " + (i + 1) + " · " + c.group, () => {
    assert.deepEqual(shape(order(c.chat)), c.expected);
  });
}
for (const [i, sample] of samples.entries()) {
  test("raw demo matches each stage of " + sample.store, () => {
    const steps = demo(i).steps;
    const rows = rules(
      parse(steps.map((s) => s.role + ": " + s.text).join("\n")),
    );
    assert.deepEqual(replay(rows).map(shape), replay(steps).map(shape));
    assert.equal(current(rows).paid, 0);
  });
}
test("Amharic script, timestamps and a split preserve seller evidence", () => {
  const rows = rules(
    parse(
      "[24/12/26, 10:21] ደንበኛ፡ ሦስት ጥቁር ሸሚዝ እፈልጋለሁ\n10:22 - ሻጭ፡ አንዱ 1,200.50 ብር።\nገዢ: አንዱን ነጭ አድርገው።",
    ),
  );
  const r = current(rows);
  assert.equal(rows[1].time, "10:22");
  assert.deepEqual(shape(r).lines, [
    ["ጥቁር ሸሚዝ", 2, 120050],
    ["ነጭ ሸሚዝ", 1, 120050],
  ]);
  assert.deepEqual(r.lines[1].refs, { name: 2, price: 1, qty: 2 });
  assert.equal(r.total, 360150);
  assert.equal(r.issues.length, 0);
});
test("the narrated example supports punctuation and a quoted price", () => {
  const r = order(
    "Three black hoodies.\nSeller: ETB 1,200 each.\nActually, make one white.",
  );
  assert.deepEqual(shape(r).lines, [
    ["Black hoodie", 2, 120000],
    ["White hoodie", 1, 120000],
  ]);
  assert.equal(r.total, 360000);
});
test("a specific cancellation affects only its named line", () => {
  const r = order(
    "two tees and a red cap\nSeller: 600 per tee, cap 300\nCancel the red one.",
  );
  assert.deepEqual(shape(r).lines, [["Tee", 2, 60000]]);
  assert.equal(r.issues.length, 0);
});
test("partial cancellation, repeated message and incremental update", () => {
  const r = order(
    "4 shirts\nSeller: 250 each\nRemove one\nRemove one.\nAdd two more",
  );
  assert.equal(r.lines[0].qty, 5);
  assert.equal(r.total, 125000);
  assert.match(r.issues[0].note, /Repeated/);
});
test("review over-removal and an unknown target", () => {
  for (const request of [
    "Cancel the shoes",
    "Remove four",
    "አራት ቀንስ",
    "Cancel it?",
    "Do not cancel my order",
    "Cancel my order if it is late",
    "change to blue or red",
    "Actually 0 shirts",
    "Remove the red one",
  ]) {
    const r = order("two shirts\nSeller: 900 each\n" + request);
    assert.equal(r.total, 180000, request);
    assert.equal(r.status, "Needs review", request);
  }
});
test("questions and unclear quotes cannot establish or overwrite a price", () => {
  for (const msg of [
    "Seller: total 300",
    "Seller: 10.123 each",
    "Seller: 50,50",
    "Seller: 200 or 300",
    "Seller: -50 each",
    "Seller: 500?",
    "Seller: 100 each, 300 each",
    "Customer: 200 birr each",
    "?: 300",
  ]) {
    const r = order("2 hats\nSeller: 400 each\n" + msg);
    assert.equal(r.total, 80000, msg);
    assert.equal(r.issues.length, 1, msg);
  }
});
test("no guessing a price across multiple products, even when one already has a price", () => {
  const r = order("2 bags and 1 hat\nSeller: 600 per bag\nSeller: 300 each");
  assert.equal(r.lines[1].price, null);
  assert.equal(r.status, "Needs review");
});
test("unconfirmed claims stay separate, and duplicates cannot credit a balance", () => {
  const steps = rules(
    parse(
      "2 bags\nSeller: 600 birr each\nI paid 1,000 via telebirr\nI paid 1000 via telebirr.",
    ),
  );
  const r = current(steps);
  assert.equal(r.claimed, 100000);
  assert.equal(r.paid, 0);
  assert.equal(r.due, 120000);
  assert.ok(r.issues.length);
  const confirmed = current([
    ...steps,
    manual("verified", { type: "VERIFY", amount: 100000 }),
  ]);
  assert.equal(confirmed.due, 20000);
});
test("a single choice resolves a quantity without overriding manual changes", () => {
  const steps = rules(
    parse("2 pens and 4 books\nSeller: 10 per pen, book 60\nMake it three"),
  );
  const issue = current(steps).issues[0];
  const resolved = manual(
    "3 pens",
    { type: "UPDATE_QUANTITY", qty: issue.qty, item: "Pen" },
    { type: "RESOLVE", resolve: issue.id },
  );
  const r = current(rules([...steps, resolved, ...parse("Remove one book")]));
  assert.deepEqual(shape(r).lines, [
    ["Pen", 3, 1000],
    ["Book", 3, 6000],
  ]);
  assert.equal(r.issues.length, 0);
});
test("pickup clears delivery, and removing the last item leaves no fee due", () => {
  const chat = "one cake\nSeller: 400 plus 50 delivery";
  assert.equal(order(chat + "\nI will pick it up").total, 40000);
  assert.equal(order(chat + "\nCancel the cake").due, 0);
});
test("a seller's quote cannot be replaced by a buyer discount or fee", () => {
  const r = order(
    "two notebooks\nSeller: 200 each, delivery 100\n50 birr off\nDelivery 10 birr",
  );
  assert.equal(r.total, 50000);
  assert.equal(r.issues.length, 2);
});
test("multiple meanings of the same word cannot silently set a price", () => {
  const r = order(
    "2 cupcakes and a honey cake\nSeller: 100 per cupcake, 400 per cake",
  );
  assert.equal(r.total, 60000);
  assert.equal(r.issues.length, 0);
});

test("a unit price with two possible products waits for a seller decision", () => {
  const quoted = rules(
    parse("2 shirts and a bag\nSeller: 250 each, delivery 60"),
  );
  const r = current(quoted);
  const choice = r.issues[0];
  assert.equal(choice.unitPrice, 25000);
  assert.equal(r.subtotal, 0);
  assert.equal(r.fee, 6000);
  const selected = current([
    ...quoted,
    manual(
      "shirt price",
      { type: "SET_UNIT_PRICE", item: "Shirt", amount: choice.unitPrice },
      { type: "RESOLVE", resolve: choice.id },
    ),
  ]);
  assert.equal(selected.lines[0].price, 25000);
  assert.equal(selected.lines[1].price, null);
  assert.equal(selected.issues.length, 1);
  assert.ok(
    !order("1 hat and a bag\nCustomer: 300 each").issues.some(
      (i) => i.unitPrice,
    ),
  );
});
test("a singular cancellation removes just one from a matching colour", () => {
  const r = order(
    "3 red caps and two black shirts\nSeller: 50 per cap, shirt 150\nRemove the red one.",
  );
  assert.deepEqual(shape(r).lines, [
    ["Red cap", 2, 5000],
    ["Black shirt", 2, 15000],
  ]);
  assert.equal(r.total, 40000);
});
