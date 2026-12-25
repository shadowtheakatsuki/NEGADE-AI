"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LogOut, Sparkles } from "lucide-react";
import {
  checkAnalysis,
  estimates,
  maxChat,
  supportedChat,
  type Analysis,
} from "@/lib/clarify";
import { Modal, useApp } from "./ui";

export function SignOut({ className }: { className?: string }) {
  const { t, toast } = useApp();
  async function logout() {
    try {
      const response = await fetch("/api/judge", {
        method: "DELETE",
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) throw Error();
      location.replace("/login");
    } catch {
      toast(
        t("Couldn’t sign out. Please try again.", "መውጣት አልተቻለም። እንደገና ይሞክሩ።"),
      );
    }
  }
  return (
    <button className={className} type="button" onClick={logout}>
      <LogOut aria-hidden />
      {t("Sign out", "ውጣ")}
    </button>
  );
}

export function AiMode({
  chat,
  compact = false,
}: {
  chat: string;
  compact?: boolean;
}) {
  const { t, judge } = useApp();
  const [draft, setDraft] = useState<string | null>(null);
  if (!judge) return null;
  const title = t("AI Mode", "የAI ሁነታ");
  return (
    <>
      <button
        className={compact ? "aiLaunch chip" : "aiLaunch watchDemo"}
        type="button"
        aria-label={title}
        title={title}
        aria-haspopup="dialog"
        onClick={() => setDraft(chat)}
      >
        <Sparkles aria-hidden />
        <span>{title}</span>
      </button>
      {draft !== null &&
        createPortal(
          <Modal title={title} close={() => setDraft(null)}>
            <div className="aiTools stack">
              <label>
                {t(
                  "Review the conversation or paste your own",
                  "ውይይቱን ይከልሱ ወይም የራስዎን ይለጥፉ",
                )}
                <textarea
                  value={draft}
                  rows={6}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t("One message per line", "አንድ መልእክት በአንድ መስመር")}
                />
              </label>
              <div className="between wrap">
                <small>
                  {t(
                    "Edits here leave your order unchanged.",
                    "እዚህ ያደረጉት ለውጥ ትዕዛዙን አይቀይርም።",
                  )}
                </small>
                {draft ? (
                  <button className="link" onClick={() => setDraft("")}>
                    {t("Clear", "አጽዳ")}
                  </button>
                ) : (
                  chat && (
                    <button className="link" onClick={() => setDraft(chat)}>
                      {t("Restore chat", "ውይይት መልስ")}
                    </button>
                  )
                )}
              </div>
              <JudgeAnalysis chat={draft} />
              <SignOut className="link" />
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}

function JudgeAnalysis({ chat }: { chat: string }) {
  const { t } = useApp();
  const [quota, setQuota] = useState<{
    remaining: number;
    limit: number;
    until: number;
  }>();
  const [error, setError] = useState(0);
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/judge", {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) {
        setError(response.status);
        return;
      }
      setQuota(await response.json());
      setError(0);
    } catch {
      setError(503);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <>
      {error === 401 ? (
        <a href="/login" className="link">
          {t("Sign in again", "እንደገና ይግቡ")}
        </a>
      ) : error ? (
        <button type="button" className="chip" onClick={refresh}>
          {t("Retry connection", "እንደገና ይሞክሩ")}
        </button>
      ) : !quota ? (
        <small role="status">{t("Checking availability…", "በመፈተሽ ላይ…")}</small>
      ) : null}
      {quota && (
        <>
          <div className="judgeMeter between wrap">
            <strong role="status">
              {quota.remaining} / {quota.limit} {t("requests left", "ቀሪ ጥያቄዎች")}
            </strong>
            <small>
              {t("Through", "እስከ")}{" "}
              {new Date(quota.until - 1).toLocaleDateString("en-GB", {
                timeZone: "Africa/Addis_Ababa",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </small>
          </div>
          {quota.remaining === 0 && (
            <small>
              {t(
                "No requests remain. Your local tools still work.",
                "ቀሪ ጥያቄ የለም። ሌሎች መሣሪያዎችን መጠቀም ይችላሉ።",
              )}
            </small>
          )}
          {chat.trim() && (
            <AnalyzeChat
              key={chat}
              chat={chat}
              judge
              refresh={refresh}
              exhausted={quota.remaining === 0 || !!error}
            />
          )}
        </>
      )}
    </>
  );
}

export default function Clarifier({ chat }: { chat: string }) {
  const { t, judge: signedIn } = useApp();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState<boolean>();
  const [judge, setJudge] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!open || signedIn) return;
    const ctrl = new AbortController();
    setReady(undefined);
    const timer = setTimeout(() => ctrl.abort(), 9000);
    let current = true;
    fetch("/api/clarify", { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (!ctrl.signal.aborted) {
          setJudge(data.judge === true);
          setReady(data.available === true);
        }
      })
      .catch(() => {
        if (current) setReady(false);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      current = false;
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [open, attempt, signedIn]);
  return (
    <details
      className="clarifier"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <Sparkles size={16} />
        {signedIn
          ? t("AI Mode", "የAI ሁነታ")
          : t("Analyze chat with GPT", "ውይይቱን በGPT ይተንትኑ")}{" "}
        <small>{t("Optional", "አማራጭ")}</small>
      </summary>
      {open &&
        (signedIn || ready ? (
          <div className="stack">
            {signedIn || judge ? (
              <JudgeAnalysis key={chat} chat={chat} />
            ) : (
              <AnalyzeChat chat={chat} />
            )}
          </div>
        ) : (
          <div className="stack" role="status">
            {ready === false
              ? t(
                  "Couldn’t connect to the reply helper. Check again or create your order locally.",
                  "ከመልስ ረዳቱ ጋር መገናኘት አልተቻለም። እንደገና ይሞክሩ ወይም ትዕዛዙን በመሣሪያዎ ላይ ይፍጠሩ።",
                )
              : t("Checking availability…", "በመፈተሽ ላይ…")}
            {ready === false && (
              <button
                type="button"
                className="chip"
                onClick={() => retry(attempt + 1)}
              >
                {t("Check again", "እንደገና ይፈትሹ")}
              </button>
            )}
          </div>
        ))}
    </details>
  );
}

function AnalyzeChat({
  chat,
  judge = false,
  refresh,
  exhausted,
}: {
  chat: string;
  judge?: boolean;
  refresh?: () => void;
  exhausted?: boolean;
}) {
  const { t, am } = useApp();
  const [result, setResult] = useState<Analysis | null>(null);
  const [status, setStatus] = useState(0);
  const [allowed, consent] = useState(false);
  const code = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function ask() {
    if (
      !allowed ||
      exhausted ||
      (!judge && !code.current) ||
      !supportedChat(chat) ||
      active.current
    )
      return;
    const owner = code.current?.value || "";
    if (
      !judge &&
      (!/^[A-Za-z0-9_-]{24,128}$/.test(owner) || owner.startsWith("sk-"))
    ) {
      if (code.current) code.current.value = "";
      consent(false);
      setStatus(403);
      return;
    }
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 52000);
    active.current = ctrl;
    setStatus(1);
    consent(false);
    try {
      const r = await fetch("/api/clarify", {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          ...(judge ? { "x-negade-judge": "1" } : { "x-negade-code": owner }),
        },
        body: JSON.stringify({ chat, lang: am ? "am" : "en", consent: true }),
      });
      if (!r.ok) {
        if (r.status === 403 && code.current) code.current.value = "";
        setStatus(r.status);
        return;
      }
      const result = checkAnalysis(await r.json());
      setResult(result);
      setStatus(result ? 0 : 502);
    } catch {
      setStatus(502);
    } finally {
      clearTimeout(timeout);
      active.current = null;
      refresh?.();
    }
  }
  if (result)
    return (
      <Report
        result={result}
        again={exhausted ? undefined : () => setResult(null)}
      />
    );
  return (
    <>
      <small>
        {t(
          "GPT reviews the full chat for items, changes, payments and delivery, then drafts a reply. Remove private details first.",
          "GPT ሙሉ ውይይቱን አንብቦ ዕቃዎችን፣ ለውጦችን፣ ክፍያና አቅርቦትን ይለያል፤ መልስም ያዘጋጃል። የግል መረጃን ያስወግዱ።",
        )}
      </small>
      {!judge && (
        <label>
          {t(
            "Owner code · never enter an API key",
            "የባለቤት ኮድ · የAPI ቁልፍ አያስገቡ",
          )}
          <input
            ref={code}
            type="password"
            autoComplete="off"
            disabled={status === 1}
            maxLength={128}
          />
        </label>
      )}
      {status >= 400 && (
        <small role="alert">
          {status === 403 ? (
            judge ? (
              <a href="/login">{t("Sign in again", "እንደገና ይግቡ")}</a>
            ) : (
              t(
                "Check your owner code and try again.",
                "የባለቤት ኮዱን አረጋግጠው እንደገና ይሞክሩ።",
              )
            )
          ) : status === 429 ? (
            t(
              "Check your quota or try again later.",
              "ቀሪ ጥያቄዎችን ያረጋግጡ ወይም ቆይተው ይሞክሩ።",
            )
          ) : status === 400 || status === 413 ? (
            t(
              "Remove any credentials or shorten the conversation.",
              "የይለፍ ኮዶችን ያስወግዱ ወይም ውይይቱን ያሳጥሩ።",
            )
          ) : (
            t(
              "Analysis failed. Your chat is still here. Check the box to retry.",
              "ትንታኔው አልተሳካም። ውይይቱ አለ። ዳግም ለመሞከር ሳጥኑን ያመልክቱ።",
            )
          )}
        </small>
      )}
      {!supportedChat(chat) ? (
        <small role="alert" className="warn">
          {chat.length > maxChat
            ? t(
                "Shorten the chat to 8,000 characters. Nothing has been sent.",
                "ውይይቱን እስከ 8,000 ፊደላት ያሳጥሩ። ምንም አልተላከም።",
              )
            : t("Remove API keys before sharing.", "የAPI ቁልፍ ያስወግዱ።")}
        </small>
      ) : (
        <label className="row aiConsent">
          <input
            type="checkbox"
            checked={allowed}
            disabled={status === 1 || exhausted}
            onChange={(e) => consent(e.target.checked)}
          />
          {judge
            ? t(
                "I have permission to send this entire chat to OpenAI for one judge request.",
                "ሙሉ ውይይቱን በአንድ የዳኛ ጥያቄ ወደ OpenAI ለመላክ ፈቃድ አለኝ።",
              )
            : t(
                "I have permission to send this entire chat to OpenAI once. API charges apply.",
                "ሙሉ ውይይቱን ወደ OpenAI አንድ ጊዜ ለመላክ ፈቃድ አለኝ። ክፍያ አለው።",
              )}
        </label>
      )}
      <button
        type="button"
        className="btn primary"
        disabled={exhausted || !allowed || !supportedChat(chat) || status === 1}
        onClick={ask}
      >
        <Sparkles size={16} aria-hidden />
        {status === 1
          ? t("Analyzing conversation…", "ውይይቱን በመተንተን ላይ…")
          : status >= 400
            ? t("Retry once", "እንደገና ላክ")
            : t("Analyze with AI", "በAI ይተንትኑ")}
      </button>
    </>
  );
}

function Report({
  result: a,
  again,
}: {
  result: Analysis;
  again?: () => void;
}) {
  const { t, toast } = useApp();
  const field = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, []);
  const { subtotal, total, balance, conflict } = estimates(a);
  const price = (n: number) =>
    n.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ETB";
  const unknown = t("Unknown", "አልታወቀም");
  async function copy() {
    if (!field.current) return;
    try {
      await navigator.clipboard.writeText(field.current.value);
      toast(t("Reply copied", "መልሱ ተቀድቷል"));
    } catch {
      field.current.focus();
      field.current.select();
      toast(t("Select Copy to copy the reply.", "መልሱን ለመቅዳት ቅዳ ይምረጡ።"));
    }
  }
  return (
    <div className="hintCard aiReport stack">
      <h3 ref={heading} tabIndex={-1}>
        {t("AI order summary", "የAI ትዕዛዝ ማጠቃለያ")}
        {a.customer ? " · " + a.customer : ""}
      </h3>
      {a.items.length > 0 ? (
        <dl className="aiReceipt">
          {a.items.map((i, k) => (
            <div key={k}>
              <dt>
                {i.quantity ?? "?"} × {i.name}
              </dt>
              <dd>
                {i.unitPrice === null
                  ? unknown
                  : price(i.unitPrice) + " " + t("each", "በአንድ")}
              </dd>
            </div>
          ))}
          <div>
            <dt>{t("Subtotal", "የዕቃ ድምር")}</dt>
            <dd>{subtotal === null ? unknown : price(subtotal / 100)}</dd>
          </div>
          <div>
            <dt>{t("Delivery fee", "የማድረሻ ክፍያ")}</dt>
            <dd>{a.deliveryFee === null ? unknown : price(a.deliveryFee)}</dd>
          </div>
          {a.adjustment !== 0 && (
            <div>
              <dt>{t("Adjustments", "ማስተካከያ")}</dt>
              <dd>{a.adjustment === null ? unknown : price(a.adjustment)}</dd>
            </div>
          )}
          <div className="aiSum">
            <dt>{t("Estimated total", "ግምታዊ ድምር")}</dt>
            <dd>{total === null ? unknown : price(total / 100)}</dd>
          </div>
          {a.reportedPaid !== null && (
            <div>
              <dt>{t("Reported paid", "ተከፍሏል የተባለ")}</dt>
              <dd>{price(a.reportedPaid)}</dd>
            </div>
          )}
          {balance !== null && (
            <div>
              <dt>
                {balance < 0
                  ? t("Possible overpayment", "ተጨማሪ ክፍያ")
                  : t("Estimated balance", "ግምታዊ ቀሪ")}
              </dt>
              <dd>{price(Math.abs(balance) / 100)}</dd>
            </div>
          )}
        </dl>
      ) : (
        <small>{t("No active items identified.", "የታዘዘ ዕቃ አልተለየም።")}</small>
      )}
      {conflict && (
        <strong className="warn">
          {t(
            "The amounts disagree. Check the prices before invoicing.",
            "ድምሩ አይዛመድም። ደረሰኝ ከማዘጋጀትዎ በፊት ዋጋዎቹን ያረጋግጡ።",
          )}
        </strong>
      )}
      {[
        [t("Delivery or pickup", "ማድረሻ ወይም መውሰጃ"), a.delivery],
        [t("Payment", "ክፍያ"), a.paymentNote],
        [t("What changed", "ለውጦች"), a.changes.join("\n")],
        [t("Still needed", "የጎደለ መረጃ"), a.missing.join("\n")],
      ].map(
        ([label, value]) =>
          value && (
            <div className="aiFact" key={label}>
              <b>{label}</b>
              {value}
            </div>
          ),
      )}
      <small>
        {t(
          "Review this estimate and verify payments in your account. Your saved order is unchanged.",
          "ግምቱን ይከልሱ፣ ክፍያዎችንም በሂሳብዎ ያረጋግጡ። ትዕዛዝዎ አልተቀየረም።",
        )}
      </small>
      <label>
        {t(
          "Suggested reply · edit before copying",
          "የመልስ ሐሳብ · ከመቅዳትዎ በፊት ያርሙ",
        )}
        <textarea ref={field} defaultValue={a.reply} rows={4} />
      </label>
      <div className="between wrap">
        <button className="chip" type="button" onClick={copy}>
          {t("Copy reply", "መልሱን ቅዳ")}
        </button>
        {again && (
          <button className="link" type="button" onClick={again}>
            {t("Ask again", "እንደገና ጠይቅ")}
          </button>
        )}
      </div>
    </div>
  );
}
