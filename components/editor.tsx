"use client";
import { useState, useEffect, useRef } from "react";
import {
  Pencil,
  Trash2,
  History,
  Redo2,
  Undo2,
  ScanText,
  ClipboardPaste,
  ImagePlus,
  Send,
  Play,
  MessageSquare,
  ShieldCheck,
  Plus,
  Minus,
  Truck,
  Coins,
  CheckCheck,
  HelpCircle,
  X,
  ArrowRight,
  GitCompare,
  GripVertical,
  Package,
  Replace,
  OctagonX,
} from "lucide-react";
import { motion } from "motion/react";
import {
  Action,
  Step,
  Order,
  RecordState,
  money,
  replay,
  empty,
  attach,
  mask,
  parse,
} from "@/lib/engine";
import { manual, local, samples } from "@/lib/samples";
import { rules } from "@/lib/rules";
import { OrderPanel } from "./order";
import { Invoice, Settings } from "./invoice";
import { Upload } from "./upload";
import { usePlayer, useApp, Count, Modal, request } from "./ui";
const icons = {
  ADD_ITEM: Plus,
  UPDATE_QUANTITY: Package,
  REMOVE_ITEM: Minus,
  SET_UNIT_PRICE: Coins,
  CHANGE_VARIANT: Replace,
  APPLY_DISCOUNT: Coins,
  SET_DELIVERY: Truck,
  SET_PICKUP: Truck,
  REPORT_PAYMENT: Coins,
  VERIFY: ShieldCheck,
  REQUEST_CLARIFICATION: HelpCircle,
  RESOLVE: CheckCheck,
  ADD_NOTE: MessageSquare,
  STATUS: CheckCheck,
  CANCEL_ORDER: OctagonX,
};
function difference(a: RecordState, b: RecordState) {
  return [...new Set([...a.lines, ...b.lines].map((l) => l.name))]
    .flatMap((n) => {
      const x = a.lines.find((l) => l.name === n),
        y = b.lines.find((l) => l.name === n);
      return x?.qty === y?.qty && x?.price === y?.price
        ? []
        : [
            n +
              " · " +
              (x ? x.qty + " × " + money(x.price ?? 0) : "—") +
              " → " +
              (y ? y.qty + " × " + money(y.price ?? 0) : "—"),
          ];
    })
    .concat(
      (["fee", "paid", "claimed", "discount", "total"] as const)
        .filter((k) => a[k] !== b[k])
        .map((k) => k + " · " + money(a[k]) + " → " + money(b[k]) + " ETB"),
      a.method !== b.method ? [a.method + " → " + b.method] : [],
      ["Δ " + money(b.total - a.total) + " ETB"],
    );
}
export default function Editor({
  o,
  save,
  sample,
  start,
  settings,
  pick,
}: {
  o: Order;
  save: (o: Order) => void;
  sample: () => void;
  start: string;
  settings: Settings;
  pick: (n: number) => void;
}) {
  const { t, toast, available, label } = useApp(),
    n = o.steps.length,
    last = Math.max(0, n - 1);
  const { i, jump, controls, seek } = usePlayer(n, last);
  const [previous, undoStack] = useState<Order[]>([]),
    [next, redoStack] = useState<Order[]>([]),
    [tab, view] = useState(start === "invoice" ? 1 : 0),
    [side, switchSide] = useState(start === "invoice" ? 1 : 0);
  const [dialog, open] = useState(start === "paste" ? "paste" : ""),
    [text, type] = useState(""),
    [bulk, paste] = useState(""),
    [edit, change] = useState(-1),
    [seller, role] = useState(false),
    [evidence, mark] = useState<{ source: number; value: string }>(),
    [safe, privacy] = useState(true),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [file, upload] = useState<File>(),
    [width, resize] = useState(48),
    [compare, against] = useState(-1),
    [tour, guide] = useState(-1);
  const root = useRef<HTMLDivElement>(null),
    hist = replay(o.steps),
    r = hist[i] || empty(),
    s = o.steps[i],
    locked = i !== last || !!o.deducted;
  const selected = evidence?.source ?? i;
  const [peek, preview] = useState<number>();
  const moment = hist[peek ?? i] ?? r;
  const inspecting = moment !== r;
  const titles = [
    t("Order", "ትዕዛዝ"),
    t("Invoice", "ደረሰኝ"),
    t("Insights", "ማስተዋል"),
    t("History", "ታሪክ"),
  ];
  const tourText = [
    t("Paste chats or upload screenshots here.", "ውይይት ወይም ምስል ያስገቡ።"),
    t("Each message rebuilds the order.", "እያንዳንዱ መልእክት ትዕዛዙን ይቀይራል።"),
    t("Scrub the timeline to revisit a change.", "የጊዜ መስመሩን ያንቀሳቅሱ።"),
    t("Select a value to see its exact source.", "ምንጩን ለማየት ዋጋውን ይንኩ።"),
    t("Review, print or download the invoice.", "ደረሰኝ ያትሙ ወይም ያውርዱ።"),
    t(
      "Try the electronics sample to resolve “Make it four.”",
      "በኤሌክትሮኒክስ ምሳሌ ግልጽ ያልሆነ ጥያቄ ይፍቱ።",
    ),
  ];
  function inspect(source: number, value: string) {
    if (source < 0) return;
    mark({ source, value });
  }
  function apply(a: Order) {
    undoStack([...previous.slice(-24), o]);
    redoStack([]);
    save(a);
    seek(Math.max(0, a.steps.length - 1));
    mark(undefined);
    against(-1);
  }
  function commit(label: string, ...actions: Action[]) {
    if (!locked)
      apply({ ...o, steps: [...o.steps, manual(label, ...actions)] });
  }
  function restore(redo = false) {
    const stack = redo ? next : previous,
      x = stack.at(-1);
    if (!x || o.deducted) return;
    if (redo) {
      redoStack(next.slice(0, -1));
      undoStack([...previous, o]);
    } else {
      undoStack(previous.slice(0, -1));
      redoStack([...next, o]);
    }
    save(x);
    seek(Math.max(0, x.steps.length - 1));
    mark(undefined);
    against(-1);
  }
  function launch(cmd: string) {
    if (o.deducted)
      return toast("Stock already applied. This record is locked.");
    fail("");
    change(-1);
    if (cmd === "paste") paste("");
    if (cmd === "upload") upload(undefined);
    open(cmd);
  }
  useEffect(() => {
    mark(undefined);
  }, [i]);
  useEffect(() => {
    const el = document.getElementById("msg" + selected);
    const align = () => {
      if (el?.parentElement)
        el.parentElement.scrollTop =
          el.offsetTop - (el.parentElement.clientHeight - el.clientHeight) / 2;
    };
    align();
    const observer = new ResizeObserver(align);
    if (el?.parentElement) observer.observe(el.parentElement);
    const event = document.getElementById("event" + i);
    if (event) event.parentElement!.scrollLeft = event.offsetLeft - 75;
    return () => observer.disconnect();
  }, [i, selected, n, side]);
  useEffect(() => {
    function command(e: Event) {
      launch((e as CustomEvent).detail);
    }
    function keyboard(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        launch("analyse");
        return;
      }
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if ((e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key)) {
        e.preventDefault();
        restore(e.shiftKey || e.key === "y");
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        jump(i + (e.key === "ArrowRight" ? 1 : -1));
      if (e.key === "Escape") {
        mark(undefined);
        guide(-1);
      }
    }
    function image(e: ClipboardEvent) {
      const f = e.clipboardData?.files[0];
      if (f && !dialog) {
        launch("upload");
        upload(f);
      }
    }
    window.addEventListener("command", command);
    window.addEventListener("keydown", keyboard);
    window.addEventListener("paste", image);
    return () => {
      window.removeEventListener("command", command);
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("paste", image);
    };
  });
  useEffect(() => {
    if (tour < 0) return;
    view(tour === 4 ? 1 : 0);
    switchSide(tour ? 1 : 0);
    jump(tour === 2 ? Math.floor(last / 2) : last);
    if (tour === 3 && r.lines[0])
      setTimeout(() => inspect(r.lines[0].refs.name, r.lines[0].name), 100);
    else mark(undefined);
    const id = setTimeout(() => guide(tour === 5 ? -1 : tour + 1), 5000);
    return () => clearTimeout(id);
    // Each step is triggered only once, even as the user scrubs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour]);
  const masked = o.steps
    .filter((a) => a.role !== "Merchant")
    .map(({ role, text, id }) => ({
      role,
      text: safe ? mask(text) : text,
      id,
    }));
  const pending = o.steps.some((s) => s.origin === "pending"),
    final = hist[last] ?? empty();
  function roleName(name: string) {
    return name === "Customer"
      ? t("Customer", "ገዢ")
      : name === "Seller"
        ? t("Seller", "ሻጭ")
        : t("Unknown", "ያልታወቀ");
  }
  function showOrder() {
    jump(last);
    switchSide(1);
    view(0);
    open("");
    mark(undefined);
  }
  async function analyse() {
    if (!available || busy) return;
    wait(true);
    fail("");
    try {
      const result = await request({ messages: masked });
      apply({ ...o, steps: attach(o.steps, result) });
      open("");
      switchSide(1);
      view(0);
      toast("Gemini · " + result.model);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function add(rows: Step[], build = false) {
    if (o.deducted) return;
    if (
      !rows.length ||
      rows.some((m) => !m.text || m.text.length > 1500) ||
      rows.length + masked.length > 60
    )
      return fail("Use up to 60 non-empty lines, 1,500 characters per line.");
    const combined = [...o.steps, ...rows];
    apply({ ...o, steps: build ? rules(combined) : combined });
    paste("");
    type("");
    open("");
    switchSide(build ? 1 : 0);
    if (build) {
      view(0);
      toast(t("Draft ready · Check the order", "ረቂቁ ዝግጁ ነው · ትዕዛዙን ይከልሱ"));
    }
    return true;
  }
  function modify(at: number, replacement?: Step) {
    if (o.deducted) return;
    if (o.steps.some((m) => m.actions.some((a) => a.type === "VERIFY"))) {
      fail("Payment already recorded. Add a correction instead.");
      toast("Payment already recorded. Add a correction instead.");
      return;
    }
    if (
      !confirm(
        "Changing the transcript resets its analysis and manual edits. You can undo. Continue?",
      )
    )
      return;
    const steps = o.steps.flatMap((m, j) =>
      j === at
        ? replacement
          ? [replacement]
          : []
        : m.role === "Merchant"
          ? []
          : [{ ...m, origin: "pending" as const, actions: [] }],
    );
    apply({ ...o, steps });
    open("");
  }
  return (
    <div className="editor screen">
      <div className="between editorHead">
        <h3>{o.customer || t("New order", "አዲስ ትዕዛዝ")}</h3>
        <div className="row">
          {n > 0 && (
            <a
              className="timeLink"
              aria-label="Jump to timeline"
              href="#timeline"
            >
              <History size={16} />
            </a>
          )}
          <button className="link" onClick={sample}>
            {t("Samples", "ምሳሌዎች")}
          </button>
          {n > 0 && (
            <button className="chip" onClick={() => guide(0)}>
              <Play />
              {t("30s tour", "30 ሰከንድ")}
            </button>
          )}
        </div>
      </div>
      {tour < 0 && n > 0 && (
        <div className="orderGuide">
          <div>
            <b>
              {i !== last
                ? t("Viewing an earlier message", "የቀድሞ መልዕክት")
                : r.state === "Cancelled"
                  ? t("Order cancelled", "ትዕዛዙ ተሰርዟል")
                  : pending
                    ? t("1 · Read the chat", "1 · ውይይቱን ያንብቡ")
                    : tab === 1 && side
                      ? t("3 · Download your invoice", "3 · ደረሰኙን ያውርዱ")
                      : t("2 · Check the order", "2 · ትዕዛዙን ይከልሱ")}
            </b>
            <span>
              {i !== last
                ? t(
                    "Return to the latest order to edit it.",
                    "ለማርትዕ ወደ መጨረሻው መልዕክት ይመለሱ።",
                  )
                : r.state === "Cancelled"
                  ? t(
                      "Nothing is due. You can still replay the chat.",
                      "ቀሪ ክፍያ የለም። ውይይቱን እንደገና ማየት ይችላሉ።",
                    )
                  : pending
                    ? t(
                        "Use the new messages to update your draft.",
                        "በአዲሶቹ መልዕክቶች ረቂቁን ያዘምኑ።",
                      )
                    : tab === 1 && side
                      ? t("Select PDF to save a copy.", "ቅጂ ለማስቀመጥ PDF ይጫኑ።")
                      : r.issues.length
                        ? t(
                            "Answer the questions under Needs review.",
                            "በግምገማ ክፍሉ ያሉትን ጥያቄዎች ይመልሱ።",
                          )
                        : t(
                            "Check quantities and prices. Tap a price to see its message.",
                            "ብዛቱንና ዋጋውን ያረጋግጡ። ምንጩን ለማየት ዋጋውን ይጫኑ።",
                          )}
            </span>
          </div>
          {i !== last ? (
            <button className="btn" onClick={showOrder}>
              {t("See latest", "የመጨረሻውን አሳይ")}
            </button>
          ) : r.state === "Cancelled" ? (
            <button className="chip" onClick={sample}>
              {t("Try another chat", "ሌላ ውይይት")}
            </button>
          ) : pending ? (
            <button
              className="btn"
              onClick={() => {
                apply({ ...o, steps: rules(o.steps) });
                showOrder();
              }}
            >
              {t("Update order", "ትዕዛዝ አዘምን")}
            </button>
          ) : tab === 1 && side ? (
            <button className="chip" onClick={showOrder}>
              {t("Back to order", "ወደ ትዕዛዝ")}
            </button>
          ) : r.issues.length ? (
            <button
              className="btn"
              onClick={() => {
                showOrder();
                requestAnimationFrame(() =>
                  root.current
                    ?.querySelector(".review")
                    ?.scrollIntoView({ block: "nearest" }),
                );
              }}
            >
              {t("Review now", "አሁን ይከልሱ")}
            </button>
          ) : (
            <>
              {!side && (
                <button className="btn phoneReview" onClick={showOrder}>
                  {t("Show order", "ትዕዛዝ አሳይ")}
                  <ArrowRight size={16} />
                </button>
              )}
              <button
                className="btn"
                onClick={() => {
                  view(1);
                  switchSide(1);
                  mark(undefined);
                }}
              >
                {t("View invoice", "ደረሰኝ ይመልከቱ")}
                <ArrowRight size={16} />
              </button>
            </>
          )}
        </div>
      )}
      {tour >= 0 && (
        <div className="between tour">
          <span>
            {tour + 1}/6 · {tourText[tour]}
          </span>
          {tour === 5 && <button onClick={() => pick(2)}>Try</button>}
          <button
            aria-label="Next tour step"
            onClick={() => guide(tour === 5 ? -1 : tour + 1)}
          >
            <ArrowRight />
          </button>
          <button onClick={() => guide(-1)}>Skip</button>
        </div>
      )}
      <div className="seg mobileTabs">
        <button
          className={!side ? "selected" : ""}
          onClick={() => {
            switchSide(0);
            view(0);
          }}
        >
          {t("Conversation", "ውይይት")}
        </button>
        <button
          className={side ? "selected" : ""}
          onClick={() => {
            switchSide(1);
            view(0);
          }}
        >
          {t("Order", "ትዕዛዝ")} · {money(r.total)} ETB
        </button>
      </div>
      <div
        className="panels"
        ref={root}
        style={{ gridTemplateColumns: width + "% 16px minmax(0,1fr)" }}
      >
        <div
          className={"panel conversation " + (side ? "hid" : "")}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            launch("upload");
            upload(e.dataTransfer.files[0]);
          }}
        >
          <div className="between panelHead">
            <b className="row">
              <MessageSquare size={17} />
              {t("Conversation", "ውይይት")} · {n}
            </b>
            <div className="row">
              <button
                title="Undo Ctrl+Z"
                disabled={!previous.length || o.deducted}
                onClick={() => restore()}
              >
                <Undo2 />
              </button>
              <button
                title="Redo Ctrl+Y"
                disabled={!next.length || o.deducted}
                onClick={() => restore(true)}
              >
                <Redo2 />
              </button>
              <button
                title="Clear conversation"
                disabled={!n || o.deducted || !!hist[last]?.paid}
                onClick={() => {
                  if (confirm("Clear this conversation and order?"))
                    apply({ ...o, steps: [] });
                }}
              >
                <Trash2 />
              </button>
            </div>
          </div>
          <div
            className="messages"
            onPointerMove={(e) => {
              if (
                e.pointerType !== "mouse" ||
                matchMedia("(prefers-reduced-motion: reduce)").matches
              )
                return;
              const el = e.currentTarget,
                b = el.getBoundingClientRect();
              el.style.setProperty("--focus-x", e.clientX - b.left + "px");
              el.style.setProperty("--focus-y", e.clientY - b.top + "px");
            }}
          >
            {!n && (
              <div className="empty">
                <ClipboardPaste />
                <h3>{t("Start with a chat", "በውይይት ይጀምሩ")}</h3>
                <p>
                  {t(
                    "Paste one message per line, or explore a sample order.",
                    "በእያንዳንዱ መስመር አንድ መልእክት ይለጥፉ።",
                  )}
                </p>
                <button className="btn" onClick={() => launch("paste")}>
                  {t("Paste conversation", "ውይይት ለጥፍ")}
                </button>
                {n > 0 && (
                  <a
                    className="timeLink"
                    aria-label="Jump to timeline"
                    href="#timeline"
                  >
                    <History size={16} />
                  </a>
                )}
                <button className="link" onClick={sample}>
                  {t("Select sample", "ምሳሌ ይምረጡ")}
                </button>
              </div>
            )}
            {o.steps.map((m, j) => (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                id={"msg" + j}
                className={
                  "msg " +
                  m.role +
                  (j === selected ? " focus" : "") +
                  (j > i ? " future" : "")
                }
                key={m.id}
              >
                <div className="between">
                  <small>
                    #{j + 1} ·{" "}
                    {m.role === "Customer"
                      ? t("Customer", "ገዢ")
                      : m.role === "Seller"
                        ? t("Seller", "ሻጭ")
                        : m.role === "Merchant"
                          ? t("Merchant", "ነጋዴ")
                          : t("Unknown", "ያልታወቀ")}{" "}
                    · <time>{m.time}</time>
                  </small>
                  {!o.deducted && m.role !== "Merchant" && (
                    <div className="row">
                      <button
                        aria-label={"Edit message " + (j + 1)}
                        onClick={() => {
                          launch("paste");
                          change(j);
                          paste(m.role + ": " + m.text);
                        }}
                      >
                        <Pencil />
                      </button>
                      <button
                        aria-label={"Delete message " + (j + 1)}
                        onClick={() => modify(j)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  )}
                </div>
                <button
                  className="messageText"
                  onClick={() => {
                    preview(undefined);
                    jump(j);
                  }}
                >
                  {m.text}
                </button>
              </motion.div>
            ))}
          </div>
          {!o.deducted && (
            <div className="compose">
              <div className="row">
                <select
                  aria-label="Sender"
                  value={seller ? "Seller" : "Customer"}
                  onChange={(e) => role(e.target.value === "Seller")}
                >
                  <option value="Customer">{t("Buyer", "ገዢ")}</option>
                  <option value="Seller">{t("Seller", "ሻጭ")}</option>
                </select>
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!text.trim()) return;
                    const m = parse(
                      (seller ? "Seller: " : "Customer: ") + text,
                    )[0];
                    if (o.sample !== undefined) {
                      m.origin = "local";
                      m.actions = local(
                        m.text,
                        hist[last].lines.map((l) => l.name),
                      );
                    }
                    add([m]);
                  }}
                >
                  <input
                    placeholder={t("Add message…", "መልእክት ጨምር")}
                    maxLength={1500}
                    value={text}
                    onChange={(e) => type(e.target.value)}
                  />
                  <button aria-label="Add message" disabled={!text.trim()}>
                    <Send />
                  </button>
                </form>
              </div>
              <div className="between">
                <button onClick={() => launch("paste")}>
                  <ClipboardPaste />
                  {t("Paste", "ለጥፍ")}
                </button>
                <button onClick={() => launch("upload")}>
                  <ImagePlus />
                  {t("Upload", "ስቀል")}
                </button>
                <button
                  className="chip"
                  title="Ctrl+Enter"
                  disabled={!masked.length}
                  onClick={() => launch("analyse")}
                >
                  <ScanText />
                  {pending ? t("Analyse", "ተንትን") : t("Summary", "ማጠቃለያ")}
                </button>
              </div>
            </div>
          )}
        </div>
        <div
          className="grip"
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              const rect = root.current!.getBoundingClientRect();
              resize(
                Math.min(
                  56,
                  Math.max(38, (100 * (e.clientX - rect.x)) / rect.width),
                ),
              );
            }
          }}
        >
          <GripVertical size={14} />
        </div>
        <div className={"panel " + (!side ? "hid" : "")}>
          <div className="tabs">
            {titles.map((name, j) => (
              <button
                key={name}
                className={tab === j ? "chosen" : ""}
                onClick={() => {
                  view(j);
                  switchSide(1);
                  mark(undefined);
                }}
              >
                {name}
                {tab === j && <motion.i layoutId="tab" />}
              </button>
            ))}
          </div>
          {locked && (
            <div className="notice between">
              {o.deducted ? "Stock applied · locked" : "Replay · read only"}
              {i !== last && (
                <button onClick={() => jump(last)}>
                  {t("Latest", "የመጨረሻ")} →
                </button>
              )}
            </div>
          )}
          <div className="recordBody" key={tab}>
            {tab === 0 ? (
              <OrderPanel
                o={o}
                r={r}
                commit={commit}
                rename={(customer) => apply({ ...o, customer })}
                inspect={inspect}
                locked={locked}
              />
            ) : tab === 1 ? (
              <Invoice
                o={{ ...o, steps: o.steps.slice(0, i + 1) }}
                c={settings}
              />
            ) : tab === 2 ? (
              <div className="stack">
                <h3>
                  {t("Needs review", "ግምገማ ይፈልጋል")} · {r.issues.length}
                </h3>
                {r.issues.map((a) => (
                  <button
                    className="link"
                    key={a.id}
                    onClick={() => {
                      view(0);
                      inspect(a.source, a.note);
                    }}
                  >
                    {a.note}
                  </button>
                ))}
                <p>
                  {r.claimed
                    ? "Verify the reported transfer independently."
                    : "No unverified payments."}
                </p>
                <p>
                  {r.method === "Unspecified"
                    ? "Check pickup or delivery with the customer."
                    : r.method}
                </p>
                {r.notes.map((a, j) => (
                  <p key={j}>{a}</p>
                ))}
                <button
                  className="chip"
                  onClick={() => {
                    const note = prompt("Invoice note");
                    if (note?.trim()) commit(note, { type: "ADD_NOTE", note });
                  }}
                  disabled={locked}
                >
                  + Note
                </button>
              </div>
            ) : (
              <div className="stack">
                {o.steps.map((m, j) => (
                  <button
                    key={m.id}
                    className="history"
                    onClick={() => {
                      jump(j);
                      inspect(j, m.text);
                    }}
                  >
                    <History />#{j + 1} · {label(m.origin)} ·{" "}
                    {hist[j].changes.map(label).join(" · ") || m.text}
                  </button>
                ))}
              </div>
            )}
          </div>
          {evidence && o.steps[evidence.source] && (
            <div className="evidence" role="status">
              <div className="between">
                <strong>
                  #{evidence.source + 1} · {evidence.value}
                </strong>
                <button
                  aria-label="Close evidence"
                  onClick={() => mark(undefined)}
                >
                  <X />
                </button>
              </div>
              <p>“{o.steps[evidence.source].text}”</p>
              <small>
                {label(o.steps[evidence.source].origin)} ·{" "}
                {o.steps[evidence.source].actions.some(
                  (a) =>
                    [
                      "CHANGE_VARIANT",
                      "UPDATE_QUANTITY",
                      "REMOVE_ITEM",
                    ].includes(a.type) ||
                    o.steps
                      .slice(0, evidence.source)
                      .some((prev) =>
                        prev.actions.some(
                          (v) =>
                            v.type === a.type &&
                            a.item === v.item &&
                            [
                              "SET_UNIT_PRICE",
                              "SET_DELIVERY",
                              "APPLY_DISCOUNT",
                            ].includes(a.type),
                        ),
                      ),
                )
                  ? t(
                      "Replaces an earlier instruction · ",
                      "የቀድሞ መመሪያ ተቀይሯል · ",
                    )
                  : ""}
                {o.steps[evidence.source].actions.some(
                  (a) => a.type === "VERIFY",
                )
                  ? "Merchant verified"
                  : "Check source"}{" "}
                · {t("Edit inline", "ከላይ ያርሙ")}
              </small>
            </div>
          )}
        </div>
      </div>
      {!!n && (
        <div className="timeline" id="timeline">
          <div className="between">
            <b className="row">
              <History size={18} />
              {t("Conversation Time Machine", "የውይይት ጊዜ መስመር")}
            </b>
            <button
              className="link"
              onClick={() => against(compare < 0 ? 0 : -1)}
            >
              <GitCompare />
              {t("Compare", "አነጻጽር")}
            </button>
          </div>
          <div className="track">
            {o.steps.map((m, j) => {
              const a = m.actions[0]?.type || "ADD_NOTE",
                Icon = icons[a];
              return (
                <button
                  id={"event" + j}
                  aria-label={
                    t("Message", "መልእክት") +
                    " " +
                    (j + 1) +
                    " · " +
                    hist[j].changes.map(label).join(" · ")
                  }
                  aria-current={j === i ? "step" : undefined}
                  onMouseEnter={() => preview(j)}
                  onMouseLeave={() => preview(undefined)}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible")) preview(j);
                  }}
                  onBlur={() => preview(undefined)}
                  className={(j === i ? "active " : j < i ? "done " : "") + a}
                  key={m.id}
                  onClick={() => {
                    preview(undefined);
                    jump(j);
                  }}
                >
                  <Icon /> {j + 1}
                </button>
              );
            })}
          </div>
          <div className="between change">
            <span>
              {inspecting ? (
                <b className="previewLabel">
                  {t("Preview", "ቅድመ ዕይታ")} #{(peek ?? i) + 1}
                </b>
              ) : (
                label(s?.origin || "")
              )}{" "}
              ·{" "}
              {moment.changes.map(label).join(" · ") ||
                (inspecting ? o.steps[peek ?? i].text : s?.text)}
            </span>
            <b className="mono">
              {moment.state !== "Cancelled" &&
              moment.lines.some((line) => line.price === null) ? (
                t("Price pending", "ዋጋ ይጠበቃል")
              ) : (
                <>
                  {inspecting ? money(moment.total) : <Count value={r.total} />}{" "}
                  ETB
                </>
              )}
            </b>
          </div>
          {controls}
          {compare >= 0 && hist[compare] && (
            <div className="stack">
              <div className="row">
                {[compare, i].map((value, k) => (
                  <select
                    key={k}
                    aria-label={k ? "To" : "From"}
                    value={value}
                    onChange={(e) =>
                      k ? jump(+e.target.value) : against(+e.target.value)
                    }
                  >
                    {o.steps.map((a, j) => (
                      <option key={a.id} value={j}>
                        #{j + 1} · {a.text.slice(0, 28)}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
              <pre>{difference(hist[compare], r).join("\n")}</pre>
            </div>
          )}
        </div>
      )}
      {dialog && (
        <Modal
          title={
            dialog === "upload"
              ? t("Screenshot", "የስክሪን ምስል")
              : dialog === "paste"
                ? edit >= 0
                  ? t("Edit message", "መልዕክት አርም")
                  : t("1 · Paste your chat", "1 · ውይይቱን ይለጥፉ")
                : pending
                  ? t("Analyse conversation", "ውይይቱን ተንትን")
                  : t("Review your order", "ትዕዛዝዎን ይከልሱ")
          }
          close={() => {
            if (!busy) open("");
          }}
        >
          {dialog === "upload" ? (
            <Upload
              initial={file}
              review={(v) => {
                paste(v);
                open("paste");
              }}
            />
          ) : dialog === "paste" ? (
            <>
              <p>
                {t(
                  "Put each message on a new line. Start your replies with “Seller:”. Other lines are treated as customer messages.",
                  "በየመስመሩ አንድ መልእክት ይጻፉ። ሻጭ: ወይም ገዢ: ብለው ይጀምሩ።",
                )}
              </p>
              {!n && edit < 0 && !bulk.trim() && (
                <div className="starterChoices">
                  <small>
                    {t("No chat handy? Open a sample", "ውይይት ከሌለዎት ምሳሌ ይክፈቱ")}
                  </small>
                  <div className="wrap">
                    {[5, 4, 6].map((id, k) => (
                      <button
                        key={id}
                        className="chip"
                        onClick={() => pick(id)}
                      >
                        {t(samples[id].name, samples[id].am)}{" "}
                        <small>
                          {
                            [
                              t("English", "እንግሊዝኛ"),
                              "አማርኛ",
                              t("Mixed", "ድብልቅ"),
                            ][k]
                          }
                        </small>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <textarea
                aria-label="Conversation"
                autoFocus
                rows={5}
                value={bulk}
                onChange={(e) => paste(e.target.value)}
                placeholder={t(
                  "Customer: I need 2 shirts.\nSeller: 700 birr each.\nCustomer: Make it 3 instead.",
                  "ገዢ: 2 ሸሚዝ እፈልጋለሁ\nሻጭ: 700 ብር\nገዢ: 3 አድርገው",
                )}
              />
              {bulk.includes("[?]") && (
                <b className="warn">
                  Check uncertain lines marked [?] and label the sender.
                </b>
              )}
              {edit < 0 && (
                <small>
                  {t(
                    "Creates a draft on this device. You can edit it before downloading.",
                    "ረቂቁ በመሣሪያዎ ላይ ይዘጋጃል። ከማውረድዎ በፊት ማርትዕ ይችላሉ።",
                  )}
                </small>
              )}
              <div className="wrap">
                <button
                  className="btn"
                  disabled={!bulk.trim() || o.deducted}
                  onClick={() => {
                    const rows = parse(bulk);
                    if (edit < 0) add(rows, true);
                    else if (rows.length === 1 && rows[0].text)
                      modify(edit, rows[0]);
                    else fail("Edit a single message.");
                  }}
                >
                  {edit < 0
                    ? n
                      ? t("Update order", "ትዕዛዝ አዘምን")
                      : t("Create order", "ትዕዛዝ ፍጠር")
                    : t("Save changes", "ለውጥ አስቀምጥ")}
                </button>
                {available && edit < 0 && bulk.trim() && (
                  <button
                    className="chip"
                    onClick={() => {
                      if (add(parse(bulk))) launch("analyse");
                    }}
                  >
                    {t("Review for Gemini", "ለGemini ይከልሱ")}
                  </button>
                )}
                <button
                  className="link"
                  onClick={() => {
                    open("");
                    sample();
                  }}
                >
                  {t("Browse all example chats", "ሁሉንም የውይይት ምሳሌዎች ይመልከቱ")}
                </button>
              </div>
            </>
          ) : (
            <>
              {pending ? (
                <>
                  <p>
                    {t(
                      "Check the conversation. Local analysis uses this device only and flags unfamiliar instructions for review.",
                      "ውይይቱን ይመልከቱ። ትንተናው በመሣሪያዎ ላይ ብቻ ይደረጋል። ግልጽ ያልሆኑ መልዕክቶች ለግምገማ ይቀርባሉ።",
                    )}
                  </p>
                  {!available && (
                    <pre>
                      {o.steps
                        .filter((m) => m.origin === "pending")
                        .map((m) => roleName(m.role) + ": " + m.text)
                        .join("\n")}
                    </pre>
                  )}
                </>
              ) : (
                <section className="analysisSummary">
                  <div className="row">
                    <ShieldCheck size={18} />
                    {o.sample !== undefined
                      ? t("Prepared sample", "የተዘጋጀ ምሳሌ")
                      : o.steps.some((m) => m.origin === "gemini")
                        ? t("Previous Gemini analysis", "የቀድሞ የGemini ትንተና")
                        : t("Saved analysis", "የተቀመጠ ትንተና")}{" "}
                    · {masked.length} {t("messages", "መልዕክቶች")}
                  </div>
                  {final.lines.map((l) => (
                    <div key={l.name} className="between">
                      <span>
                        {l.qty} × {l.name}
                      </span>
                      <span className="mono">
                        {l.price === null
                          ? "—"
                          : money(l.qty * l.price) + " ETB"}
                      </span>
                    </div>
                  ))}
                  {final.fee > 0 && (
                    <div className="between">
                      {t("Delivery", "ማድረሻ")}
                      <span className="mono">{money(final.fee)} ETB</span>
                    </div>
                  )}
                  {final.discount > 0 && (
                    <div className="between">
                      {t("Discount", "ቅናሽ")}
                      <span className="mono">−{money(final.discount)} ETB</span>
                    </div>
                  )}
                  <strong className="between">
                    {final.state === "Cancelled"
                      ? t("Cancelled", "ተሰርዟል")
                      : t("Order total", "ጠቅላላ ዋጋ")}
                    <span className="mono">
                      {final.lines.some((l) => l.price === null)
                        ? t("Price pending", "ዋጋ ይጠበቃል")
                        : money(final.total) + " ETB"}
                    </span>
                  </strong>
                  {final.claimed > 0 && (
                    <p className="warn">
                      {t("Payment to verify", "የሚረጋገጥ ክፍያ")} ·{" "}
                      {money(final.claimed)} ETB
                      {final.due >= final.claimed && (
                        <>
                          <br />
                          {t("Balance if verified", "ከተረጋገጠ ቀሪ ሂሳብ")} ·{" "}
                          {money(final.due - final.claimed)} ETB
                        </>
                      )}
                    </p>
                  )}
                  {final.issues.length > 0 && (
                    <small>
                      {t("Needs review", "ግምገማ ይፈልጋል")} · {final.issues.length}
                    </small>
                  )}
                </section>
              )}
              <div className="wrap">
                {pending ? (
                  <button
                    disabled={busy}
                    className="btn"
                    onClick={() => {
                      apply({ ...o, steps: rules(o.steps) });
                      showOrder();
                      toast(
                        t(
                          "Local analysis · Check the order",
                          "ትንተናው ተጠናቋል · ትዕዛዙን ይከልሱ",
                        ),
                      );
                    }}
                  >
                    <ScanText />
                    {t("Analyse locally", "በመሣሪያዎ ተንትን")}
                  </button>
                ) : (
                  <button disabled={busy} className="btn" onClick={showOrder}>
                    {t("View order", "ትዕዛዝ ይመልከቱ")}
                    <ArrowRight />
                  </button>
                )}
                {pending && (
                  <button disabled={busy} onClick={showOrder}>
                    {t("Edit manually", "በእጅ አርም")}
                  </button>
                )}
              </div>
              {available ? (
                <details
                  className="geminiDetails"
                  open={pending || busy || !!error}
                >
                  <summary>
                    {t(
                      "Review before sending to Gemini",
                      "ወደ Gemini ከመላክዎ በፊት ይከልሱ",
                    )}
                  </summary>
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={safe}
                      disabled={busy}
                      onChange={() => privacy(!safe)}
                    />
                    {t("Mask phone and account numbers", "ስልክና የሂሳብ ቁጥር ደብቅ")}
                  </label>
                  <pre>
                    {masked
                      .map((m) => roleName(m.role) + ": " + m.text)
                      .join("\n")}
                  </pre>
                  <p>
                    {t(
                      "Sending shares this transcript with Google Gemini through our server. Check for sensitive details first. New results replace extracted events and keep manual edits.",
                      "ሲልኩ ይህ ጽሑፍ በአገልጋያችን በኩል ለ Google Gemini ይጋራል። የግል መረጃ ያረጋግጡ። በእጅ የተደረጉ ማስተካከያዎች ይቀመጣሉ።",
                    )}
                  </p>
                  <button
                    className="btn"
                    disabled={busy || !masked.length}
                    onClick={analyse}
                  >
                    <Send />
                    {busy
                      ? t("Analysing…", "በመተንተን ላይ…")
                      : error
                        ? t("Retry", "እንደገና ሞክር")
                        : t("Send to Gemini", "ወደ Gemini ላክ")}
                  </button>
                </details>
              ) : (
                <small>
                  {t(
                    "On this device · Nothing sent to Gemini. Live analysis needs a server key.",
                    "በዚህ መሣሪያ ላይ · ወደ Gemini ምንም አልተላከም። የቀጥታ ትንተና የአገልጋይ ቁልፍ ይፈልጋል።",
                  )}
                </small>
              )}
            </>
          )}
          {error && (
            <p className="danger" role="alert">
              {error}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
