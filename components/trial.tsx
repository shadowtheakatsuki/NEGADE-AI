"use client";
import { useState } from "react";
import { Timer, Download } from "lucide-react";
import { current, parse, minor, money } from "@/lib/engine";
import { rules } from "@/lib/rules";
import { useApp, download } from "./ui";

// Fixed answer keys are independent of the parser. Pair similar tasks, alternate
// which task is assisted, and time the participant's answer rather than CPU time.
const tasks = [
  {
    chat: "Customer: Three bags\nSeller: 800 birr each\nCustomer: ሁለት ብቻ\nCustomer: I paid 1600 birr",
    expected: 160000,
  },
  {
    chat: "Customer: Four shirts\nSeller: 650 birr each\nCustomer: ሦስት ብቻ\nCustomer: I paid 1950 birr",
    expected: 195000,
  },
];
type Run = {
  task: number;
  assisted: boolean;
  seconds: number;
  answerSantim: number;
  expectedSantim: number;
  correct: boolean;
};
export default function Trial() {
  const { t } = useApp();
  const [runs, set] = useState<Run[]>([]),
    [start, time] = useState<number | null>(null),
    [answer, enter] = useState(""),
    [first, order] = useState(0),
    [mode, assist] = useState(false);
  const index = (first + runs.length) % 2,
    task = tasks[index],
    assisted = runs.length === 0 ? mode : !mode;
  function begin() {
    if (!runs.length) {
      order(Math.random() < 0.5 ? 0 : 1);
      assist(Math.random() < 0.5);
    }
    enter("");
    time(performance.now());
  }
  function clear() {
    set([]);
    time(null);
    enter("");
  }
  const result =
    start !== null && assisted ? current(rules(parse(task.chat))) : null;
  return (
    <details className="trial">
      <summary>
        <Timer size={17} /> {t("Try a timed merchant task", "የጊዜ ሙከራ ይጀምሩ")}
      </summary>
      <div className="stack">
        <small>
          {t(
            "Compare two sample chats, one by hand and one with NEGADÉ AI. Enter the final order total before payments. The timer starts when each chat opens. Results stay in this tab unless you download them.",
            "ሁለት የትዕዛዝ ምሳሌዎችን አንዱን በእጅ ሌላውን በነጋዴ AI ያወዳድሩ። ክፍያ ሳይቀነስ የትዕዛዙን ድምር ያስገቡ። ውይይቱ ሲታይ ሰዓቱ ይጀምራል። ውጤቱ በዚህ ገጽ ብቻ ይቆያል።",
          )}
        </small>
        {runs.length === 2 ? (
          <>
            <b>
              {t(
                "This session only · two different chats",
                "የዚህ ሙከራ ውጤት · ሁለት የተለያዩ ውይይቶች",
              )}
            </b>
            {runs.map((r) => (
              <div key={r.task} className="between wrap">
                <b>
                  {r.assisted ? "NEGADÉ AI" : t("Manual", "በእጅ")} ·{" "}
                  {r.seconds.toFixed(1)} s
                </b>
                <span className={r.correct ? "accent" : "warn"}>
                  {money(r.answerSantim)} ETB ·{" "}
                  {r.correct
                    ? t("Correct", "ትክክል")
                    : t("Expected ", "የሚጠበቀው ") + money(r.expectedSantim)}
                </span>
              </div>
            ))}
            <button
              className="link"
              onClick={() =>
                download(
                  "negade-trial.json",
                  JSON.stringify(
                    {
                      type: "two scripted tasks, unverified participant",
                      runs,
                    },
                    null,
                    2,
                  ),
                )
              }
            >
              <Download size={15} /> {t("Download this trial", "የሙከራ ውጤት አውርድ")}
            </button>
          </>
        ) : start === null ? (
          <button className="btn" onClick={begin}>
            {t("Start task ", "ሙከራ ጀምር ")}
            {runs.length + 1} / 2
          </button>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const n = minor(answer);
              if (!Number.isFinite(n)) return;
              set([
                ...runs,
                {
                  task: index + 1,
                  assisted,
                  seconds: Math.round((performance.now() - start) / 100) / 10,
                  answerSantim: n,
                  expectedSantim: task.expected,
                  correct: n === task.expected,
                },
              ]);
              time(null);
              enter("");
            }}
          >
            <b>{assisted ? "NEGADÉ AI" : t("Manual", "በእጅ")}</b>
            <pre>{task.chat}</pre>
            {result && (
              <b className="accent">
                {t("Suggested total", "የተጠቆመ ድምር")} ·{" "}
                {result.issues.length
                  ? t("Check order", "ይከልሱ")
                  : money(result.total) + " ETB"}
              </b>
            )}
            <label>
              {t("Order total in birr", "የትዕዛዝ ድምር በብር")}
              <input
                inputMode="decimal"
                value={answer}
                onChange={(e) => enter(e.target.value.replace(/,/g, ""))}
              />
            </label>
            <button className="btn" disabled={!Number.isFinite(minor(answer))}>
              {t("Submit total", "ድምሩን አስገባ")}
            </button>
          </form>
        )}
        {(runs.length > 0 || start !== null) && (
          <button className="link" onClick={clear}>
            {t("Clear and restart", "አጽዳና እንደገና ጀምር")}
          </button>
        )}
      </div>
    </details>
  );
}
