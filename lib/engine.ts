import { z } from "zod";
export const types = [
  "ADD_ITEM",
  "UPDATE_QUANTITY",
  "REMOVE_ITEM",
  "CHANGE_VARIANT",
  "SET_UNIT_PRICE",
  "APPLY_DISCOUNT",
  "SET_DELIVERY",
  "SET_PICKUP",
  "REPORT_PAYMENT",
  "CANCEL_ORDER",
  "ADD_NOTE",
  "REQUEST_CLARIFICATION",
] as const;
export const input = z
  .object({
    id: z.string().regex(/^[\w-]{1,60}$/),
    role: z.enum(["Customer", "Seller", "Unknown"]),
    text: z.string().trim().min(1).max(1500),
  })
  .strict();
export const messages = z
  .array(input)
  .min(1)
  .max(60)
  .refine(
    (a) =>
      new Set(a.map((m) => m.id)).size === a.length &&
      a.reduce((n, m) => n + m.text.length, 0) <= 16000,
  );
export const proposal = z
  .object({
    source: z.string().max(60),
    type: z.enum(types),
    item: z.string().trim().max(90).optional(),
    variant: z.string().trim().max(90).optional(),
    qty: z.number().int().min(1).max(9999).optional(),
    amount: z.number().int().min(0).max(1000000000).optional(),
    note: z.string().max(300).optional(),
    uncertain: z.boolean().optional(),
  })
  .strict();
export const output = z.object({ events: z.array(proposal).max(160) }).strict();
export type Message = z.infer<typeof input>;
export type Action = Omit<z.infer<typeof proposal>, "source" | "type"> & {
  type: (typeof types)[number] | "VERIFY" | "RESOLVE" | "STATUS";
  resolve?: string;
  approvedSource?: string;
};
export type Step = {
  id: string;
  text: string;
  role: Message["role"] | "Merchant";
  time: string;
  actions: Action[];
  origin: "sample" | "manual" | "gemini" | "pending" | "local";
};
export type Order = {
  id: string;
  date: string;
  customer: string;
  steps: Step[];
  sample?: number;
  deducted?: boolean;
};
export type Line = {
  name: string;
  qty: number;
  price: number | null;
  proposed?: { amount: number; source: number };
  refs: { name: number; qty: number; price: number };
};
export type Issue = {
  id: string;
  source: number;
  note: string;
  qty?: number;
  unitPrice?: number;
  proposalFor?: string;
};
export const money = (n: number) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: n % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export const minor = (s: string) =>
  /^\d{1,8}(\.\d{1,2})?$/.test(s.trim()) ? Math.round(Number(s) * 100) : NaN;
