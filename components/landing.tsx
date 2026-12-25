"use client";
import { flyMessage } from "./flight";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CirclePlay,
  ScanText,
  MessageCircle,
  MessagesSquare,
  ReceiptText,
  Menu,
  ShieldCheck,
  CheckCheck,
  Clock3,
  ChevronRight,
  Activity,
  Camera,
  Send,
  Copy,
  Check,
  Sparkles,
  Plus,
  Minus,
  RotateCcw,
  Download,
  LogIn,
  Languages,
  History,
  PackageCheck,
  Undo2,
  CircleHelp,
  TextSearch,
  WalletCards,
} from "lucide-react";
import AiDemo from "./ai-demo";
import { AiMode, SignOut } from "./clarifier";
import QuickCheck from "./quick-check";
import { HeroSurface, FeatureGrid } from "./motion";
import { motion, AnimatePresence } from "motion/react";
import {
  Brand,
  Picker,
  Switches,
  useApp,
  usePlayer,
  Count,
  Modal,
  ChatChoices,
  shops,
} from "./ui";
import { current, replay, money, Step, RecordState } from "@/lib/engine";
import { demo, samples } from "@/lib/samples";
import { rules } from "@/lib/rules";
import { pdf, defaults } from "./invoice";
const git =
  process.env.NEXT_PUBLIC_GITHUB_URL ||
  "https://github.com/shadowtheakatsuki/NEGADE-AI";
