"use client";
import { useState } from "react";
import { Play, Download, FlaskConical } from "lucide-react";
import { dataset, shape, score } from "@/lib/dataset";
import { parse, current, Step } from "@/lib/engine";
import { rules } from "@/lib/rules";
import { useApp, download } from "./ui";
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
  const { t, label } = useApp(),
    [batch, pick] = useState<number[]>([]),
    [results, save] = useState<Result[]>([]),
    [busy, wait] = useState(-1);
  const stats = results
    .filter((r) => r.actual)
    .map((r) => score(r.actual!, dataset[r.index].expected));
  async function run(ids: number[]) {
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
        model: "NEGADÉ",
        date: new Date().toISOString(),
      };
      try {
        result.steps = rules(messages);
        result.actual = shape(current(result.steps));
      } catch (e) {
        result.error = (e as Error).message;
        result.model = "Error";
      }
      result.elapsed = performance.now() - start;
      const old = list.findIndex((r) => r.index === i);
      if (old >= 0) list.splice(old, 1);
      list.push(result);
      save([...list]);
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
      <p>
        {t(
          "Run 30 example chats through the same order tools used in the workspace. Each result is compared with an expected order. These checks cover the examples below.",
          "30 የውይይት ምሳሌዎችን በስራ ቦታው ላይ በሚጠቀሙት መሣሪያ ይፈትሹ። ውጤቱ ከሚጠበቀው ትዕዛዝ ጋር ይነጻጸራል።",
        )}
      </p>
      <div className="between wrap">
        <b>
          {results.length
            ? stats.filter((row) => row[0]).length +
              " / " +
              results.length +
              t(" matched · ", " ተዛምደዋል · ") +
              (
                results.reduce((s, r) => s + r.elapsed, 0) / results.length
              ).toFixed(2) +
              t(" ms avg", " ሚሊሰከንድ በአማካይ")
            : t("Not yet evaluated", "ገና አልተገመገመም")}
        </b>
        <div className="wrap">
          <button
            className="btn"
            disabled={busy >= 0}
            onClick={() => run(batch.length ? batch : dataset.map((_, i) => i))}
          >
            <Play />
            {busy >= 0
              ? t("Running #", "በመፈተሽ ላይ #") + (busy + 1)
              : batch.length
                ? t("Run selected", "የተመረጡትን ፈትሽ")
                : t("Run all 30", "30ዎቹን ፈትሽ")}
          </button>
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
              <input
                type="checkbox"
                aria-label={"Select case " + (i + 1)}
                checked={batch.includes(i)}
                disabled={busy >= 0}
                onChange={(e) =>
                  pick(
                    e.target.checked
                      ? [...batch, i]
                      : batch.filter((n) => n !== i),
                  )
                }
              />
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
              <button
                className="link"
                disabled={busy >= 0}
                onClick={() => run([i])}
              >
                {t("Run", "ፈትሽ")}
              </button>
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