export const uid = () => crypto.randomUUID().slice(0, 12);
export const now = () =>
  new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export function empty() {
  return {
    lines: [] as Line[],
    fee: 0,
    discount: 0,
    paid: 0,
    claimed: 0,
    method: "Unspecified",
    state: "Draft",
    issues: [] as Issue[],
    notes: [] as string[],
    refs: { fee: -1, discount: -1, paid: -1, claimed: -1, state: -1 },
    changes: [] as string[],
    subtotal: 0,
    total: 0,
    due: 0,
    status: "Draft",
  };
}
export type RecordState = ReturnType<typeof empty>;
export function replay(
  steps: Step[],
  prepare?: (message: Step, before: Readonly<RecordState>) => Step,
) {
  const r = empty(),
    ids = new Set<string>(),
    seen = new Set<string>(),
    claimedAmounts = new Set<number>();
  return steps.map((raw, i) => {
    const s = prepare ? prepare(raw, r) : raw;
    r.changes = [];
    const manual = s.origin === "manual" && s.role === "Merchant";
    function flag(note: string, qty?: number, unitPrice?: number) {
      r.issues.push({
        source: i,
        id: s.id + "-" + r.issues.length,
        note,
        qty,
        unitPrice,
      });
      r.changes.push(note);
    }
    if (ids.has(s.id)) {
      r.changes.push("Duplicate ignored");
      return structuredClone(r);
    }
    ids.add(s.id);
    if (s.origin === "pending") flag("Analyse or review this message");
    const signature =
      s.role +
      ":" +
      norm(s.text.replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/[.!።]+$/, ""));
    if (
      !manual &&
      seen.has(signature) &&
      (s.actions.some((a) =>
        [
          "ADD_ITEM",
          "REPORT_PAYMENT",
          "CHANGE_VARIANT",
          "REMOVE_ITEM",
        ].includes(a.type),
      ) ||
        /\b(?:add|more|remove|drop|cancel)\b|ቀንስ|ጨምር|ሰርዝ/i.test(s.text))
    )
      flag("Repeated message • check for duplicates");
    else
      for (const [j, a] of s.actions.entries()) {
        const { type, item = "", qty: q, amount: n, variant: v } = a;
        if (
          s.actions.findIndex(
            (b) => JSON.stringify(b) === JSON.stringify(a),
          ) !== j
        )
          continue;
        const line = r.lines.find((l) => norm(l.name) === norm(item));
        const say = (t: string) => r.changes.push(t);
        if (a.uncertain || type === "REQUEST_CLARIFICATION") {
          const unitPrice =
            s.origin === "local" &&
            s.role === "Seller" &&
            n &&
            Number.isSafeInteger(n) &&
            n > 0 &&
            n <= 1e9
              ? n
              : undefined;
          flag(a.note || "Check this instruction", q, unitPrice);
          continue;
        }
        if (type === "RESOLVE" && manual) {
          r.issues = r.issues.filter((x) => x.id !== a.resolve);
          say("Review resolved");
          continue;
        }
        if (
          type === "STATUS" &&
          manual &&
          ["Draft", "Confirmed", "Fulfilled"].includes(a.note || "")
        ) {
          r.state = a.note!;
          r.refs.state = i;
          say(r.state);
          continue;
        }
        if (type === "ADD_NOTE") {
          r.notes.push(a.note || s.text);
          say("Note added");
          continue;
        }
        if (r.state === "Cancelled") {
          flag("Order cancelled • start a new order");
          continue;
        }
        if (
          (n !== undefined && (!Number.isSafeInteger(n) || n < 0 || n > 1e9)) ||
          (q !== undefined && (!Number.isInteger(q) || q < 1 || q > 9999))
        ) {
          flag("Check amount or quantity");
          continue;
        }
        if (
          !manual &&
          s.role !== "Seller" &&
          (type === "SET_UNIT_PRICE" ||
            type === "APPLY_DISCOUNT" ||
            (type === "SET_DELIVERY" && n !== undefined))
        ) {
          flag(
            "Approve proposed amount" +
              (n === undefined ? "" : " · " + money(n) + " ETB"),
          );
          continue;
        }
        if (!manual && s.role === "Unknown") {
          flag("Identify the sender");
          continue;
        }
        if (
          !["VERIFY", "REPORT_PAYMENT"].includes(type) &&
          r.state !== "Draft"
        ) {
          r.state = "Draft";
          r.refs.state = i;
        }
        switch (type) {
          case "ADD_ITEM":
            if (!item.trim() || !q || line || r.lines.length >= 100) {
              flag("Check product name, quantity or duplicate");
              break;
            }
            const price = manual || s.role === "Seller" ? n : undefined;
            const proposed =
              s.origin === "local" && s.role === "Customer" && n && n > 0
                ? { amount: n, source: i }
                : undefined;
            if (n !== undefined && price === undefined && !proposed)
              flag("Review proposed price · " + money(n) + " ETB");
            r.lines.push({
              name: item,
              qty: q,
              price: price ?? null,
              ...(proposed ? { proposed } : {}),
              refs: { name: i, qty: i, price: price === undefined ? -1 : i },
            });
            say("Added " + q + " × " + item);
            break;
          case "REMOVE_ITEM":
            if (!line) {
              flag("Which item should be removed?");
              break;
            }
            r.lines.splice(r.lines.indexOf(line), 1);
            say("Removed " + item);
            break;
          case "CHANGE_VARIANT":
            if (
              !line ||
              !v?.trim() ||
              norm(v) === norm(line.name) ||
              (q &&
                (q > line.qty || (q < line.qty && r.lines.length >= 100))) ||
              r.lines.some((l) => l !== line && norm(l.name) === norm(v))
            ) {
              flag("Check replacement product");
              break;
            }
            if (q && q < line.qty) {
              line.qty -= q;
              line.refs.qty = i;
              r.lines.push({
                ...line,
                name: v,
                qty: q,
                refs: { ...line.refs, name: i, qty: i },
              });
            } else {
              line.name = v;
              line.refs.name = i;
            }
            say(item + " → " + v);
            break;
          case "UPDATE_QUANTITY":
            if (!line || !q) {
              flag(
                "Which item should have a quantity of " + (q || "?") + "?",
                q,
              );
              break;
            }
            line.qty = q;
            line.refs.qty = i;
            say(item + " × " + q);
            break;
          case "SET_UNIT_PRICE":
            if (
              a.approvedSource &&
              (!manual ||
                !line?.proposed ||
                steps[line.proposed.source]?.id !== a.approvedSource ||
                line.proposed.amount !== n)
            ) {
              flag("Recheck earlier approval after editing");
              break;
            }
            if (!line || !n) {
              flag("Check product and unit price");
              break;
            }
            line.price = n;
            delete line.proposed;
            line.refs.price = i;
            say(item + " · " + money(n) + " ETB each");
            break;
          case "SET_DELIVERY":
          case "SET_PICKUP":
            r.method = type === "SET_PICKUP" ? "Pickup" : "Delivery";
            r.fee = type === "SET_PICKUP" ? 0 : (n ?? r.fee);
            r.refs.fee = i;
            if (type === "SET_DELIVERY" && n === undefined)
              flag("Check delivery fee");
            say(r.method + " · " + money(r.fee) + " ETB");
            break;
          case "APPLY_DISCOUNT":
            if (n === undefined) {
              flag("Check discount");
              break;
            }
            r.discount = n;
            r.refs.discount = i;
            say("Discount · " + money(n) + " ETB");
            break;
          case "REPORT_PAYMENT":
            if (!n) {
              flag("Check payment amount");
              break;
            }
            // The same transfer often appears in different words or languages.
            // A merchant can verify distinct instalments against the balance.
            if (claimedAmounts.has(n)) {
              flag("Repeated payment amount • verify separately");
              break;
            }
            claimedAmounts.add(n);
            r.claimed += n;
            r.refs.claimed = i;
            say("Reported " + money(n) + " ETB · verify receipt");
            break;
          case "VERIFY":
            if (!manual || !n || n > r.due) {
              flag("Check payment against balance");
              break;
            }
            r.paid += n;
            r.claimed = Math.max(0, r.claimed - n);
            r.refs.paid = i;
            say("Confirmed " + money(n) + " ETB");
            break;
          case "CANCEL_ORDER":
            r.state = "Cancelled";
            r.refs.state = i;
            say("Order cancelled");
            break;
        }
      }
    seen.add(signature);
    r.subtotal = r.lines.reduce((t, l) => t + l.qty * (l.price ?? 0), 0);
    r.total =
      r.state === "Cancelled" || !r.lines.length
        ? 0
        : Math.max(0, r.subtotal - r.discount) + r.fee;
    r.due = Math.max(0, r.total - r.paid);
    const snapshot = structuredClone(r);
    const review = (note: string, source: number) =>
      snapshot.issues.push({ note, source, id: "auto-" + note });
    if (r.state !== "Cancelled") {
      for (const l of r.lines) {
        if (l.proposed)
          snapshot.issues.push({
            id: "auto-proposal-" + l.name,
            source: l.proposed.source,
            note: "Confirm customer price",
            proposalFor: l.name,
            unitPrice: l.proposed.amount,
          });
        else if (!l.price) review("Missing price · " + l.name, l.refs.name);
      }
      if (r.discount > r.subtotal)
        review("Discount exceeds subtotal", r.refs.discount);
      if (!r.lines.length) review("Add a product", i);
      if (r.claimed > r.due && r.lines.every((l) => l.price))
        review("Reported amount exceeds balance", r.refs.claimed);
    }
    if (r.paid > r.total)
      review(
        "Review refund · " + money(r.paid - r.total) + " ETB",
        r.refs.paid,
      );
    snapshot.status =
      r.state === "Cancelled"
        ? r.state
        : snapshot.issues.length
          ? "Needs review"
          : r.state;
    return snapshot;
  });
}
export const current = (s: Step[]) => replay(s).at(-1) ?? empty();
export function attach(steps: Step[], data: z.infer<typeof output>) {
  const { events } = output.parse(data);
  if (
    events.some(
      (e) => !steps.some((s) => s.id === e.source && s.role !== "Merchant"),
    )
  )
    throw Error("Unknown message");
  return steps.map((s) => {
    if (s.role === "Merchant") return s;
    const actions: Action[] = events
      .filter((e) => e.source === s.id)
      .map(({ source, ...a }) => {
        // Trust only visible numeric evidence for money. Unsupported expressions require review.
        if (a.amount !== undefined) {
          const visible =
            s.text.replace(/,(?=\d{3}\b)/g, "").match(/\d+(?:\.\d+)?/g) || [];
          if (!visible.some((value) => minor(value) === a.amount))
            return {
              type: "REQUEST_CLARIFICATION",
              note: "Check amount against message " + source,
            };
        }
        if (a.type === "ADD_ITEM" && !a.item?.trim())
          return {
            type: "REQUEST_CLARIFICATION",
            note: "Missing product name",
          };
        return a;
      });
    return {
      ...s,
      origin: "gemini" as const,
      actions: actions.length
        ? actions
        : [
            {
              type: "REQUEST_CLARIFICATION" as const,
              note: "No extraction • check message",
            },
          ],
    };
  });
}
export function parse(text: string): Step[] {
  return (
    text
      .trim()
      // Adjacent quoted turns are common when copying a bilingual example.
      .replace(/([”"])[ \t]+(?=[“"])/g, "$1\n")
      .split(/\r?\n/)
      .filter((t) => t.trim())
      .map((t) => {
        const line = t.trim().replace(/^[\u200e\u200f]+/, "");
        const stamp = line.match(
          /^\[?(?:\d{1,4}[/-]\d{1,2}[/-]\d{1,4},?\s+)?(\d{1,2}:\d\d(?::\d\d)?(?:\s?[ap]m)?)\]?\s*(?:-\s*)?/i,
        );
        const body = line.slice(stamp?.[0].length ?? 0);
        const match = body.match(
          /^(customer|buyer|seller|merchant|ሻጭ|ገዢ|ገዥ|ደንበኛ|unknown|\?)\s*[:፡፦]\s*/i,
        );
        return {
          id: uid(),
          role: !match
            ? "Customer"
            : /seller|merchant|ሻጭ/i.test(match[1])
              ? "Seller"
              : /unknown|\?/.test(match[1].toLowerCase())
                ? "Unknown"
                : "Customer",
          text: body.slice(match?.[0].length || 0).trim(),
          origin: "pending",
          time: stamp?.[1] ?? now(),
          actions: [],
        };
      })
  );
}
export function mask(s: string) {
  return s
    .replace(/(?:\+?\d[\s().-]*){9,18}/g, "[private] ")
    .replace(/(account|acct|ሂሳብ)\s*[:#-]?\s*\w+/gi, "[account]");
}
