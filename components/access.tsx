"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  Copy,
  KeyRound,
} from "lucide-react";
import { Brand, Switches, useApp } from "./ui";
const endpoint = "/api/judge";

function ends(until: number) {
  return new Date(until - 1).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Addis_Ababa",
  });
}
async function call(method: string, headers?: Record<string, string>) {
  return fetch(endpoint, {
    method,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
}

function Invitations() {
  const { t } = useApp();
  const [list, setList] = useState<{ key: string; until: number }>();
  const [error, setError] = useState("");
  const [copied, mark] = useState(-1);
  const owner = useRef<HTMLInputElement>(null);
  async function reveal() {
    const code = owner.current!.value.trim();
    owner.current!.value = "";
    setError("");
    try {
      if (!code || code.startsWith("sk-")) throw Error();
      const res = await call("POST", { "x-negade-code": code });
      if (!res.ok) throw Error();
      setList(await res.json());
    } catch {
      setError(
        t(
          "Check your owner code and the judging dates.",
          "የባለቤት ኮዱንና የግምገማ ጊዜውን ያረጋግጡ።",
        ),
      );
    }
  }
  return (
    <details
      className="inviteList"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          setList(undefined);
          mark(-1);
          setError("");
          if (owner.current) owner.current.value = "";
        }
      }}
    >
      <summary>
        <KeyRound size={15} />
        {t("Organizer · Shared judge key", "አዘጋጅ · የጋራ የዳኞች ኮድ")}
      </summary>
      {!list ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void reveal();
          }}
        >
          <label>
            {t("Owner code", "የባለቤት ኮድ")}
            <input
              type="password"
              autoComplete="off"
              ref={owner}
              required
              maxLength={128}
            />
          </label>
          <button className="chip">{t("Show judge key", "የዳኞች ኮድ አሳይ")}</button>
          {error && <small role="alert">{error}</small>}
        </form>
      ) : (
        <div className="stack">
          <p>
            {t(
              "Share this key or link with all judges. Valid through",
              "ይህንን ኮድ ወይም አገናኝ ለሁሉም ዳኞች ያጋሩ። የመጨረሻ ቀን",
            )}{" "}
            {ends(list.until)}.
          </p>
          <code>{list.key}</code>
          <div className="wrap">
            {[list.key, location.origin + "/login#judge=" + list.key].map(
              (value, i) => (
                <button
                  key={i}
                  className="chip"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(value);
                      mark(i);
                    } catch {
                      window.prompt(t("Copy for judges", "ለዳኞች ይቅዱ"), value);
                    }
                  }}
                >
                  {copied === i ? (
                    <>
                      <Check />
                      {t("Copied", "ተቀድቷል")}
                    </>
                  ) : (
                    <>
                      <Copy />
                      {i ? t("Copy link", "አገናኝ ቅዳ") : t("Copy key", "ኮድ ቅዳ")}
                    </>
                  )}
                </button>
              ),
            )}
          </div>
        </div>
      )}
    </details>
  );
}

function Login() {
  const { t } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [busy, wait] = useState(false),
    [error, setError] = useState(""),
    [filled, fill] = useState(false);
  useEffect(() => {
    const invite = new URLSearchParams(location.hash.slice(1)).get("judge");
    if (invite && input.current) {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      input.current.value = invite;
      fill(true);
    }
  }, []);
  async function login() {
    if (busy) return;
    wait(true);
    setError("");
    try {
      const code = input.current!.value.trim().split("#judge=").pop() || "";
      if (!/^[A-Z2-9]{4}(?:-[A-Z2-9]{4}){3}$/i.test(code)) throw Error("pass");
      const response = await call("POST", { "x-judge-invite": code });
      if (!response.ok)
        throw Error(response.status === 403 ? "pass" : "connection");
      location.replace("/judge");
    } catch (e) {
      setError(
        e instanceof Error && e.message === "pass"
          ? t(
              "This invite is invalid or expired. Ask the organizer for a new link.",
              "ይህ ግብዣ ልክ አይደለም ወይም ጊዜው አልፏል። አዲስ አገናኝ ይጠይቁ።",
            )
          : t(
              "Couldn’t sign in. Please try again.",
              "መግባት አልተቻለም። እንደገና ይሞክሩ።",
            ),
      );
      wait(false);
    }
  }
  return (
    <div className="accessBody">
      <div className="accessTitle">
        <span className="eyebrow">
          {t("NEGADÉ AI · Order assistant", "ነጋዴ AI · የትዕዛዝ ረዳት")}
        </span>
        <h1>{t("How would you like to explore?", "እንዴት መሞከር ይፈልጋሉ?")}</h1>
      </div>
      <div className="modeGrid">
        <form
          className="surface stack"
          onSubmit={(e) => {
            e.preventDefault();
            void login();
          }}
        >
          <div className="modeIcon">
            <BadgeCheck />
          </div>
          <h2>{t("Judge Mode", "የዳኛ ገጽ")}</h2>
          <p>
            {t(
              "Use the shared judge key to try live GPT. Each browser gets up to 10 requests from a shared pool of 100.",
              "በጋራ የዳኞች ኮድ GPTን ይሞክሩ። ከ100 የጋራ ጥያቄዎች በአንድ አሳሽ እስከ 10 ጥያቄዎች ይፈቀዳሉ።",
            )}
          </p>
          <label>
            {filled
              ? t("Invitation loaded", "ግብዣው ገብቷል")
              : t("Shared judge key or link", "የዳኛ ኮድ ወይም የግብዣ አገናኝ")}
            <input
              ref={input}
              required
              type="password"
              maxLength={512}
              autoComplete="off"
              placeholder={t("Paste the judge key", "ግብዣዎን ይለጥፉ")}
              onChange={() => {
                fill(false);
                setError("");
              }}
            />
          </label>
          {error && (
            <small role="alert" className="warn">
              {error}
            </small>
          )}
          <button className="btn" disabled={busy}>
            {busy
              ? t("Signing in…", "በመግባት ላይ…")
              : t("Enter Judge Mode", "ወደ ዳኛ ገጽ ይግቡ")}{" "}
            <ArrowRight />
          </button>
        </form>
        <section className="surface stack">
          <div className="modeIcon">
            <BookOpen />
          </div>
          <h2>{t("Demo Mode", "የምሳሌ ገጽ")}</h2>
          <p>
            {t(
              "Explore prepared AI replies and replay a shop order from the first message to the invoice.",
              "የተዘጋጁ የAI መልሶችን ይመልከቱ። ትዕዛዝን ከመጀመሪያው መልእክት እስከ ደረሰኝ ይከታተሉ።",
            )}
          </p>
          <div className="stack modeNotes">
            <span>
              <Check />
              {t("No sign-in or API charges", "መግባት ወይም ክፍያ አያስፈልግም")}
            </span>
            <span>
              <Check />
              {t("English and Amharic examples", "የእንግሊዝኛና የአማርኛ ምሳሌዎች")}
            </span>
          </div>
          <Link href="/#ai" className="btn secondary">
            {t("Explore demos", "ምሳሌዎችን ይመልከቱ")} <ArrowRight />
          </Link>
        </section>
      </div>
      <Invitations />
    </div>
  );
}

export default function Access() {
  return (
    <main className="accessPage">
      <header className="between">
        <Brand />
        <div className="row">
          <Switches />
        </div>
      </header>
      <Login />
    </main>
  );
}
