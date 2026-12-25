"use client";
import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { checkHint, questions, supportedLine, type Hint } from "@/lib/clarify";
import { useApp } from "./ui";

export default function Clarifier({ chat }: { chat: string }) {
  const { t, am } = useApp();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState<boolean>();
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    fetch("/api/clarify", { cache: "no-store", signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        if (!ctrl.signal.aborted) setReady(data.available === true);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setReady(false);
      });
    return () => ctrl.abort();
  }, [open]);
  const lines = chat
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const [index, select] = useState(lines.length - 1);
  return (
    <details
      className="clarifier"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <Sparkles size={16} />
        {t("Suggest a reply with GPT", "በGPT የመልስ ሐሳብ ያግኙ")}{" "}
        <small>{t("Optional", "አማራጭ")}</small>
      </summary>
      {open &&
        (ready ? (
          <div className="stack">
            {lines.length > 1 && (
              <label>
                {t("Choose one message", "አንድ መልእክት ይምረጡ")}
                <select
                  value={index}
                  onChange={(e) => select(Number(e.target.value))}
                >
                  {lines.map((l, i) => (
                    <option value={i} key={i}>
                      {i + 1} · {l.slice(0, 46)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Suggestion key={index} line={lines[index]} am={am} />
          </div>
        ) : (
          <p role="status">
            {ready === false
              ? t(
                  "GPT is unavailable here. Create your order with local rules.",
                  "GPT አይገኝም። ትዕዛዙን በመሣሪያዎ ላይ ይፍጠሩ።",
                )
              : t("Checking availability…", "በመፈተሽ ላይ…")}
          </p>
        ))}
    </details>
  );
}

function Suggestion({ line, am }: { line: string; am: boolean }) {
  const { t, setGptReady } = useApp();
  const [text, change] = useState(line);
  const [hint, setHint] = useState<Hint | null>(null);
  const [status, setStatus] = useState(0);
  const [allowed, consent] = useState(false);
  const code = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function ask() {
    if (!allowed || !code.current || !supportedLine(text) || active.current)
      return;
    if (
      !/^[A-Za-z0-9_-]{24,128}$/.test(code.current.value) ||
      code.current.value.startsWith("sk-")
    ) {
      code.current.value = "";
      consent(false);
      setStatus(403);
      return;
    }
    const ctrl = new AbortController();
    active.current = ctrl;
    setStatus(1);
    const owner = code.current.value;
    code.current.value = "";
    consent(false);
    try {
      const r = await fetch("/api/clarify", {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json", "x-negade-code": owner },
        body: JSON.stringify({ line: text, consent: true }),
      });
      if (!r.ok) {
        setGptReady(false);
        setStatus(r.status);
        return;
      }
      const result = checkHint(await r.json(), text);
      setGptReady(!!result);
      setHint(result);
      setStatus(result ? 0 : 502);
    } catch {
      setGptReady(false);
      setStatus(502);
    } finally {
      active.current = null;
    }
  }
  return (
    <>
      <label>
        {t(
          "Preview · remove names and contact details",
          "ስምና የግንኙነት መረጃ ያስወግዱ",
        )}
        <input
          value={text}
          disabled={status === 1}
          onChange={(e) => {
            change(e.target.value);
            consent(false);
            setHint(null);
            setStatus(0);
          }}
        />
      </label>
      {hint ? (
        <div className="hintCard stack">
          <small>
            {t("GPT highlighted", "GPT የለየው")} “{hint.quote}”
          </small>
          <label>
            {t(
              "Edit before copying · order unchanged",
              "ከመቅዳትዎ በፊት ያርሙ። ትዕዛዙ አልተቀየረም።",
            )}
            <textarea
              rows={3}
              defaultValue={questions[hint.topic][am ? 1 : 0]}
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>
        </div>
      ) : (
        <>
          <small>
            {t(
              "GPT selects a topic. NEGADÉ drafts the question locally. Only share text you have permission to send.",
              "GPT ርዕሱን ይመርጣል። ነጋዴ ጥያቄውን ያዘጋጃል። ፈቃድ ያለዎትን ጽሑፍ ብቻ ያጋሩ።",
            )}
          </small>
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
          <label className="row">
            <input
              type="checkbox"
              checked={allowed}
              disabled={status === 1}
              onChange={(e) => consent(e.target.checked)}
            />
            {t(
              "I agree to send this preview to OpenAI once. API charges apply.",
              "ይህን ጽሑፍ አንድ ጊዜ ለOpenAI ለመላክ ተስማምቻለሁ። ክፍያ አለው።",
            )}
          </label>
          {!supportedLine(text) && (
            <small className="warn">
              {t(
                "Remove any API keys and limit the message to 600 bytes.",
                "ጽሑፉን እስከ 600 ባይት ያሳጥሩ።",
              )}
            </small>
          )}
          <button
            type="button"
            className="btn secondary"
            disabled={!allowed || !supportedLine(text) || status === 1}
            onClick={ask}
          >
            <Sparkles size={16} />
            {status === 1
              ? t("Checking…", "በመፈተሽ ላይ…")
              : t("Send preview once", "አንድ ጊዜ ላክ")}
          </button>
          {status >= 400 && (
            <small role="alert">
              {status === 429
                ? t("Request limit reached.", "የጥያቄ ገደቡ ተደርሷል።")
                : status === 403
                  ? t("Check your owner code.", "የባለቤት ኮዱን ያረጋግጡ።")
                  : t(
                      "No verified suggestion. You can still create an order locally.",
                      "ምክር አልተገኘም። ትዕዛዝ በመሣሪያዎ ላይ መፍጠር ይችላሉ።",
                    )}
            </small>
          )}
        </>
      )}
    </>
  );
}
