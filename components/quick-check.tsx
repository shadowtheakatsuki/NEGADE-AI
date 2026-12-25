"use client";
import { useState, useMemo } from "react";
import { ArrowRight, RotateCcw, ScanLine } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useApp } from "./ui";
import { parse, replay, money } from "@/lib/engine";
import { rules } from "@/lib/rules";
import { estimate, latestChange } from "@/lib/impact";

const original = "Three bags at 800 birr each, please.";
const corrections = ["ሁለት ብቻ", "Just one", "፬ ብቻ", "2 or 3?"];
// Render the pack count directly from the parsed order.
function Parcels({ qty }: { qty: number }) {
  const quiet = useReducedMotion();
  return (
    <div className="bagRun" aria-hidden="true">
      <AnimatePresence initial={false}>
        {Array.from({ length: Math.min(qty, 5) }, (_, i) => (
          <motion.svg
            key={i}
            width="34"
            height="38"
            viewBox="0 0 34 38"
            fill="none"
            initial={
              quiet ? false : { opacity: 0, scale: 0.55, y: 9, rotate: -9 }
            }
            animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
            exit={
              quiet
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.54, y: -9, rotate: 9 }
            }
            transition={
              quiet
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 465,
                    damping: 25,
                    delay: i * 0.018,
                  }
            }
          >
            <path
              d="M10 14V8a7 7 0 0 1 14 0v6"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path d="M4 10h26l2 24q0 2-2 2H4q-2 0-2-2Z" fill="currentColor" />
            <path d="M3 25h28M3 29h28" stroke="var(--surface)" opacity=".6" />
            <path d="m17 19 7 8-7 7-7-7Z" fill="var(--surface)" />
            <path d="m17 23 3.5 4-3.5 3.5-3.5-3.5Z" fill="currentColor" />
          </motion.svg>
        ))}
      </AnimatePresence>
      {qty > 5 && <b>+{qty - 5}</b>}
    </div>
  );
}
export default function QuickCheck({ compact = false }: { compact?: boolean }) {
  const section = compact ? "liveSheet" : "check";
  const quiet = useReducedMotion();
  const { t, go } = useApp();
  const [typed, edit] = useState(corrections[0]),
    [applied, apply] = useState(corrections[0]);
  const { order, change } = useMemo(() => {
    const states = replay(rules(parse(original + "\n" + applied)));
    return { order: states.at(-1)!, change: latestChange(states) };
  }, [applied]);
  const line = order.lines[0];
  const ok =
    order.lines.length === 1 &&
    line?.proposed &&
    order.issues.every((i) => i.proposalFor) &&
    line.refs.qty === 1 &&
    line.refs.name === 0 &&
    !order.claimed &&
    order.state !== "Cancelled" &&
    estimate(order) !== null;
  function pick(word: string) {
    edit(word);
    apply(word);
  }
  return (
    <section
      id={section}
      className="quickCheck"
      aria-labelledby={section + "Heading"}
    >
      <div className="stack">
        <div className="eyebrow">
          <ScanLine size={17} />
          {t("Live order check", "የትዕዛዝ ማረጋገጫ")}
        </div>
        <h2 id={section + "Heading"}>
          {t("Two words can change the bill.", "ሁለት ቃላት ሂሳቡን ሊቀይሩ ይችላሉ።")}
        </h2>
        <div className="checkBubble">{original}</div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) apply(typed.trim());
          }}
        >
          <input
            aria-label={t("Customer follow-up", "ተጨማሪ የደንበኛ መልእክት")}
            maxLength={140}
            value={typed}
            onChange={(e) => edit(e.target.value)}
          />
          <button className="btn" disabled={!typed.trim()}>
            {t("Check", "ፈትሽ")} <ArrowRight size={16} />
          </button>
        </form>
        <div className="wrap choiceRail">
          {corrections.map((c) => (
            <button
              key={c}
              className="chip"
              aria-pressed={c === applied}
              onClick={() => pick(c)}
            >
              {c === applied && (
                <motion.span
                  className="choiceGlide"
                  layoutId={section + "-correction"}
                  transition={
                    quiet
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 480, damping: 33 }
                  }
                />
              )}
              <span>{c}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="checkPaper stack">
        <div className="between">
          <small>{t("Draft estimate", "የዋጋ ግምት")} · ETB</small>
          <button
            onClick={() => pick(corrections[0])}
            aria-label={t("Reset estimate", "የዋጋ ግምቱን ይመልሱ")}
          >
            <RotateCcw size={17} />
          </button>
        </div>
        <div className="stack" aria-live="polite">
          <div className="between wrap">
            <b className="checkQuote" key={applied}>
              “{applied}”
            </b>
            {ok && <Parcels qty={line.qty} />}
          </div>
          {ok ? (
            <>
              <div className="between">
                <span>
                  {line.qty} × {t("Bag", "ቦርሳ")} ·{" "}
                  {money(line.proposed!.amount)}
                </span>
                {change && <s>{money(change.before)}</s>}
              </div>
              <div className="between checkSum">
                <strong key={estimate(order)!}>
                  {money(estimate(order)!)}
                </strong>
                {change && (
                  <b key={change.delta}>
                    {change.delta > 0 ? "+" : ""}
                    {money(change.delta)} ETB
                  </b>
                )}
              </div>
              <small>
                {t(
                  "Price quoted by the customer. The merchant must approve it before invoicing.",
                  "ዋጋውን የጠቀሰው ደንበኛው ነው። ደረሰኝ ከመዘጋጀቱ በፊት ሻጩ ማረጋገጥ አለበት።",
                )}
              </small>
            </>
          ) : (
            <p className="warn">
              {t(
                "Check with the customer before quoting a new total. Try a clear quantity change.",
                "ድምሩን ከመቀየር በፊት ብዛቱን ከደንበኛው ጋር ያረጋግጡ።",
              )}
            </p>
          )}
        </div>
        <div className="between wrap">
          <small>
            {t("Local rules · no upload", "የመሣሪያዎ ደንቦች · ውይይቱ አይላክም")}
          </small>
          <button className="link" onClick={() => go("evaluation")}>
            {t("Test the rules", "ደንቦቹን ፈትሽ")} <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