function Weave() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M12 1 23 12 12 23 1 12Z M12 6 18 12 12 18 6 12ZM12 0v24M0 12h24M4 4l16 16M4 20 20 4" />
    </svg>
  );
}
function Product({ name, index }: { name: string; index: number }) {
  const Icon = shops[index];
  if (!name.includes("hoodie")) return <Icon size={20} />;
  return (
    <svg
      className="hoodie"
      viewBox="0 0 40 40"
      width="32"
      height="32"
      fill={name.startsWith("White") ? "#fff" : "#242825"}
      stroke={name.startsWith("White") ? "#bcc1b8" : "#111"}
      strokeWidth="1.2"
    >
      <path d="M13 10Q12 2 20 2T27 10L34 14 39 31 33 33 29 22V37H11V22L7 33 1 31 6 14Z" />
      <path
        d="M13 10 20 15 27 10M16 27H24L27 32H13ZM17 14V21M23 14V21M11 34H29"
        fill="none"
        stroke="#959b95"
        strokeWidth=".7"
      />
    </svg>
  );
}
function Slip({
  r,
  index,
  source,
  trace,
}: {
  r: RecordState;
  index: number;
  source: (n: number) => void;
  trace: (source?: number, row?: HTMLElement) => void;
}) {
  const { t, go, label } = useApp();
  const cancelled = r.state === "Cancelled";
  return (
    <div className={"slip" + (cancelled ? " voided" : "")}>
      <div className="between">
        <strong>{t("Order summary", "የትዕዛዝ ማጠቃለያ")}</strong>
        <ReceiptText size={18} />
      </div>
      <div className="slipId">
        #NG-{1048 + index} · {label(r.status)}
      </div>
      <div className="dash" />
      <AnimatePresence initial={false}>
        {r.lines.map((l) => (
          <motion.button
            key={l.name}
            className="billitem"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, height: 0 }}
            onMouseEnter={(e) => trace(l.refs.name, e.currentTarget)}
            onMouseLeave={() => trace()}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible"))
                trace(l.refs.name, e.currentTarget);
            }}
            onBlur={() => trace()}
            onClick={() => {
              trace();
              source(l.refs.name);
            }}
          >
            <Product name={l.name} index={index} />
            <span>
              {l.name}
              <small>
                {l.qty} × {l.price ? money(l.price) : "—"}
              </small>
            </span>
            <b>{l.price ? <Count value={l.qty * l.price} /> : "—"}</b>
          </motion.button>
        ))}
      </AnimatePresence>
      <div className="dash" />
      <div className="between">
        <span>{t("Delivery", "ማድረሻ")}</span>
        <b>
          {r.method === "Pickup"
            ? t("Pickup", "በአካል")
            : r.method === "Delivery"
              ? money(r.fee)
              : "—"}
        </b>
      </div>
      {r.discount > 0 && (
        <div className="between">
          <span>{t("Discount", "ቅናሽ")}</span>
          <b>−{money(r.discount)}</b>
        </div>
      )}
      <div className="between billtotal">
        <b>{t("Total", "ጠቅላላ")}</b>
        <strong>
          {r.lines.some((l) => l.price === null) ? (
            t("Pending", "ይጠበቃል")
          ) : (
            <>
              <Count value={r.total} /> <small>ETB</small>
            </>
          )}
        </strong>
      </div>
      {cancelled ? (
        <div className="cancelStamp">{t("Order cancelled", "ትዕዛዙ ተሰርዟል")}</div>
      ) : r.issues.some((issue) => issue.qty) ? (
        <button className="verify" onClick={() => go("workspace", index)}>
          <CircleHelp size={14} />
          {t("Choose the item", "ምርት ይምረጡ")}
        </button>
      ) : r.claimed > 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="between">
            {t("Reported paid", "ተልኳል የተባለ")}
            <b>{money(r.claimed)}</b>
          </div>
          <div className="between">
            {t("Balance if verified", "ከተረጋገጠ ቀሪ")}
            <b>{money(Math.max(0, r.due - r.claimed))}</b>
          </div>
          <button className="verify" onClick={() => go("workspace", index)}>
            <Clock3 size={13} />
            {t("Verify payment", "ክፍያ ያረጋግጡ")}
          </button>
        </motion.div>
      ) : (
        <div className="barcode" />
      )}
    </div>
  );
}
function ChangeCue({
  index,
  step,
  states,
}: {
  index: number;
  step: number;
  states: RecordState[];
}) {
  const { t, label } = useApp(),
    scenario = samples[index],
    r = states[step],
    prev = states[step - 1];
  const change =
    step === scenario.focus
      ? t(scenario.lesson[0], scenario.lesson[1])
      : !step
        ? t(
            "Order started. Waiting for the seller’s price.",
            "ትዕዛዙ ተጀምሯል። የሻጩ ዋጋ ይጠበቃል።",
          )
        : step === 1
          ? t(
              "Seller’s prices applied to the order.",
              "የሻጩ ዋጋ በትዕዛዙ ላይ ተመዝግቧል።",
            )
          : r.claimed > 0
            ? t(
                "Payment reported. Verify it before counting it as paid.",
                "ክፍያ ተገልጿል። መግባቱን ያረጋግጡ።",
              )
            : r.method === "Pickup" && prev?.method !== "Pickup"
              ? t(
                  "Customer pickup. No delivery fee.",
                  "ደንበኛው በአካል ይወስዳል። የማድረሻ ክፍያ የለም።",
                )
              : r.changes.map(label).join(" · ");
  const changed =
    prev && prev.lines.every((l) => l.price !== null) && r.total !== prev.total;
  return (
    <div className="changeCue" role="status" aria-atomic="true">
      <Activity size={16} aria-hidden />
      <motion.span
        key={step}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
      >
        {change}
      </motion.span>
      {changed && (
        <b>
          {money(prev.total)} → {money(r.total)} ETB
        </b>
      )}
    </div>
  );
}
function Demo({ index, pick }: { index: number; pick: (n: number) => void }) {
  const { go, t } = useApp();
  return (
    <div className="demo">
      <div className="demoTop between">
        <Picker index={index} pick={pick} />
        <span className="row sampleLabel">
          <i />
          {t("Sample", "ምሳሌ")} {index + 1}/{samples.length}
        </span>
        <button
          className="nextChat"
          onClick={() => pick((index + 1) % samples.length)}
        >
          <span>
            <small aria-hidden>
              {t("Sample", "ምሳሌ")} {index + 1}/{samples.length}
            </small>
            {t("Next chat", "ቀጣይ ውይይት")}
          </span>
          <ArrowRight size={15} />
        </button>
        <button
          title={t("Open in workspace", "በስራ ቦታ ክፈት")}
          aria-label="Open in workspace"
          onClick={() => go("workspace", index)}
          className="icon"
        >
          <ArrowUpRight />
        </button>
      </div>
      <ChatReplay key={index} index={index} />
    </div>
  );
}
function ChatReplay({ index }: { index: number }) {
  const { t } = useApp(),
    { steps } = useMemo(() => demo(index), [index]),
    { i, jump, controls } = usePlayer(steps.length, index === 0 ? 2 : 1, true);
  const states = useMemo(() => replay(steps), [steps]),
    r = states[i];
  const [bill, showBill] = useState(false);
  const [link, setLink] = useState<{
    step: number;
    source: number;
    path: string;
  }>();
  const activeLink = link?.step === i ? link : undefined;
  // Route the two ends through the actual row centres, including wrapped Amharic text.
  function trace(source?: number, row?: HTMLElement) {
    const panel = row?.closest(".demoBody");
    const message = panel?.querySelectorAll(".chat button")[source ?? -1];
    const bridge = panel?.querySelector(".bridge svg");
    if (!bridge || !message || !row || source === undefined) {
      setLink(undefined);
      return;
    }
    const box = bridge.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const chat = message.getBoundingClientRect(),
      receipt = row.getBoundingClientRect();
    const from = (70 * (chat.right - box.left)) / box.width;
    const top = (120 * (chat.top + chat.height / 2 - box.top)) / box.height;
    const end =
      (120 * (receipt.top + receipt.height / 2 - box.top)) / box.height;
    setLink({
      step: i,
      source,
      path: `M${from} ${top} C26 ${top} 10 60 35 60 S44 ${end} 68 ${end}`,
    });
  }
  return (
    <>
      <div className="demoSwitch">
        <button aria-pressed={!bill} onClick={() => showBill(false)}>
          <MessagesSquare size={16} />
          {t("Chat", "ውይይት")}
        </button>
        <button aria-pressed={bill} onClick={() => showBill(true)}>
          <ReceiptText size={16} />
          {t("Invoice", "ደረሰኝ")} · {money(r.total)} ETB
        </button>
      </div>
      <div className="demoBody" data-bill={bill}>
        <div className="chat">
          <div className="row cap">
            <MessagesSquare size={15} />
            {t("Conversation", "ውይይት")}
          </div>
          {steps.slice(0, i + 1).map((s, n) => (
            <motion.button
              initial={n < 3 ? false : { opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", damping: 24 }}
              key={s.id}
              data-trace={activeLink?.source === n}
              className={
                "bubble " +
                (s.role === "Seller" ? "seller" : "") +
                (n === i ? " active" : "")
              }
              onClick={() => jump(n)}
            >
              <span>{s.text}</span>
              <small>
                {s.time}
                {s.role === "Seller" && <CheckCheck size={13} />}
              </small>
            </motion.button>
          ))}
        </div>
        <div className="bridge" data-linked={!!activeLink}>
          <svg
            viewBox="0 0 70 120"
            preserveAspectRatio="none"
            style={{ overflow: "visible", pointerEvents: "none" }}
          >
            <path
              key={activeLink ? "source" + activeLink.source : i}
              d={
                activeLink?.path ??
                `M0 ${10 + i * 21} C35 ${10 + i * 21} 15 60 35 60 H70`
              }
            />
          </svg>
          <Sparkles size={17} />
        </div>
        <div className="paper">
          <div className="row cap">
            <ReceiptText size={15} />
            {t("Live invoice", "ደረሰኝ")}
          </div>
          <Slip
            r={r}
            index={index}
            source={(step) => {
              jump(step);
              showBill(false);
            }}
            trace={trace}
          />
        </div>
      </div>
      <ChangeCue index={index} step={i} states={states} />
      <div className="demoFoot">{controls}</div>
    </>
  );
}
function Showcase() {
  const { t, go, toast, label } = useApp(),
    [idx, pick] = useState(0),
    [raw, flip] = useState(false),
    [stage, step] = useState(0),
    [lang, setLang] = useState(0),
    [drop, remove] = useState(false),
    [stock, setStock] = useState(10),
    [verify, setVerify] = useState(false),
    [proof, setProof] = useState(false),
    [q, choose] = useState("");
  const { steps, r } = useMemo(() => {
      const messages = demo(idx).steps;
      return { steps: messages, r: current(messages) };
    }, [idx]),
    playback = useMemo(() => replay(demo(0).steps), []),
    scenario = samples[idx],
    player = usePlayer(5, 2);
  const buttons = [
    t("Paste your conversation", "ውይይቱን ይለጥፉ"),
    t("Review the order", "ትዕዛዙን ይከልሱ"),
    t("Confirm and export", "ያረጋግጡ እና ያውጡ"),
  ];
  return (
    <>
      <section id="product" className="block split">
        <div className="stack">
          <div className="eyebrow">01 / {t("Product", "ምርት")}</div>
          <h2>{t("From conversation to commerce.", "ከውይይት ወደ ንግድ።")}</h2>
          <p>
            {t(
              "Pick a chat. See which message changed the order.",
              "ውይይት ይምረጡ። ትዕዛዙን የቀየረውን መልዕክት ይመልከቱ።",
            )}
          </p>
          <ChatChoices
            index={idx}
            pick={(n) => {
              pick(n);
              if (window.matchMedia("(max-width:920px)").matches)
                document
                  .getElementById("sampleResult")
                  ?.scrollIntoView({ block: "nearest" });
            }}
          />
          <button className="link" onClick={() => go("workspace", idx)}>
            {t("Explore this order", "ትዕዛዙን ይመልከቱ")} <ArrowRight />
          </button>
        </div>
        <div
          id="sampleResult"
          className="surface stack chatResult"
          aria-live="polite"
        >
          <div className="caseQuote">
            <small>
              {t(scenario.name, scenario.am)} ·{" "}
              {t(scenario.topic[0], scenario.topic[1])}
            </small>
            <blockquote>“{steps[scenario.focus].text}”</blockquote>
            <p>{t(scenario.lesson[0], scenario.lesson[1])}</p>
          </div>
          <div className="seg">
            {[t("Chat", "ውይይት"), t("Order", "ትዕዛዝ")].map((s, i) => (
              <button
                key={s}
                aria-pressed={+!raw === i}
                className={+!raw === i ? "selected" : ""}
                onClick={() => flip(!i)}
              >
                {s}
              </button>
            ))}
          </div>
          <motion.div
            key={idx + String(raw)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="stack"
          >
            {raw ? (
              steps.map((s, j) => (
                <p
                  key={s.id}
                  className={scenario.focus === j ? "keyMessage" : ""}
                >
                  <small>
                    {s.role === "Seller"
                      ? t("Seller", "ሻጭ")
                      : t("Customer", "ገዢ")}
                  </small>
                  {s.text}
                </p>
              ))
            ) : (
              <>
                <div className="between wrap">
                  <h3>{samples[idx].store}</h3>
                  <small>{label(r.status)}</small>
                </div>
                {r.lines.map((l) => (
                  <div
                    className={
                      r.state === "Cancelled" ? "between strikeItem" : "between"
                    }
                    key={l.name}
                  >
                    {l.qty} × {l.name}
                    <b>{l.price === null ? "—" : money(l.qty * l.price)} ETB</b>
                  </div>
                ))}
                <div className="between muted">
                  {label(r.method)}
                  <span>{money(r.fee)} ETB</span>
                </div>
                {!!r.discount && (
                  <div className="between">
                    {t("Discount", "ቅናሽ")}
                    <b>−{money(r.discount)} ETB</b>
                  </div>
                )}
                <div className="between">
                  <b>{t("Total", "ጠቅላላ")}</b>
                  <h3 className="accent">{money(r.total)} ETB</h3>
                </div>
                {!!r.claimed && (
                  <small className="warn">
                    {t("Payment to verify", "የሚረጋገጥ ክፍያ")} · {money(r.claimed)}{" "}
                    ETB
                  </small>
                )}
              </>
            )}
          </motion.div>
        </div>
      </section>
      <div className="between wrap galleryTitle">
        <h3>{t("Explore the tools", "መሣሪያዎችን ይሞክሩ")}</h3>
        <small>
          {t(
            "Interactive samples · Changes stay here",
            "ምሳሌዎች · ለውጦች እዚህ ብቻ ይቆያሉ",
          )}
        </small>
      </div>
      <FeatureGrid>
        <article>
          <LanguagesLabel />
          <div className="bubble" key={lang}>
            {
              [
                "I need three black hoodies",
                "3 ጥቁር ሁዲ እፈልጋለሁ",
                "3 black hoodies እፈልጋለሁ",
              ][lang]
            }
          </div>
          <button className="chip" onClick={() => setLang((lang + 1) % 3)}>
            3 × Black hoodie · {["EN", "አማ", "Mix"][lang]} ↻
          </button>
        </article>
        <article>
          <h3>
            <History size={19} />
            {t("Conversation replay", "ውይይቱን ያጫውቱ")}
          </h3>
          {playback[player.i].changes.map(label).join(" · ")}
          {player.controls}
        </article>
        <article>
          <h3>
            <ReceiptText size={19} />
            {t("Smart invoices", "ደረሰኝ")}
          </h3>
          <div className="miniBill">
            <span>NG-1048</span>
            <b>3,600 ETB</b>
          </div>
          <button
            className="link"
            onClick={() =>
              pdf(
                demo(0),
                defaults,
                document.documentElement.lang === "am",
              ).catch(() => toast("Export failed. Try print."))
            }
          >
            <Download />
            {t("Sample PDF", "የምሳሌ PDF")}
          </button>
        </article>
        <article>
          <h3>
            <Undo2 size={19} />
            {t("Order corrections", "እርማት")}
          </h3>
          <div className="between changeItem">
            <span style={{ textDecoration: drop ? "line-through" : "" }}>
              {t("1 × Honey cake", "1 × የማር ኬክ")}
            </span>
            <b>
              <Count value={drop ? 0 : 90000} /> ETB
            </b>
          </div>
          <button className="chip" onClick={() => remove(!drop)}>
            {drop ? t("Undo removal", "መልስ") : t("Cancel item", "እቃውን ሰርዝ")}
          </button>
        </article>
        <article>
          <h3>
            <WalletCards size={19} />
            {t("Payment tracking", "የክፍያ ክትትል")}
          </h3>
          <div className="between changeItem">
            <span>
              {verify ? t("Confirmed", "ተረጋግጧል") : t("Reported", "ተልኳል የተባለ")} ·
              1,000
            </span>
            <b>
              <Count value={verify ? 260000 : 360000} /> ETB {t("due", "ቀሪ")}
            </b>
          </div>
          <progress
            value={verify ? 1000 : 0}
            max={3600}
            aria-label="Verified payment"
          />
          <button className="chip" onClick={() => setVerify(!verify)}>
            {verify
              ? t("Reset", "መልስ")
              : t("Verify sample payment", "የምሳሌ ክፍያ አረጋግጥ")}
          </button>
        </article>
        <article>
          <h3>
            <CircleHelp size={19} />
            {t("Ambiguity detection", "ግልጽ ያልሆነ ጥያቄ")}
          </h3>
          {t("“Make it four.”", "“አራት አድርገው።”")}{" "}
          {q && " → 4 × " + t(q, q === "Shoes" ? "ጫማ" : "ሸሚዝ")}
          <div className="row">
            {["Shoes", "Shirts"].map((x) => (
              <button
                key={x}
                onClick={() => choose(x)}
                className={x === q ? "chip selected" : "chip"}
              >
                {t(x, x === "Shoes" ? "ጫማ" : "ሸሚዝ")}
              </button>
            ))}
          </div>
        </article>
        <article>
          <h3>
            <TextSearch size={19} />
            {t("Source evidence", "ማስረጃ")}
          </h3>
          {proof
            ? "“1,200 birr each.”"
            : t("Where did the price come from?", "ዋጋው ከየት መጣ?")}
          <button className="link" onClick={() => setProof(!proof)}>
            1,200 ETB · #02 <ArrowUpRight />
          </button>
        </article>
        <article>
          <h3>
            <PackageCheck size={19} />
            {t("Stock suggestions", "የክምችት ጥቆማ")}
          </h3>
          <div className="stockMeter">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} style={{ opacity: i < stock ? 1 : 0.15 }} />
            ))}
          </div>
          <span>
            {stock} {t("hoodies in stock", "ሁዲ በክምችት")}
          </span>
          <button
            className="chip"
            onClick={() => setStock(stock === 10 ? 7 : 10)}
          >
            {stock === 10
              ? t("Apply sample deduction −3", "ከክምችት ቀንስ −3")
              : t("Reset stock", "ክምችት መልስ")}
          </button>
        </article>
      </FeatureGrid>
      <section id="how" className="block stack">
        <div className="eyebrow">02 / {t("How it works", "አሰራር")}</div>
        <div className="steps">
          {buttons.map((b, i) => (
            <button
              key={i}
              className={stage === i ? "selected" : ""}
              onClick={() => step(i)}
            >
              0{i + 1} <b>{b}</b>
              <ChevronRight />
            </button>
          ))}
        </div>
        <div className="surface between wrap" key={stage}>
          <div className="row">
            {stage === 0 ? (
              <Copy />
            ) : stage === 1 ? (
              <ShieldCheck />
            ) : (
              <ReceiptText />
            )}
            {
              [
                steps[0].text,
                r.lines.map((l) => l.qty + " × " + l.name).join(", "),
                samples[idx].store + " · " + money(r.total) + " ETB",
              ][stage]
            }
          </div>
          <button
            className="link"
            onClick={() => (stage === 2 ? go("invoice", idx) : step(stage + 1))}
          >
            {stage === 2 ? t("Open invoice", "ደረሰኝ ክፈት") : t("Next", "ቀጣይ")}
            <ArrowRight />
          </button>
        </div>
      </section>
    </>
  );
}
function LanguagesLabel() {
  const { t } = useApp();
  return (
    <h3>
      <Languages size={19} />
      {t("Multilingual chat", "ባለብዙ ቋንቋ ውይይት")}
    </h3>
  );
}
const prompts = [
  "Cancel the red one.",
  "Make it two instead.",
  "Remove delivery.",
  "Change everything to blue.",
  "አንዱን ቲሸርት ቀይ አድርገው",
];
const exampleBase: Step = {
  id: "base",
  time: "",
  origin: "local",
  role: "Seller",
  text: "3 black tees and a red cap, delivery 150",
  actions: [
    { type: "ADD_ITEM", item: "Black tee", qty: 3, amount: 60000 },
    { type: "ADD_ITEM", item: "Red cap", qty: 1, amount: 30000 },
    { type: "SET_DELIVERY", amount: 15000 },
  ],
};
function Playground() {
  const { t, go, label } = useApp(),
    [input, set] = useState(""),
    [msg, send] = useState("");
  const choices =
    t("en", "am") === "am"
      ? ["ቀዩን ሰርዝ።", "ሁለት አድርገው።", "ራሴ እወስዳለሁ።", "ሁሉንም ሰማያዊ አድርገው።", prompts[4]]
      : prompts;
  const r = useMemo(
    () =>
      current(
        rules(
          msg
            ? [
                exampleBase,
                {
                  ...exampleBase,
                  id: "try",
                  role: "Customer",
                  origin: "pending",
                  text: msg,
                  actions: [],
                },
              ]
            : [exampleBase],
        ),
      ),
    [msg],
  );
  return (
    <section className="block split" id="playground">
      <div className="stack">
        <div className="eyebrow">03 / {t("Try a correction", "እርማት ይሞክሩ")}</div>
        <h2>{t("Change your mind.", "ሀሳብዎን ይቀይሩ።")}</h2>
        <p>
          {t(
            "Try one change at a time. This sample uses local rules on your device.",
            "የምሳሌ ትዕዛዝን ይቀይሩ። በተወሰኑ ደንቦች ይሰራል።",
          )}
        </p>
        <div className="wrap">
          {choices.map((p) => (
            <button
              className="chip"
              key={p}
              onClick={() => {
                send(p);
                set(p);
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
            if (input.trim())
              flyMessage(e.currentTarget, "#playground .surface h3.accent");
          }}
        >
          <input
            value={input}
            onChange={(e) => set(e.target.value)}
            placeholder={t("Type a correction", "እርማት ይጻፉ")}
          />
          <button className="btn sendAction" aria-label="Apply">
            <Send />
          </button>
        </form>
        <button className="link" onClick={() => go("paste")}>
          {t("Try with your own chat", "በውይይትዎ ይሞክሩ")}
          <ArrowRight />
        </button>
      </div>
      <div className="surface stack">
        <div className="between">
          <h3>{t("Sample order", "የምሳሌ ትዕዛዝ")}</h3>
          <button
            className="icon"
            aria-label="Reset"
            onClick={() => {
              set("");
              send("");
            }}
          >
            <RotateCcw />
          </button>
        </div>
        {r.lines.map((l) => (
          <div className="between" key={l.name}>
            {l.qty} × {l.name}
            <b>{l.price === null ? "—" : money(l.qty * l.price)}</b>
          </div>
        ))}
        <p>
          {t("Delivery", "ማድረሻ")} · {money(r.fee)}
        </p>
        <h3 className="accent">
          <Count value={r.total} /> ETB
        </h3>
        <small
          role="status"
          key={msg}
          className={r.issues.length ? "changeFeedback warn" : "changeFeedback"}
        >
          {msg &&
            (r.issues.length
              ? r.issues.map((a) => label(a.note)).join(" · ")
              : r.changes.map(label).join(" · "))}
        </small>
      </div>
    </section>
  );
}
function VideoDemo() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const title = t("NEGADÉ AI · Chat to invoice", "ነጋዴ AI · ከውይይት ወደ ደረሰኝ");

  return (
    <>
      <button
        type="button"
        className="watchDemo"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <CirclePlay aria-hidden />
        {t("Watch demo", "ቪዲዮውን ይመልከቱ")}
        <span className="mono">0:30</span>
      </button>
      {open && (
        <Modal
          title={title}
          close={() => {
            video.current?.pause();
            setOpen(false);
          }}
        >
          <video
            ref={video}
            className="demoVideo"
            aria-label={t(
              "Order walkthrough with English narration and captions",
              "የትዕዛዝ አሰራር በእንግሊዝኛ ድምፅና ጽሑፍ",
            )}
            src="/negade-demo-v2.mp4"
            width={1920}
            height={1080}
            controls
            playsInline
            autoPlay
          >
            <a href="/negade-demo-v2.mp4">{title}</a>
          </video>
          <div className="videoNext">
            <small>
              {t(
                "The video shows local order rules. Next, see how GPT spots a payment claim.",
                "ቪዲዮው ትዕዛዝ በመሣሪያዎ ላይ እንዴት እንደሚዘጋጅ ያሳያል። GPT የክፍያ መልእክትን እንዴት እንደሚለይ ይመልከቱ።",
              )}
            </small>
            <a href="#ai" className="link" onClick={() => setOpen(false)}>
              {t("See AI replies", "የAI መልስ ይመልከቱ")} <ArrowRight size={16} />
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}

export default function Landing() {
  const { go, t, judge } = useApp(),
    [idx, pick] = useState(0),
    [menu, show] = useState(false),
    [live, setLive] = useState(false),
    [float, scroll] = useState(false);
  useEffect(() => {
    function check() {
      scroll(window.scrollY > 40);
    }
    window.addEventListener("scroll", check);
    return () => window.removeEventListener("scroll", check);
  }, []);
  const nav = (
    <>
      <a href="#product">{t("Product", "ምርት")}</a>
      <a href="#how">{t("How it works", "አሰራር")}</a>
      <a href="#playground">{t("Try a correction", "እርማት ይሞክሩ")}</a>
      <button onClick={() => go("evaluation")}>
        {t("Evaluation", "ግምገማ")}
      </button>
      <a href="#faq">{t("FAQ", "ጥያቄዎች")}</a>
    </>
  );
  const cta = (
    <button className="btn" onClick={() => go("workspace")}>
      {t("Open Workspace", "የስራ ቦታ ክፈት")}
      <ArrowUpRight />
    </button>
  );
  return (
    <main className="landing">
      <header className={float ? "floating" : ""}>
        <div className="nav between">
          <Brand />
          <nav>{nav}</nav>
          <div className="row">
            <Switches />
            {judge ? (
              <SignOut className="accessLink" />
            ) : (
              <a href="/login" className="accessLink">
                <LogIn aria-hidden />
                {t("Log in", "ይግቡ")}
              </a>
            )}
            {cta}
            <button
              className="icon menu"
              aria-label="Menu"
              onClick={() => show(true)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {menu && (
        <Modal title="NEGADÉ AI · ነጋዴ" close={() => show(false)}>
          <div className="stack" onClick={() => show(false)}>
            {nav}
            {judge ? (
              <SignOut />
            ) : (
              <a href="/login">
                {t("Judge login & demos", "የዳኞች መግቢያና ምሳሌዎች")}
              </a>
            )}
            {cta}
          </div>
        </Modal>
      )}
      {live && (
        <Modal
          title={t("Live order check", "የትዕዛዝ ማረጋገጫ")}
          close={() => setLive(false)}
        >
          <QuickCheck compact />
        </Modal>
      )}
      <HeroSurface>
        <section className="hero">
          <div className="pitch">
            <div className="badge">
              <Weave />
              {t("Built for Ethiopian businesses", "ለኢትዮጵያ ነጋዴዎች የተሰራ")}
            </div>
            <h1>
              {t("Turn messy chats", "ውስብስብ ውይይትን")}
              <br />
              {t("into ", "ወደ ")}
              <em>{t("clear orders.", "ግልጽ ትዕዛዝ።")}</em>
            </h1>
            <p>
              {t(
                "Turn English and Amharic messages into orders and invoices. When a detail is unclear, AI can highlight the exact words and help you ask the right question.",
                "የአማርኛና የእንግሊዝኛ መልእክቶችን ወደ ትዕዛዝና ደረሰኝ ይቀይሩ። መልእክቱ ግልጽ ካልሆነ AI ቃላቱን ለይቶ ተገቢውን ጥያቄ እንዲጠይቁ ይረዳዎታል።",
              )}
            </p>
            <div className="actions">
              <button className="btn" onClick={() => go("workspace", idx)}>
                <MessagesSquare />
                {t("Try an example", "ምሳሌ ይሞክሩ")}
              </button>
              <button className="btn secondary" onClick={() => go("paste")}>
                <ScanText />
                {t("Paste my chat", "ውይይቴን ለጥፍ")}
              </button>
            </div>
            <div className="demoLinks">
              {judge && (
                <AiMode
                  chat={samples[idx].rows
                    .map((row) => row.role + ": " + row.text)
                    .join("\n")}
                />
              )}
              <a className="watchDemo" href="#ai">
                <Sparkles aria-hidden />
                {t("Try AI replies", "የAI መልስ ይሞክሩ")}
              </a>
              <VideoDemo />
              <button
                type="button"
                className="link"
                aria-haspopup="dialog"
                onClick={() => setLive(true)}
              >
                {t("Try the 800 birr correction", "የ800 ብር እርማት ይሞክሩ")}
              </button>
              <small className="row">
                <Check size={15} />
                {t("No account needed", "መለያ አያስፈልግም")}
              </small>
            </div>
          </div>
          <Demo index={idx} pick={pick} />
        </section>
      </HeroSurface>
      <div className="channels">
        <span>{t("Bring chats from", "ውይይት ከ")}</span>
        <b>
          <Send />
          Telegram
        </b>
        <b>
          <MessageCircle />
          WhatsApp
        </b>
        <b>
          <Camera />
          Instagram
        </b>
      </div>
      <div className="containerX">
        <AiDemo />
        <QuickCheck />
        <Showcase />
        <Playground />
        <section id="faq" className="block split">
          <div className="stack">
            <div className="eyebrow">04 / {t("FAQ", "ጥያቄዎች")}</div>
            <h2>{t("You stay in control.", "ውሳኔው የእርስዎ ነው።")}</h2>
            <button className="link" onClick={() => go("evaluation")}>
              <Activity />
              {t("View order tests", "የትዕዛዝ ሙከራዎችን ይመልከቱ")}
            </button>
          </div>
          <div>
            {[
              [
                t(
                  "How does the AI reply helper work?",
                  "የAI መልስ ረዳቱ እንዴት ይሠራል?",
                ),
                t(
                  "Judges can open AI Mode. Owners can open Analyze chat with GPT in Paste my chat. GPT reviews the conversation, tracks corrections and drafts a reply about the latest order. You decide what to copy.",
                  "ዳኞች የAI ሁነታን፣ ባለቤቶች ደግሞ ውይይት መለጠፊያውን ይክፈቱ። GPT ውይይቱን ይተነትናል፣ ለውጦችን ይለያል፣ የመልስ ሐሳብም ያቀርባል።",
                ),
              ],
              [
                t(
                  "Does a payment screenshot count as income?",
                  "የክፍያ ምስል እንደ ገቢ ይቆጠራል?",
                ),
                t(
                  "No. Check your own account before recording a confirmed payment.",
                  "አይቆጠርም። ክፍያ ከማረጋገጥዎ በፊት ሂሳብዎን ያረጋግጡ።",
                ),
              ],
              [
                t("Where does my data go?", "መረጃዬ የት ይቀመጣል?"),
                t(
                  "Your browser builds orders locally. Analyze with AI sends the entire chat shown in the text box through our server to OpenAI with your permission. Remove private details first.",
                  "ትዕዛዙ በአሳሽዎ ውስጥ ይዘጋጃል። በAI ሲተነትኑ ሙሉ ውይይቱ በፈቃድዎ በአገልጋያችን በኩል ወደ OpenAI ይላካል። የግል መረጃን ያስወግዱ።",
                ),
              ],
              [
                t("Who calculates the totals?", "ድምሩን ማን ያሰላል?"),
                t(
                  "Local rules calculate totals in santim. GPT cannot change an order or verify a payment. You can replay each change and click a price to see who quoted it.",
                  "ስሌቱ በሳንቲም በፕሮግራም ይከናወናል።",
                ),
              ],
            ].map(([a, b]) => (
              <details key={a}>
                <summary>
                  {a}
                  <Plus />
                  <Minus />
                </summary>
                <p>{b}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="closing stack">
          <Weave />
          <h2>
            {t(
              "Ready to organise your next order?",
              "የሚቀጥለውን ትዕዛዝ ለማደራጀት ዝግጁ ነዎት?",
            )}
          </h2>
          {cta}
        </section>
        <footer className="stack">
          <div className="between wrap">
            <Brand />
            {nav}
          </div>
          <div className="between wrap">
            <small>
              ነጋዴ AI · {t("Built by Nahom Tesfaye", "በናሆም ተስፋዬ የተሰራ")} · AIGen
              Hackathon 2026
            </small>
            <button onClick={() => go("docs")}>
              {t(
                "Privacy · Order rules · Documentation",
                "ግላዊነት · የትዕዛዝ አሰራር · ሰነዶች",
              )}
            </button>
            {git && <a href={git}>GitHub</a>}
          </div>
        </footer>
      </div>
    </main>
  );
}
