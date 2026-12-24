"use client";
import { useState } from "react";
import { Play, Download, FlaskConical } from "lucide-react";
import { dataset, shape, score } from "@/lib/dataset";
import { parse, current, attach, Step } from "@/lib/engine";
import { useApp, request, download } from "./ui";
type Result = {
  index: number;
  elapsed: number;
  actual?: ReturnType<typeof shape>;
  steps?: Step[];
  error?: string;
  model: string;
  date: string;
};
export default function Lab() {
  const { available, t, label } = useApp(),
    [mode, set] = useState(0),
    [batch, pick] = useState<number[]>([]),
    [results, save] = useState<Result[]>([]),
    [busy, wait] = useState(-1);
  const stats = results
    .filter((r) => r.actual)
    .map((r) => score(r.actual!, dataset[r.index].expected));
  async function run(ids: number[]) {
    if (
      mode === 1 &&
      !confirm(
        t(
          "Send these public test cases to Google Gemini?",
          "እነዚህ ምሳሌዎች ወደ Google Gemini ይላኩ?",
        ),
      )
    )
      return;
    const list = [...results];
    for (const i of ids) {
      wait(i);
      await new Promise((r) => setTimeout(r, 20));
      const start = performance.now(),
        item = dataset[i],
        messages = parse(item.chat);
      const result: Result = {
        index: i,
        elapsed: 0,
        model: "Fixture · deterministic",
        date: new Date().toISOString(),
      };
      try {
        if (mode === 1) {
          const res = await request({
            messages: messages.map(({ id, role, text }) => ({
              id,
              role,
              text,
            })),
          });
          result.model = res.model + " · " + res.version;
          result.steps = attach(messages, res);
        } else
          result.steps = messages.map((m, k) => ({
            ...m,
            origin: "sample",
            actions: item.actions[k],
          }));
        result.actual = shape(current(result.steps));
      } catch (e) {
        result.error = (e as Error).message;
        result.model = "Live request failed";
      }
      result.elapsed = performance.now() - start;
      const old = list.findIndex((r) => r.index === i);
      if (old >= 0) list.splice(old, 1);
      list.push(result);
      save([...list]);
      if (mode === 1)
        try {
          localStorage.setItem("negade.results", JSON.stringify(list));
        } catch {}
      if (result.error) break;
    }
    wait(-1);
  }
  return (
    <div className="stack screen lab">
      <div className="eyebrow">
        <FlaskConical size={16} />
        NEGADÉ / {t("Evaluation lab", "የግምገማ ማዕከል")}
      </div>
      <h2>{t("How well does NEGADÉ understand?", "ነጋዴ ምን ያህል ይረዳል?")}</h2>
      <div className="wrap">
        {[
          t("Calculation tests", "የስሌት ፈተናዎች"),
          t("Live Gemini", "ቀጥታ Gemini"),
          t("Recorded Gemini", "የተቀመጠ Gemini"),
        ].map((label, i) => (
          <button
            className={mode === i ? "chip selected" : "chip"}
            key={label}
            disabled={busy >= 0}
            onClick={() => {
              set(i);
              pick([]);
              save(
                i === 2
                  ? JSON.parse(localStorage.getItem("negade.results") || "[]")
                  : [],
              );
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p>
        {mode === 0
          ? t(
              "30 hand-authored scenarios · Replays expected events locally. Measures calculations, not model accuracy.",
              "30 በእጅ የተዘጋጁ ምሳሌዎች · የተዘጋጁ ለውጦችን በመጠቀም የስሌቱን ትክክለኛነት ብቻ ይለካል።",
            )
          : mode === 1
            ? available
              ? t(
                  "Live extraction · up to three cases at a time.",
                  "የቀጥታ ትንተና · በአንድ ጊዜ እስከ ሦስት ምሳሌዎች።",
                )
              : t(
                  "Gemini is not configured. Calculation tests remain available.",
                  "Gemini አልተዋቀረም። የስሌት ፈተናዎችን መጠቀም ይችላሉ።",
                )
            : t(
                "Latest live run stored in this browser.",
                "በዚህ አሳሽ የተቀመጠ የመጨረሻ ውጤት።",
              )}
      </p>
      <div className="between wrap">
        <b>
          {stats.length
            ? stats.length +
              " / 30 · " +
              (
                results.reduce((s, r) => s + r.elapsed, 0) / results.length
              ).toFixed(2) +
              t(" ms avg", " ሚሊሰከንድ በአማካይ")
            : t("Not yet evaluated", "ገና አልተገመገመም")}
        </b>
        <div className="wrap">
          {mode !== 2 && (
            <button
              className="btn"
              disabled={busy >= 0 || (mode === 1 && !available)}
              onClick={() =>
                run(
                  batch.length
                    ? batch
                    : mode === 0
                      ? dataset.map((_, i) => i)
                      : [0, 1, 2],
                )
              }
            >
              <Play />
              {busy >= 0
                ? t("Running #", "በመፈተሽ ላይ #") + (busy + 1)
                : batch.length
                  ? t("Run selected", "የተመረጡትን ፈትሽ")
                  : mode === 0
                    ? t("Run all 30", "30ዎቹን ፈትሽ")
                    : t("Run first 3", "የመጀመሪያዎቹን 3 ፈትሽ")}
            </button>
          )}
          <button
            disabled={!results.length}
            onClick={() =>
              download(
                "evaluation.json",
                JSON.stringify(
                  results.map((r) => ({
                    ...r,
                    expected: dataset[r.index].expected,
                  })),
                  null,
                  2,
                ),
              )
            }
          >
            <Download />
            JSON
          </button>
        </div>
      </div>
      <div className="metrics">
        {[
          t("Exact order", "ትክክለኛ ትዕዛዝ"),
          t("Products", "ምርቶች"),
          t("Quantities", "ብዛት"),
          t("Prices", "ዋጋዎች"),
          t("Order cancellation", "ስረዛ"),
          t("Clarification", "ማብራሪያ"),
          t("Calculation", "ስሌት"),
        ].map((s, i) => {
          const pct = stats.length
            ? Math.round(
                (stats.filter((a) => a[i]).length * 100) / stats.length,
              )
            : 0;
          return (
            <div key={s}>
              <small>{s}</small>
              <b>{stats.length ? pct + "%" : "—"}</b>
              <progress max={100} value={pct} />
            </div>
          );
        })}
      </div>
      <small>
        {t(
          "Exact, case-sensitive line order · amounts in santim · detection includes true negatives · failed calls excluded from accuracy.",
          "የምርት ቅደም ተከተልና የፊደል መጠን ይነጻጸራሉ። ዋጋ በሳንቲም ነው። ያልተሳኩ ጥሪዎች በትክክለኛነት መለኪያው ውስጥ አይካተቱም።",
        )}
      </small>
      {dataset.map((x, i) => {
        const r = results.find((v) => v.index === i);
        return (
          <div className="case" key={i}>
            <div className="between">
              {mode !== 2 && (
                <input
                  type="checkbox"
                  aria-label={"Select case " + (i + 1)}
                  checked={batch.includes(i)}
                  disabled={
                    !batch.includes(i) && mode === 1 && batch.length >= 3
                  }
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...batch, i]
                        : batch.filter((n) => n !== i),
                    )
                  }
                />
              )}
              <b>
                #{i + 1} · {label(x.group)}
              </b>
              {r && (
                <small
                  className={
                    r.actual && score(r.actual, x.expected)[0]
                      ? "accent"
                      : "warn"
                  }
                >
                  {r.actual && score(r.actual, x.expected)[0]
                    ? t("Match", "ተዛምዷል")
                    : t("Check", "ይከልሱ")}{" "}
                  · {r.elapsed.toFixed(2)} ms
                </small>
              )}
              {mode !== 2 && (
                <button
                  className="link"
                  disabled={busy >= 0 || (mode === 1 && !available)}
                  onClick={() => run([i])}
                >
                  {t("Run", "ፈትሽ")}
                </button>
              )}
            </div>
            <details>
              <summary>
                {x.chat.split("\n")[0]} <span>+</span>
              </summary>
              <pre>{x.chat}</pre>
              <div className="groups">
                <pre>
                  {t("Expected", "የሚጠበቅ")}
                  {"\n"}
                  {JSON.stringify(x.expected, null, 2)}
                </pre>
                <pre>
                  {t("Actual", "ውጤት")}
                  {"\n"}
                  {r?.error ||
                    JSON.stringify(r?.actual, null, 2) ||
                    t("Not yet evaluated", "ገና አልተገመገመም")}
                </pre>
              </div>
              <small>
                {r?.model} {r?.date}
              </small>
              {r?.steps?.map((s) => (
                <pre key={s.id}>
                  {s.id} · “{s.text}”{"\n"}
                  {JSON.stringify(s.actions)}
                </pre>
              ))}
            </details>
            {r?.error && <p className="danger">{r.error}</p>}
          </div>
        );
      })}
    </div>
  );
}
