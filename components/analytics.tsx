"use client";
import { useState } from "react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { current, money, Order } from "@/lib/engine";
import { useApp } from "./ui";
export default function Analytics({ orders }: { orders: Order[] }) {
  const { t, label } = useApp(),
    [days, set] = useState(30);
  const all = orders
      .filter((o) => !days || Date.now() - Date.parse(o.date) < days * 86400000)
      .map((o) => ({ o, r: current(o.steps) })),
    valid = all.filter(({ r }) =>
      ["Confirmed", "Fulfilled"].includes(r.status),
    );
  const total = valid.reduce((n, v) => n + v.r.total, 0),
    paid = valid.reduce((n, v) => n + v.r.paid, 0);
  const data = Array.from(new Set(valid.map((v) => v.o.date.slice(0, 10))))
    .sort()
    .map((day) => ({
      day,
      ETB:
        valid
          .filter((v) => v.o.date.startsWith(day))
          .reduce((n, v) => n + v.r.total, 0) / 100,
    }));
  function group(label: string, items: string[]) {
    const counts = Array.from(new Set(items))
      .map((s) => ({ s, n: items.filter((i) => i === s).length }))
      .sort((a, b) => b.n - a.n);
    return (
      <div className="surface stack">
        <h3>{label}</h3>
        {!counts.length && <small>—</small>}
        {counts.slice(0, 6).map(({ s, n }) => (
          <div key={s}>
            <div className="between">
              {s}
              <b>{n}</b>
            </div>
            <progress max={items.length} value={n} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="stack screen">
      <div className="between">
        <h2>{t("Analytics", "ትንታኔ")}</h2>
        <select
          aria-label="Period"
          style={{ width: 130 }}
          value={days}
          onChange={(e) => set(+e.target.value)}
        >
          <option value="7">{t("7 days", "7 ቀናት")}</option>
          <option value="30">{t("30 days", "30 ቀናት")}</option>
          <option value="0">{t("All dates", "ሁሉም ጊዜ")}</option>
        </select>
      </div>
      <p>
        {t(
          "Confirmed & fulfilled orders only · ETB",
          "የተረጋገጡ እና የተረከቡ ትዕዛዞች · ብር",
        )}
      </p>
      <div className="metrics">
        {[
          total,
          paid,
          total - paid,
          valid.length ? Math.round(total / valid.length) : 0,
        ].map((x, i) => (
          <div key={i}>
            <small>
              {t(
                ["Order value", "Collected", "Outstanding", "Average order"][i],
                ["ጠቅላላ", "ገቢ", "ቀሪ", "አማካይ"][i],
              )}
            </small>
            <b>{money(x)}</b>
          </div>
        ))}
      </div>
      <div className="surface stack">
        <h3>{t("Daily order value", "ዕለታዊ ትዕዛዝ")}</h3>
        {data.length ? (
          <div style={{ height: 230 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} aria-label="Order value by date">
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis width={60} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    borderColor: "var(--line)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ETB"
                  stroke="var(--lime)"
                  fill="var(--lime)"
                  fillOpacity={0.14}
                  dot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="empty">
            <p>
              {t("Confirm an order to see a trend.", "ለውጦችን ለማየት ትዕዛዝ ያረጋግጡ።")}
            </p>
          </div>
        )}
      </div>
      <div className="groups">
        {group(
          t("Popular products · orders", "ተወዳጅ ምርቶች · ትዕዛዞች"),
          valid.flatMap((v) => v.r.lines.map((l) => l.name)),
        )}
        {group(
          t("All statuses", "ሁሉም ሁኔታዎች"),
          all.map((v) => label(v.r.status)),
        )}
        {group(
          t("Common events", "የተለመዱ ለውጦች"),
          all.flatMap((v) =>
            v.o.steps.flatMap((s) =>
              s.actions.map((a) =>
                label(a.type.toLowerCase().replaceAll("_", " ")),
              ),
            ),
          ),
        )}
        {group(
          t("Unresolved issues", "ያልተፈቱ ጥያቄዎች"),
          all.flatMap((v) => v.r.issues.map((a) => label(a.note))),
        )}
      </div>
    </div>
  );
}
