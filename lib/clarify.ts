export const maxChat = 8000;
export function supportedChat(text: string) {
  return (
    !!text.trim() &&
    text.length <= maxChat &&
    !/sk-[a-zA-Z0-9_-]{16,}/.test(text)
  );
}
type ChatItem = {
  name: string;
  quantity: number | null;
  unitPrice: number | null;
};
export type Analysis = {
  customer: string;
  items: ChatItem[];
  delivery: string;
  deliveryFee: number | null;
  adjustment: number | null;
  quotedTotal: number | null;
  reportedPaid: number | null;
  paymentNote: string;
  changes: string[];
  missing: string[];
  reply: string;
};

function short(x: unknown): x is string {
  return typeof x === "string" && x.length <= 700;
}
function money(x: unknown, signed = false) {
  return (
    x === null ||
    (typeof x === "number" &&
      Number.isFinite(x) &&
      (signed || x >= 0) &&
      Math.abs(x) <= 1e9 &&
      Math.abs(Math.round(x * 100) - x * 100) < 0.0001)
  );
}
function notes(x: unknown) {
  return Array.isArray(x) && x.length <= 30 && x.every(short);
}
export function checkAnalysis(data: unknown): Analysis | null {
  if (!data || typeof data !== "object") return null;
  const {
    customer,
    items,
    delivery,
    deliveryFee,
    adjustment,
    quotedTotal,
    reportedPaid,
    paymentNote,
    changes,
    missing,
    reply,
  } = data as Analysis;
  if (
    !short(customer) ||
    !short(delivery) ||
    !short(paymentNote) ||
    !short(reply) ||
    !reply.trim() ||
    !notes(changes) ||
    !notes(missing) ||
    !money(deliveryFee) ||
    !money(adjustment, true) ||
    !money(quotedTotal) ||
    !money(reportedPaid) ||
    !Array.isArray(items) ||
    items.length > 40 ||
    !items.every(
      (i) =>
        i &&
        short(i.name) &&
        i.name.trim() &&
        money(i.unitPrice) &&
        (i.quantity === null ||
          (Number.isInteger(i.quantity) &&
            i.quantity > 0 &&
            i.quantity <= 1000)),
    )
  )
    return null;
  return {
    customer,
    items: items.map(({ name, quantity, unitPrice }) => ({
      name,
      quantity,
      unitPrice,
    })),
    delivery,
    deliveryFee,
    adjustment,
    quotedTotal,
    reportedPaid,
    paymentNote,
    changes,
    missing,
    reply,
  };
}
// Calculate estimates in santim. Missing facts stay unknown, and a payment
// mentioned in chat never changes the merchant's ledger.
export function estimates(a: Analysis) {
  const cents = (n: number) => Math.round(n * 100);
  let subtotal: number | null = a.items.length ? 0 : null;
  for (const i of a.items) {
    if (i.quantity === null || i.unitPrice === null) {
      subtotal = null;
      break;
    }
    if (subtotal !== null) subtotal += i.quantity * cents(i.unitPrice);
  }
  const calculated =
    subtotal === null || a.deliveryFee === null || a.adjustment === null
      ? null
      : subtotal + cents(a.deliveryFee) + cents(a.adjustment);
  const quoted = a.quotedTotal === null ? null : cents(a.quotedTotal);
  const conflict =
    calculated !== null &&
    (calculated < 0 || (quoted !== null && quoted !== calculated));
  const total = conflict ? null : (calculated ?? quoted);
  const balance =
    total === null || a.reportedPaid === null
      ? null
      : total - cents(a.reportedPaid);
  return { subtotal, total, balance, conflict };
}
