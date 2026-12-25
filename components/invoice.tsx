"use client";
import { current, money, Order } from "@/lib/engine";
import { samples } from "@/lib/samples";
import { useApp } from "./ui";
import { Copy, Download, Printer, Share2 } from "lucide-react";
export const defaults = {
  store: "NEGADÉ AI · ነጋዴ",
  contact: "",
  logo: "",
  accent: "#497417",
  footer: "Thank you · እናመሰግናለን",
};
export type Settings = typeof defaults;
function bill(o: Order, c: Settings, am: boolean) {
  const t = (a: string, b: string) => (am ? b : a),
    r = current(o.steps);
  const head = [
    o.sample === undefined ? c.store : samples[o.sample].store,
    c.contact,
    t("Invoice", "ደረሰኝ") + " #" + o.id + " · " + o.date.slice(0, 10),
    o.customer,
    t(
      r.status,
      (
        {
          Draft: "ረቂቅ",
          Confirmed: "የተረጋገጠ",
          Fulfilled: "የተረከበ",
          Cancelled: "የተሰረዘ",
          "Needs review": "ይከልሱ",
        } as Record<string, string>
      )[r.status] || r.status,
    ) + (o.sample === undefined ? "" : " · SAMPLE"),
  ].filter(Boolean);
  const rows = [
    ...r.lines.map((l) => [
      l.name + "   " + l.qty + " × " + (l.price ? money(l.price) : "—"),
      l.price ? money(l.qty * l.price) : "—",
    ]),
    [t("Subtotal", "ንዑስ ድምር"), money(r.subtotal)],
    [t("Discount", "ቅናሽ"), money(r.discount)],
    [
      r.method === "Pickup" ? t("Pickup", "በአካል") : t("Delivery", "ማድረሻ"),
      money(r.fee),
    ],
    [t("Total", "ጠቅላላ"), money(r.total) + " ETB"],
    [t("Confirmed", "የተረጋገጠ ክፍያ"), money(r.paid)],
    [t("Balance due", "ቀሪ ክፍያ"), money(r.due) + " ETB"],
    [t("Unverified claims", "ያልተረጋገጠ ክፍያ"), money(r.claimed)],
  ];
  const tail = [
    ...r.notes,
    c.footer,
    t(
      "Commercial summary · Not a certified tax invoice",
      "የንግድ ማጠቃለያ · የታክስ ደረሰኝ አይደለም",
    ),
  ];
  return { head, rows, tail };
}
export function summary(o: Order, c: Settings, am: boolean) {
  const { head, rows, tail } = bill(o, c, am);
  return [...head, ...rows.map((l) => l.join("   ")), ...tail].join("\n");
}
export async function pdf(o: Order, c: Settings, am: boolean) {
  const order = current(o.steps);
  if (
    !order.lines.length ||
    order.state === "Cancelled" ||
    order.issues.length
  ) {
    throw new Error("Review this order before exporting.");
  }
  const { jsPDF } = await import("jspdf");
  await document.fonts.load('400 24px "Noto Sans Ethiopic Variable"', "ነጋዴ");
  await document.fonts.ready;
  const doc = new jsPDF(),
    cn = document.createElement("canvas");
  cn.width = 1240;
  cn.height = 1754;
  const ctx = cn.getContext("2d")!,
    { head, rows, tail } = bill(o, c, am);
  let y = 0;
  function page() {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1240, 1754);
    ctx.fillStyle = c.accent;
    ctx.fillRect(0, 0, 1240, 22);
    y = 126;
  }
  function flush() {
    doc.addImage(cn.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297);
  }
  function line(left: string, right = "", bold = false) {
    ctx.font =
      (bold ? "700 36px" : "400 27px") +
      ' "Geist Variable", "Noto Sans Ethiopic Variable", sans-serif';
    const parts: string[] = [""];
    for (const letter of left) {
      if (ctx.measureText(parts.at(-1) + letter).width > 740) parts.push("");
      parts[parts.length - 1] += letter;
    }
    for (const [i, text] of parts.entries()) {
      if (y > 1620) {
        flush();
        doc.addPage();
        page();
      }
      ctx.fillStyle = bold ? c.accent : "#19251c";
      ctx.textAlign = "left";
      ctx.fillText(text, 85, y);
      if (i === 0) {
        ctx.textAlign = "right";
        ctx.fillText(right, 1155, y, 300);
      }
      y += 56;
    }
  }
  page();
  if (c.logo) {
    const img = new Image();
    img.src = c.logo;
    await img.decode();
    ctx.drawImage(img, 1050, 50, 95, 95);
  }
  head.forEach((s, i) => line(s, "", !i));
  y += 40;
  rows.forEach(([a, b], i) => {
    ctx.fillStyle = "#e3e7df";
    ctx.fillRect(85, y - 40, 1070, 2);
    line(a, b, i === rows.length - 4 || i === rows.length - 2);
    y += 12;
  });
  y += 42;
  tail.forEach((s) => line(s));
  flush();
  doc.save(o.id + ".pdf");
}
export function Invoice({
  o,
  c,
  historical,
  review,
}: {
  o: Order;
  c: Settings;
  historical: boolean;
  review: () => void;
}) {
  const r = current(o.steps);
  const { am, t, toast } = useApp(),
    { head, rows, tail } = bill(o, c, am),
    text = summary(o, c, am);
  async function run(f: () => Promise<void>, msg: string) {
    try {
      await f();
      toast(msg);
    } catch {
      toast(t("Export unavailable. Try printing.", "ማውጣት አልተቻለም። ለማተም ይሞክሩ።"));
    }
  }
  return (
    <div className="stack">
      {historical ||
      r.state === "Cancelled" ||
      !r.lines.length ||
      r.issues.length ? (
        <div className="review stack" role="status">
          <b>
            {historical
              ? t(
                  "This is an earlier version of the order.",
                  "ይህ የቀድሞው የትዕዛዙ ቅጂ ነው።",
                )
              : r.state === "Cancelled"
                ? t(
                    "Order cancelled. Invoice export is closed.",
                    "ትዕዛዙ ተሰርዟል። ደረሰኝ ማውረድ አይቻልም።",
                  )
                : t(
                    "Check the order before sharing an invoice.",
                    "ደረሰኙን ከማጋራትዎ በፊት ትዕዛዙን ይከልሱ።",
                  )}
          </b>
          <button className="chip" onClick={review}>
            {t("Review latest order", "የቅርብ ጊዜውን ትዕዛዝ ይከልሱ")}
          </button>
        </div>
      ) : (
        <div className="wrap">
          <button
            className="btn"
            onClick={() => run(() => pdf(o, c, am), "PDF ✓")}
          >
            <Download />
            PDF
          </button>
          <button className="chip" onClick={() => print()}>
            <Printer />
            {t("Print", "አትም")}
          </button>
          <button
            className="chip"
            onClick={() =>
              run(() => navigator.clipboard.writeText(text), "Copied ✓")
            }
          >
            <Copy />
            {t("Copy", "ቅዳ")}
          </button>
          {typeof navigator !== "undefined" && !!navigator.share && (
            <button
              className="chip"
              onClick={() => run(() => navigator.share({ text }), "Shared")}
            >
              <Share2 />
              {t("Share", "አጋራ")}
            </button>
          )}
        </div>
      )}
      <div
        className="invoice stack"
        style={{ borderTop: "6px solid " + c.accent }}
      >
        {c.logo && <img src={c.logo} width={56} alt="Merchant" />}
        {head.map((s, i) =>
          i ? <div key={i}>{s}</div> : <h3 key={i}>{s}</h3>,
        )}
        {rows.map(([a, b], i) => (
          <div className="between" key={i}>
            <span>{a}</span>
            <b className="money">{b}</b>
          </div>
        ))}
        {tail.map((s, i) => (
          <div key={i}>{s}</div>
        ))}
      </div>
    </div>
  );
}
