"use client";
import { useState } from "react";
import { Play, Download, FlaskConical } from "lucide-react";
import Trial from "./trial";
import { categories, dataset, shape, score } from "@/lib/dataset";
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
  const stats = results.map((r) =>
    r.actual ? score(r.actual, dataset[r.index].expected) : [],
  );
  const groups = categories.map((group) => {
    const cases = dataset.flatMap((data, i) =>
      data.group === group ? [i] : [],
    );
    const checked = results.filter((r) => cases.includes(r.index));
    const passed = checked.filter(
      (r) => r.actual && score(r.actual, dataset[r.index].expected)[0],
    ).length;
    return {
      group,
      cases,
      passed,
      tested: checked.length,
      failed: checked.length - passed,
      available: cases.length,
    };
  });
  const matched = stats.filter((row) => row[0]).length;
  function report() {
    return {
      scope: "hand-written regression cases only",
      tested: results.length,
      passed: matched,
      failed: results.length - matched,
      available: dataset.length,
      groups: groups.map(({ group, passed, tested, failed, available }) => ({
        group,
        passed,
        tested,
        failed,
        available,
      })),
      results: results.map(
        ({ index, actual, elapsed, error, date, model }) => ({
          caseNumber: index + 1,
          group: dataset[index].group,
          chat: dataset[index].chat,
          expected: dataset[index].expected,
          actual: actual ?? null,
          passed: actual ? score(actual, dataset[index].expected)[0] : false,
          error,
          elapsed,
          date,
          model,
        }),
      ),
    };
  }
  async function run(ids: number[]) {
    const list = [...results];
    for (const i of ids) {
      wait(i);
      await new Promise((r) => setTimeout(r, 20));
      const start = performance.now(),
        item = dataset[i];
      const result: Result = {
        index: i,
        elapsed: 0,
        model: "NEGADÉ AI · local rules",
        date: new Date().toISOString(),
      };
      try {
        result.steps = rules(parse(item.chat));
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
        NEGADÉ AI / {t("Evaluation lab", "የግምገማ ማዕከል")}
      </div>
      <h2>
        {t("How well do the order rules work?", "የትዕዛዝ ደንቦቹ ምን ያህል ይሠራሉ?")}
      </h2>
      <p>
        {t(
          "Test the same local rules used in the workspace against 50 written examples. Scores apply only to these examples. Try a timed task to compare your own results.",
          "50 የውይይት ምሳሌዎችን በስራ ቦታው ላይ በሚጠቀሙት መሣሪያ ይፈትሹ። ውጤቱ ከሚጠበቀው ትዕዛዝ ጋር ይነጻጸራል።",
        )}
      </p>
      <Trial />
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
                : t("Run all " + dataset.length, dataset.length + "ዎቹን ፈትሽ")}
          </button>
          <button
            disabled={!results.length || busy >= 0}
            onClick={() =>
              download("evaluation.json", JSON.stringify(report(), null, 2))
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
          t("Payment status", "የክፍያ ሁኔታ"),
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
      <div className="coverage">
        {groups.map(({ group, cases, passed, tested, failed, available }) => (
          <button key={group} disabled={busy >= 0} onClick={() => run(cases)}>
            <span>{label(group)}</span>
            <b>
              {tested ? passed + " / " + tested : t("Run ", "ፈትሽ ") + available}
            </b>
            {tested > 0 && (
              <small className={failed ? "warn" : ""}>
                {failed} {t("failed", "አልተዛመደም")} · {available - tested}{" "}
                {t("untested", "አልተፈተሸም")}
              </small>
            )}
          </button>
        ))}
      </div>
      <small>
        {t(
          "Exact, case-sensitive line order · amounts in santim · detection includes true negatives · errors count as mismatches. Select a group to run its checks.",
          "የምርት ቅደም ተከተልና የፊደል መጠን ይነጻጸራሉ። ዋጋ በሳንቲም ነው። ስህተቶች እንዳልተዛመዱ ይቆጠራሉ። ለመፈተሽ ቡድን ይምረጡ።",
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
