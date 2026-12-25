"use client";
import { estimate, latestChange } from "@/lib/impact";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Minus,
  Plus,
  Trash2,
  ShieldCheck,
  Copy,
  AlertTriangle,
  Check,
  Truck,
} from "lucide-react";
import { useApp, OrderTotal } from "./ui";
import {
  Action,
  Order,
  minor,
  money,
  RecordState,
  Issue,
  norm,
} from "@/lib/engine";
export type Inspect = (index: number, value: string) => void;
function Clarification({
  count,
  lines,
}: {
  count: number;
  lines: RecordState["lines"];
}) {
  const { t, toast } = useApp();
  const [custom, setCustom] = useState<string | null>(null);
  const draft =
    t(
      "Which product should I set to " + count + "?",
      "የትኛውን ምርት ብዛት ወደ " + count + " ልቀይር?",
    ) +
    " " +
    lines.map((l) => l.name + " × " + l.qty).join(" · ");
  const reply = custom ?? draft;
  return (
    <div className="clarifyReply">
      <label>
        <small>
          {t("Edit the question before copying", "ከመቅዳትዎ በፊት ጥያቄውን ያርሙ")}
        </small>
        <textarea
          rows={3}
          value={reply}
          onChange={(e) => setCustom(e.target.value)}
        />
      </label>
      <div className="between wrap">
        <button
          className="link"
          disabled={!reply.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(reply);
              toast(t("Copied", "ተቀድቷል"));
            } catch {
              toast(
                t("Select and copy the question above.", "ጥያቄውን መርጠው ይቅዱ።"),
              );
            }
          }}
        >
          <Copy size={14} />
          {t("Copy question", "ጥያቄውን ቅዳ")}
        </button>
        {custom !== null && (
          <button className="link" onClick={() => setCustom(null)}>
            {t("Reset question", "ጥያቄውን መልስ")}
          </button>
        )}
      </div>
    </div>
  );
}
function Field({
  value,
  change,
  select,
  label,
  disabled = false,
}: {
  value: string;
  change: (v: string) => void;
  select?: () => void;
  label: string;
  disabled?: boolean;
}) {
  const [s, set] = useState(value);
  return (
    <input
      aria-label={label}
      disabled={disabled}
      onFocus={select}
      onClick={select}
      value={s}
      onChange={(e) => set(e.target.value)}
      onBlur={() => {
        if (s.trim() !== value) change(s.trim());
        set(value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") set(value);
      }}
    />
  );
}
export function OrderPanel({
  history,
  r,
  o,
  commit,
  inspect,
  rename,
  locked,
}: {
  history: RecordState[];
  r: RecordState;
  o: Order;
  commit: (label: string, ...a: Action[]) => void;
  inspect: Inspect;
  rename: (s: string) => void;
  locked: boolean;
}) {
  const { t, toast, label } = useApp(),
    [pay, set] = useState(""),
    [newItem, form] = useState(false),
    [custom, choose] = useState(""),
    [target, item] = useState(""),
    [qty, q] = useState("1");
  const preview = r.lines.some((l) => l.proposed) ? estimate(r) : null;
  const change = latestChange(history);
  const stopped = locked || r.state === "Cancelled";
  function bad() {
    toast(t("Check the name, price or quantity.", "ስም፣ ዋጋ ወይም ብዛት ያረጋግጡ።"));
  }
  function price(s: string) {
    const n = minor(s);
    return n >= 0 && n <= 1e9 ? n : NaN;
  }
  function resolve(issue: Issue, names: string[], count = issue.qty) {
    if (
      names.length &&
      (!count || count < 1 || count > 9999 || !Number.isInteger(count))
    )
      return bad();
    commit(
      (names.length ? names.join(", ") + " × " + count : "Reviewed") +
        " · #" +
        (issue.source + 1),
      ...names.map((item) => ({
        type: "UPDATE_QUANTITY" as const,
        item,
        qty: count,
      })),
      { type: "RESOLVE", resolve: issue.id },
    );
    choose("");
  }
  const msg =
    t("Please confirm your order", "እባክዎ ትዕዛዝዎን ያረጋግጡ") +
    " " +
    o.id +
    "\n" +
    r.lines
      .map(
        (l) =>
          l.qty +
          " × " +
          l.name +
          " · " +
          (l.price ? money(l.price * l.qty) : "?"),
      )
      .join("\n") +
    "\n" +
    (r.method === "Unspecified"
      ? ""
      : label(r.method) + (r.fee ? " · " + money(r.fee) + " ETB" : "") + "\n") +
    (r.discount
      ? t("Discount", "ቅናሽ") + " · " + money(r.discount) + " ETB\n"
      : "") +
    t("Total", "ድምር") +
    " " +
    money(r.total) +
    " ETB · " +
    t("Due", "ቀሪ") +
    " " +
    money(r.due) +
    " ETB" +
    (r.claimed
      ? "\n" +
        t("Payment awaiting verification", "ክፍያ አልተረጋገጠም") +
        " · " +
        money(r.claimed)
      : "");
  return (
    <div className="stack record">
      <div className="between">
        <b className="mono">#{o.id}</b>
        <strong className="mono accent">
          {preview !== null && <small>{t("Estimate", "ግምት")} </small>}
          <OrderTotal value={preview ?? r.total} /> ETB
        </strong>
        <span className="status" data-state={r.status}>
          {t(
            r.status,
            (
              {
                Draft: "ረቂቅ",
                Confirmed: "የተረጋገጠ",
                Fulfilled: "የተረከበ",
                Cancelled: "የተሰረዘ",
                "Needs review": "ይከልሱ",
              } as Record<string, string>
            )[r.status] || r.status,
          )}
        </span>
      </div>
      <label className="row">
        {t("Customer", "ደንበኛ")}
        <Field
          key={o.customer}
          disabled={locked}
          label="Customer name"
          value={o.customer}
          change={rename}
        />
      </label>
      {change && (
        <button
          className="deltaReceipt"
          onClick={() => inspect(change.source, change.item)}
        >
          <span>
            <small>
              {change.estimate
                ? t("Estimated change", "የግምት ለውጥ")
                : t("Order change", "የትዕዛዝ ለውጥ")}{" "}
              · #{change.source + 1}
            </small>
            <b>
              {change.item} · {change.from} → {change.to}
            </b>
          </span>
          <span>
            <small>
              {money(change.before)} → {money(change.after)}
            </small>
            <b>
              {change.delta > 0 ? "+" : ""}
              {money(change.delta)} ETB
            </b>
          </span>
          <q dir="auto">{o.steps[change.source].text}</q>
        </button>
      )}
      {r.issues.length > 0 && (
        <div className="review stack">
          <b className="row">
            <AlertTriangle size={16} />
            {t("Needs review", "ግምገማ ይፈልጋል")} · {r.issues.length}
          </b>
          {r.issues.map((a) => (
            <div key={a.id}>
              <button onClick={() => inspect(a.source, a.note)}>
                #{a.source + 1} ·{" "}
                {a.qty && a.note !== "Possible quantity correction"
                  ? t(a.note, "ብዛቱ ወደ " + a.qty + " የሚቀየረው የትኛው ምርት ነው?")
                  : label(a.note)}
                {a.unitPrice ? " · " + money(a.unitPrice) + " ETB" : ""}
              </button>
              {a.proposalFor && a.unitPrice && !stopped && (
                <div className="stack">
                  <small>
                    {t(
                      "Customer quote. Confirm the price or enter your own below.",
                      "የደንበኛው የዋጋ ጥቆማ። ዋጋውን ያረጋግጡ ወይም የራስዎን ያስገቡ።",
                    )}
                  </small>
                  <button
                    className="chip"
                    onClick={() =>
                      commit(
                        a.proposalFor +
                          " · " +
                          money(a.unitPrice!) +
                          " ETB · #" +
                          (a.source + 1),
                        {
                          type: "SET_UNIT_PRICE",
                          item: a.proposalFor,
                          approvedSource: o.steps[a.source].id,
                          amount: a.unitPrice,
                        },
                      )
                    }
                  >
                    {t("Approve price", "ዋጋውን ያጽድቁ")} · {a.proposalFor} ·{" "}
                    {money(a.unitPrice)} ETB
                  </button>
                </div>
              )}
              {a.qty && !stopped && r.lines.length > 0 && (
                <Clarification key={a.id} count={a.qty} lines={r.lines} />
              )}
              {!stopped && !a.id.startsWith("auto-") && (
                <div className="wrap">
                  {a.unitPrice &&
                    r.lines.map((l) => (
                      <button
                        className="chip"
                        key={l.name}
                        onClick={() => {
                          commit(
                            l.name +
                              " · " +
                              money(a.unitPrice!) +
                              " ETB · #" +
                              (a.source + 1),
                            {
                              type: "SET_UNIT_PRICE",
                              item: l.name,
                              amount: a.unitPrice,
                            },
                            { type: "RESOLVE", resolve: a.id },
                          );
                        }}
                      >
                        {l.name}
                      </button>
                    ))}
                  {a.qty &&
                    r.lines.map((l) => (
                      <button
                        key={l.name}
                        className="chip"
                        onClick={() => resolve(a, [l.name])}
                      >
                        {l.name}
                      </button>
                    ))}
                  {a.qty && r.lines.length > 1 && (
                    <button
                      className="chip"
                      onClick={() =>
                        resolve(
                          a,
                          r.lines.map((l) => l.name),
                        )
                      }
                    >
                      {t("Both / all", "ሁሉንም")}
                    </button>
                  )}
                  {!a.unitPrice && r.lines.length > 0 && (
                    <button
                      className="chip"
                      onClick={() => {
                        choose(a.id);
                        item(r.lines[0].name);
                      }}
                    >
                      {t("Set quantity", "ብዛት አስገባ")}
                    </button>
                  )}
                  <button onClick={() => resolve(a, [])}>
                    {t("Dismiss", "ዝጋ")}
                  </button>
                  {custom === a.id && (
                    <div className="row">
                      <select
                        aria-label="Product"
                        value={target}
                        onChange={(e) => item(e.target.value)}
                      >
                        {r.lines.map((l) => (
                          <option key={l.name}>{l.name}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        aria-label="Quantity"
                        value={qty}
                        min={1}
                        onChange={(e) => q(e.target.value)}
                      />
                      <button onClick={() => resolve(a, [target], +qty)}>
                        {t("Apply", "አስተካክል")}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="itemRow headings">
        <span>{t("Product / variant", "ምርት")}</span>
        <span>{t("Quantity", "ብዛት")}</span>
        <span>{t("Unit ETB", "ዋጋ")}</span>
      </div>
      <AnimatePresence initial={false}>
        {r.lines.map((l) => {
          function quantity(n: number) {
            if (n < 1 || n > 9999 || !Number.isInteger(n)) return bad();
            commit(l.name + " × " + n, {
              type: "UPDATE_QUANTITY",
              item: l.name,
              qty: n,
            });
          }
          return (
            <motion.div
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="itemRow"
              key={l.name}
            >
              <Field
                label={"Product " + l.name}
                value={l.name}
                disabled={stopped}
                select={() => inspect(l.refs.name, l.name)}
                change={(v) =>
                  v &&
                  v.length < 91 &&
                  !r.lines.some((x) => x !== l && norm(x.name) === norm(v))
                    ? commit(l.name + " → " + v, {
                        type: "CHANGE_VARIANT",
                        item: l.name,
                        variant: v,
                      })
                    : bad()
                }
              />
              <small className="phoneQty">{t("Quantity", "ብዛት")}</small>
              <small className="phonePrice">
                {t("Unit price · ETB", "የአንዱ ዋጋ · ብር")}
              </small>
              <div className="counter">
                <button
                  disabled={stopped || l.qty === 1}
                  aria-label={"Decrease " + l.name}
                  onClick={() => quantity(l.qty - 1)}
                >
                  <Minus />
                </button>
                <Field
                  key={l.qty}
                  label={"Quantity " + l.name}
                  disabled={stopped}
                  value={String(l.qty)}
                  select={() => inspect(l.refs.qty, l.qty + " × " + l.name)}
                  change={(v) => quantity(+v)}
                />
                <button
                  disabled={stopped}
                  aria-label={"Increase " + l.name}
                  onClick={() => quantity(l.qty + 1)}
                >
                  <Plus />
                </button>
              </div>
              <Field
                key={l.price}
                label={"Price " + l.name}
                disabled={stopped}
                value={l.price ? String(l.price / 100) : ""}
                select={() =>
                  inspect(l.refs.price, l.name + " · " + money(l.price || 0))
                }
                change={(v) =>
                  price(v) > 0
                    ? commit(l.name + " · " + v + " ETB", {
                        type: "SET_UNIT_PRICE",
                        item: l.name,
                        amount: price(v),
                      })
                    : bad()
                }
              />
              <button
                disabled={stopped}
                aria-label={"Remove " + l.name}
                onClick={() =>
                  commit("Removed " + l.name, {
                    type: "REMOVE_ITEM",
                    item: l.name,
                  })
                }
              >
                <Trash2 />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {!stopped && (
        <button className="link" onClick={() => form(!newItem)}>
          <Plus />
          {t("Add product", "ምርት ጨምር")}
        </button>
      )}
      {newItem && !stopped && (
        <form
          className="newItem"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget),
              name = String(d.get("name")).trim(),
              qty = Number(d.get("qty")),
              amount = price(String(d.get("price")));
            if (
              !name ||
              !(amount > 0) ||
              r.lines.some((l) => norm(l.name) === norm(name))
            )
              return bad();
            commit(qty + " × " + name + " · " + money(amount) + " ETB", {
              type: "ADD_ITEM",
              item: name,
              qty,
              amount,
            });
            form(false);
          }}
        >
          <input
            required
            name="name"
            placeholder={t("Name & colour", "ስምና ቀለም")}
            maxLength={90}
          />
          <input
            name="qty"
            type="number"
            required
            min={1}
            max={9999}
            defaultValue={1}
            aria-label="New quantity"
          />
          <input required name="price" inputMode="decimal" placeholder="ETB" />
          <button className="btn" aria-label="Save product">
            <Check />
          </button>
        </form>
      )}
      <div className="totals stack">
        <div className="between">
          {t("Subtotal", "ንዑስ ድምር")}
          <b>{r.lines.some((l) => !l.price) ? "—" : money(r.subtotal)}</b>
        </div>
        <div className="between">
          <button
            disabled={r.refs.discount < 0}
            onClick={() => inspect(r.refs.discount, money(r.discount))}
          >
            {t("Discount", "ቅናሽ")}
          </button>
          <Field
            key={"d" + r.discount}
            value={String(r.discount / 100)}
            label="Discount"
            disabled={stopped}
            select={() => inspect(r.refs.discount, money(r.discount))}
            change={(v) =>
              price(v) <= r.subtotal
                ? commit("Discount " + v, {
                    type: "APPLY_DISCOUNT",
                    amount: price(v),
                  })
                : bad()
            }
          />
        </div>
        <div className="between">
          <div className="row">
            <Truck size={16} />
            <select
              aria-label="Fulfilment"
              disabled={stopped}
              value={r.method}
              onChange={(e) =>
                commit(e.target.value, {
                  type:
                    e.target.value === "Pickup" ? "SET_PICKUP" : "SET_DELIVERY",
                  amount: 0,
                })
              }
            >
              <option disabled value="Unspecified">
                {t("Fulfilment", "አቅርቦት")}
              </option>
              <option value="Delivery">{t("Delivery", "ማድረሻ")}</option>
              <option value="Pickup">{t("Pickup", "በአካል")}</option>
            </select>
          </div>
          <Field
            value={String(r.fee / 100)}
            key={"fee" + r.fee}
            label="Delivery fee"
            disabled={stopped}
            select={() => inspect(r.refs.fee, r.method + " · " + money(r.fee))}
            change={(v) =>
              price(v) >= 0
                ? commit("Delivery " + v, {
                    type: "SET_DELIVERY",
                    amount: price(v),
                  })
                : bad()
            }
          />
        </div>
        <div className="between total">
          {preview !== null
            ? t("Estimated total", "የተገመተ ድምር")
            : t("Total", "ጠቅላላ")}
          <b className="mono">
            <OrderTotal value={preview ?? r.total} /> ETB
          </b>
        </div>
        <div className="between">
          {t("Confirmed payments", "የተረጋገጠ ክፍያ")}
          <button
            disabled={r.refs.paid < 0}
            onClick={() => inspect(r.refs.paid, money(r.paid))}
          >
            {money(r.paid)}
          </button>
        </div>
        {r.claimed > 0 && (
          <div className="notice">
            <button
              className="between"
              onClick={() => inspect(r.refs.claimed, money(r.claimed))}
            >
              {t("Unverified claim", "ያልተረጋገጠ")} <b>{money(r.claimed)}</b>
            </button>
            {t("Balance if verified", "ከተረጋገጠ ቀሪ")} ·{" "}
            {r.lines.some((l) => !l.price)
              ? "—"
              : money(Math.max(0, r.due - r.claimed)) + " ETB"}
          </div>
        )}
        <div className="between">
          {t("Balance due", "ቀሪ ክፍያ")}
          <b>
            {r.lines.some((l) => !l.price)
              ? t("Pending", "በመጠባበቅ ላይ")
              : money(r.due) + " ETB"}
          </b>
        </div>
      </div>
      {!stopped && !r.lines.some((l) => !l.price) && r.due > 0 && (
        <div className="row">
          <input
            placeholder={r.claimed ? String(r.claimed / 100) : "ETB"}
            aria-label="Payment amount"
            inputMode="decimal"
            value={pay}
            onChange={(e) => set(e.target.value)}
          />
          <button
            className="chip"
            onClick={() => {
              const n = pay ? price(pay) : r.claimed;
              if (!n || n > r.due)
                return toast("Enter a positive payment up to the balance.");
              if (
                confirm(
                  t(
                    "Have you independently verified receipt of ",
                    "በሂሳብዎ ውስጥ መግባቱን አረጋግጠዋል? ",
                  ) +
                    money(n) +
                    " ETB?",
                )
              ) {
                commit("Verified " + money(n) + " ETB", {
                  type: "VERIFY",
                  amount: n,
                });
                set("");
              }
            }}
          >
            <ShieldCheck />
            {t("Verify receipt", "ክፍያ አረጋግጥ")}
          </button>
        </div>
      )}
      {!stopped && (
        <div className="wrap">
          <button
            className="btn"
            disabled={
              !r.lines.length || !!r.issues.length || r.status === "Fulfilled"
            }
            onClick={() =>
              commit("Status", {
                type: "STATUS",
                note: r.state === "Confirmed" ? "Fulfilled" : "Confirmed",
              })
            }
          >
            {r.state === "Confirmed"
              ? t("Mark fulfilled", "ተረክቧል")
              : t("Confirm order", "ትዕዛዝ አረጋግጥ")}
          </button>
          <button
            className="danger"
            onClick={() => {
              if (confirm(t("Cancel this order?", "ይህ ትዕዛዝ ይሰረዝ?")))
                commit("Cancelled", { type: "CANCEL_ORDER" });
            }}
          >
            {t("Cancel order", "ትዕዛዝ ሰርዝ")}
          </button>
        </div>
      )}
      {!!r.lines.length &&
        !r.issues.length &&
        !locked &&
        r.state !== "Cancelled" && (
          <details>
            <summary>{t("Customer confirmation", "የደንበኛ ማረጋገጫ")}</summary>
            <pre>{msg}</pre>
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(msg)
                  .then(() => toast("Copied ✓"))
                  .catch(() => toast("Select and copy the text manually."))
              }
            >
              <Copy />
              {t("Copy for Telegram", "ለቴሌግራም ቅዳ")}
            </button>
          </details>
        )}
    </div>
  );
}
