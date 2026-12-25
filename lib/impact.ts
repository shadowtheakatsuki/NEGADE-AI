import type { RecordState } from "./engine";

// A preview is never used for invoices, payment verification or stock.
export function estimate(r: RecordState) {
  if (
    !r.lines.length ||
    r.state === "Cancelled" ||
    r.lines.some((l) => !l.price && !l.proposed)
  )
    return null;
  const goods = r.lines.reduce(
    (sum, l) => sum + l.qty * (l.price ?? l.proposed!.amount),
    0,
  );
  return goods < r.discount ? null : goods - r.discount + r.fee;
}

// Trace the most recent priced quantity change, even after a later transfer claim.
export function latestChange(history: RecordState[]) {
  for (let i = history.length - 1; i > 0; i--) {
    const before = history[i - 1],
      after = history[i];
    if (after.state === "Cancelled") break;
    const changed = after.lines.filter((l) => l.refs.qty === i);
    if (changed.length !== 1 || before.lines.length !== after.lines.length)
      continue;
    const line = changed[0],
      old = before.lines.find((l) => l.name === line.name);
    if (!old || line.qty === old.qty) continue;
    const a = estimate(before),
      b = estimate(after);
    if (a === null || b === null) continue;
    return {
      source: i,
      item: line.name,
      from: old.qty,
      to: line.qty,
      before: a,
      after: b,
      delta: b - a,
      estimate: [...before.lines, ...after.lines].some((l) => !!l.proposed),
    };
  }
  return null;
}
