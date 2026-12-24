"use client";
import { useState } from "react";
import { current, money, minor, Order, norm } from "@/lib/engine";
import { download, Modal, useApp } from "./ui";
import { Settings } from "./invoice";
import { readImage } from "./upload";
import { Download, Search, Plus, ArrowUpRight } from "lucide-react";
export type Item = { name: string; price: number; stock: number; low: number };
type Open = (o: Order, invoice?: boolean) => void;
export function Records({
  orders,
  invoice,
  open,
  create,
}: {
  orders: Order[];
  invoice: boolean;
  open: Open;
  create: () => void;
}) {
  const { t, label } = useApp(),
    [search, find] = useState(""),
    [status, filter] = useState(""),
    [sort, by] = useState("Date"),
    [detail, see] = useState<Order>(),
    [limit, more] = useState(15);
  const rows = orders
    .map((o) => ({ o, r: current(o.steps) }))
    .filter(
      ({ o, r }) =>
        (!status || r.status === status) &&
        norm(
          o.id + " " + o.customer + " " + r.lines.map((l) => l.name).join(" "),
        ).includes(norm(search)),
    )
    .sort((a, b) =>
      sort === "Date"
        ? b.o.date.localeCompare(a.o.date)
        : sort === "Value"
          ? b.r.total - a.r.total
          : a.o.customer.localeCompare(b.o.customer),
    );
  function csv() {
    const matrix = [
      ["ID", "Customer", "Date", "Status", "Total ETB", "Paid ETB", "Due ETB"],
      ...rows.map(({ o, r }) => [
        o.id,
        o.customer,
        o.date,
        r.status,
        r.total / 100,
        r.paid / 100,
        r.due / 100,
      ]),
    ];
    download(
      "orders.csv",
      "\uFEFF" +
        matrix
          .map((row) =>
            row
              .map(
                (v) =>
                  '"' +
                  String(v)
                    .replace(/^([\s=+@-])/, "'$1")
                    .replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          )
          .join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  return (
    <div className="stack screen">
      <div className="between">
        <h2>{invoice ? t("Invoices", "ደረሰኞች") : t("Orders", "ትዕዛዞች")}</h2>
        <button className="chip" disabled={!rows.length} onClick={csv}>
          <Download />
          CSV
        </button>
      </div>
      <div className="filters">
        <label className="row">
          <Search size={17} />
          <input
            placeholder={t("Order ID, customer or product", "ትዕዛዝ ወይም ደንበኛ")}
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">{t("All statuses", "ሁሉም ሁኔታዎች")}</option>
          {["Draft", "Needs review", "Confirmed", "Fulfilled", "Cancelled"].map(
            (s) => (
              <option value={s} key={s}>
                {label(s)}
              </option>
            ),
          )}
        </select>
        <select
          aria-label="Sort"
          value={sort}
          onChange={(e) => by(e.target.value)}
        >
          <option value="Date">{t("Date", "ቀን")}</option>
          <option value="Value">{t("Value", "ዋጋ")}</option>
          <option value="Customer">{t("Customer", "ደንበኛ")}</option>
        </select>
      </div>
      <div className="surface">
        {rows.length > 0 && (
          <div className="orderList labels">
            <span>
              {invoice ? t("Invoice", "ደረሰኝ") : t("Customer", "ደንበኛ")}
            </span>
            <span>{t("Status", "ሁኔታ")}</span>
            <span>{t("Order value", "የትዕዛዝ ዋጋ")}</span>
          </div>
        )}
        {!rows.length ? (
          <div className="empty">
            <h3>
              {orders.length
                ? t("No matches", "አልተገኘም")
                : t(
                    "Your first order starts with a chat",
                    "የመጀመሪያ ትዕዛዝዎን ይጀምሩ",
                  )}
            </h3>
            <button
              className="btn"
              onClick={() => {
                if (!orders.length) create();
                else {
                  find("");
                  filter("");
                }
              }}
            >
              {orders.length
                ? "Clear filters"
                : t("Start an order", "ትዕዛዝ ጀምር")}
            </button>
          </div>
        ) : (
          rows.slice(0, limit).map(({ o, r }) => (
            <button
              className="orderList"
              key={o.id}
              onClick={() => (invoice ? open(o, true) : see(o))}
            >
              <b>
                {o.customer || o.id}
                <small>
                  {o.id} · {o.date.slice(0, 10)}
                </small>
              </b>
              <span className="status">{label(r.status)}</span>
              <b className="mono">{money(r.total)} ETB</b>
              <ArrowUpRight />
            </button>
          ))
        )}
        {limit < rows.length && (
          <button onClick={() => more(limit + 15)}>
            {t("Show more", "ተጨማሪ አሳይ")}
          </button>
        )}
      </div>
      {detail && (
        <Modal title={detail.id} close={() => see(undefined)}>
          <h3>{detail.customer}</h3>
          {current(detail.steps).lines.map((l) => (
            <p key={l.name}>
              {l.qty} × {l.name} · {money((l.price || 0) * l.qty)} ETB
            </p>
          ))}
          <p>
            {t("Due", "ቀሪ")} · {money(current(detail.steps).due)} ETB
          </p>
          <button className="btn" onClick={() => open(detail)}>
            {t("Open order", "ትዕዛዝ ክፈት")}
          </button>
          <button onClick={() => open(detail, true)}>
            {t("Invoice", "ደረሰኝ")}
          </button>
        </Modal>
      )}
    </div>
  );
}
export function Inventory({
  stock,
  orders,
  change,
}: {
  stock: Item[];
  orders: Order[];
  change: (s: Item[], o: Order[]) => void;
}) {
  const { t, toast } = useApp(),
    [search, find] = useState(""),
    [index, set] = useState<number>();
  const item = index === undefined ? undefined : stock[index],
    ready = orders.filter(
      (o) =>
        !o.deducted &&
        ["Confirmed", "Fulfilled"].includes(current(o.steps).status),
    );
  const visible = stock
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => norm(s.name).includes(norm(search)));
  return (
    <div className="stack screen">
      <div className="between">
        <h2>{t("Inventory", "ክምችት")}</h2>
        <button className="btn" onClick={() => set(-1)}>
          <Plus />
          {t("Product", "ምርት")}
        </button>
      </div>
      <input
        value={search}
        onChange={(e) => find(e.target.value)}
        placeholder={t("Search products", "ምርት ፈልግ")}
      />
      <div className="surface">
        {visible.length > 0 && (
          <div className="orderList labels">
            <span>{t("Product", "ምርት")}</span>
            <span>{t("Available", "ክምችት")}</span>
            <span>{t("Unit price", "ዋጋ")}</span>
          </div>
        )}
        {!visible.length && (
          <p>
            {stock.length
              ? "No matches. Clear your search."
              : "Add a product for each colour and size. Match order names exactly."}
          </p>
        )}
        {visible.map(({ s, i }) => (
          <button key={i} className="orderList" onClick={() => set(i)}>
            <b>{s.name}</b>
            <span className={s.stock <= s.low ? "warn" : ""}>
              {s.stock <= s.low ? "Low · " : ""}
              {s.stock} left
            </span>
            <span>{money(s.price)} ETB</span>
            <ArrowUpRight />
          </button>
        ))}
      </div>
      <h3>{t("Review stock deductions", "የክምችት ቅነሳ ይከልሱ")}</h3>
      {!ready.length && (
        <p>
          {t(
            "Confirm an order to see stock suggestions.",
            "የክምችት ጥቆማ ለማየት ትዕዛዝ ያረጋግጡ።",
          )}
        </p>
      )}
      {ready.map((o) => {
        const lines = current(o.steps).lines;
        const valid = lines.every((l) =>
          stock.some((s) => norm(l.name) === norm(s.name) && s.stock >= l.qty),
        );
        return (
          <div key={o.id} className="surface stack">
            <b>
              {o.id} · {o.customer}
            </b>
            {lines.map((l) => (
              <span key={l.name}>
                {l.name} −{l.qty}
              </span>
            ))}
            {!valid && (
              <p className="warn">
                Insufficient or unmatched stock. Check product names and
                quantities.
              </p>
            )}
            <button
              className="btn"
              disabled={!valid}
              onClick={() => {
                if (confirm("Apply deductions once and lock this order?"))
                  change(
                    stock.map((s) => ({
                      ...s,
                      stock:
                        s.stock -
                        (lines.find((l) => norm(l.name) === norm(s.name))
                          ?.qty || 0),
                    })),
                    orders.map((a) =>
                      a.id === o.id ? { ...a, deducted: true } : a,
                    ),
                  );
              }}
            >
              {t("Apply & lock", "ተግብር እና ቆልፍ")}
            </button>
          </div>
        );
      })}
      {index !== undefined && (
        <Modal
          title={item ? "Edit product" : "New product"}
          close={() => set(undefined)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                name = String(data.get("name")).trim(),
                price = minor(String(data.get("price")));
              if (
                !name ||
                !(price > 0) ||
                price > 1e9 ||
                stock.some((s, i) => i !== index && norm(s.name) === norm(name))
              )
                return toast("Check for duplicate names and invalid prices.");
              const v = {
                name,
                price,
                stock: Number(data.get("stock")),
                low: Number(data.get("low")),
              };
              change(
                index === -1
                  ? [...stock, v]
                  : stock.map((s, i) => (i === index ? v : s)),
                orders,
              );
              set(undefined);
            }}
          >
            <label>
              {t("Name · colour · size", "ስም · ቀለም · መጠን")}
              <input
                required
                name="name"
                defaultValue={item?.name}
                maxLength={90}
              />
            </label>
            <label>
              {t("Unit price ETB", "የአንዱ ዋጋ በብር")}
              <input
                required
                name="price"
                inputMode="decimal"
                defaultValue={item ? item.price / 100 : ""}
              />
            </label>
            <label>
              {t("Stock", "ክምችት")}
              <input
                type="number"
                min={0}
                max={999999}
                required
                name="stock"
                defaultValue={item?.stock || 0}
              />
            </label>
            <label>
              {t("Low stock threshold", "ዝቅተኛ የክምችት ገደብ")}
              <input
                type="number"
                min={0}
                max={999999}
                required
                name="low"
                defaultValue={item?.low ?? 3}
              />
            </label>
            <button className="btn">{t("Save product", "ምርት አስቀምጥ")}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
export function Preferences({
  c,
  change,
  erase,
}: {
  c: Settings;
  change: (s: Settings) => void;
  erase: () => void;
}) {
  const { t, toast, available } = useApp();
  return (
    <div className="stack screen preferences">
      <h2>{t("Invoice settings", "የደረሰኝ ቅንብሮች")}</h2>
      <div className="surface stack">
        {(["store", "contact", "footer", "accent"] as const).map((v, i) => (
          <label key={v}>
            {t(
              ["Business name", "Contact details", "Footer", "Print accent"][i],
              ["የንግድ ስም", "አድራሻ", "የግርጌ ጽሑፍ", "ቀለም"][i],
            )}
            <input
              type={v === "accent" ? "color" : "text"}
              value={c[v]}
              maxLength={150}
              onChange={(e) => change({ ...c, [v]: e.target.value })}
            />
          </label>
        ))}
        <label>
          {t("Logo", "አርማ")}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f)
                try {
                  change({ ...c, logo: await readImage(f, 200) });
                } catch {
                  toast("Use a small PNG or JPEG logo.");
                }
            }}
          />
        </label>
        {c.logo && (
          <button onClick={() => change({ ...c, logo: "" })}>
            <img src={c.logo} alt="Store" width={60} />
            {t("Remove logo", "አርማ አስወግድ")}
          </button>
        )}
      </div>
      <section className="surface stack">
        <h3>{t("Conversation analysis", "የውይይት ትንተና")}</h3>
        <b className="accent">
          {available
            ? t("Gemini configured", "Gemini ተዘጋጅቷል")
            : t("Local mode", "በመሣሪያዎ ላይ")}
        </b>
        <p>
          {available
            ? t(
                "Review the chat or image before sending it. Local analysis is always available for new messages.",
                "ከመላክዎ በፊት ጽሑፉን ወይም ምስሉን ይከልሱ። አዳዲስ መልዕክቶችን በመሣሪያዎ ላይ መተንተንም ይችላሉ።",
              )
            : t(
                "Basic text analysis and samples run on this device. To enable Gemini for complex chats and screenshots, the site owner sets GEMINI_API_KEY on the server and redeploys.",
                "ቀላል ውይይቶችና ምሳሌዎች በመሣሪያዎ ላይ ይሰራሉ። ለተወሳሰቡ ውይይቶችና ምስሎች የገጹ ባለቤት GEMINI_API_KEY በአገልጋዩ ላይ አስገብቶ ገጹን እንደገና ማሰማራት ይችላል።",
              )}
        </p>
      </section>
      <button
        className="danger"
        onClick={() => {
          if (
            confirm(
              t(
                "Delete all personal orders, settings, inventory and evaluation history on this browser? This cannot be undone.",
                "በዚህ አሳሽ ውስጥ የተቀመጡ የግል ትዕዛዞች፣ ቅንብሮች፣ ክምችትና የግምገማ ታሪክ ይሰረዙ? ይህ ድርጊት አይቀለበስም።",
              ),
            )
          )
            erase();
        }}
      >
        {t("Delete all local data", "የተቀመጠውን መረጃ ሁሉ ሰርዝ")}
      </button>
    </div>
  );
}
export function Help() {
  const { t } = useApp();
  return (
    <div className="stack screen">
      <h2>{t("Merchant guide", "የነጋዴ መመሪያ")}</h2>
      <div className="surface stack">
        <h3>01 · {t("Import & review", "ያስገቡ እና ይከልሱ")}</h3>
        <p>
          {t(
            "Paste one message per line. Label the sender Customer: or Seller: (ገዢ: / ሻጭ:). Choose Create order. Review the draft and use View invoice to get the PDF. Select a quantity or price to see its source.",
            "እያንዳንዱን መልዕክት በተለየ መስመር ይለጥፉ። በገዢ: ወይም ሻጭ: ይጀምሩ። «ትዕዛዝ ፍጠር» ይምረጡ። ትዕዛዙን ይከልሱና «ደረሰኝ ይመልከቱ» ይጫኑ። ምንጩን ለማየት ብዛቱን ወይም ዋጋውን ይጫኑ።",
          )}
        </p>
        <h3>02 · {t("AI & privacy", "AI እና ግላዊነት")}</h3>
        <p>
          {t(
            "With your approval, the server sends the reviewed chat or image to Gemini. Check masked text and crop out private details. Screenshots stay in memory. Orders and settings are unencrypted in browser storage. Export JSON before clearing this browser. Samples are temporary.",
            "ሲፈቅዱ የከለሱት ጽሑፍ ወይም ምስል ወደ Gemini ይላካል። የተደበቁ ቁጥሮችን ያረጋግጡ። የግል መረጃን ከምስሉ ይቁረጡ። ምስሎች ለጊዜው ብቻ ይቆያሉ። ትዕዛዞችና ቅንብሮች በአሳሹ ውስጥ ሳይመሰጠሩ ይቀመጣሉ። ከመሰረዝዎ በፊት JSON ያውርዱ። ምሳሌዎች ጊዜያዊ ናቸው።",
          )}
        </p>
        <h3>03 · {t("Review & export", "ግምገማ እና ማውረድ")}</h3>
        <p>
          {t(
            "Amounts use integer santim. Verify transfers independently. Record payment before deducting stock, which locks the order. Invoice summaries are not certified tax documents.",
            "ስሌቱ በሳንቲም ይሰራል። ክፍያው ሂሳብዎ ውስጥ መግባቱን ያረጋግጡ። የክምችት ቅነሳ ትዕዛዙን ስለሚቆልፍ ክፍያውን ቀድመው ይመዝግቡ። ደረሰኙ የተረጋገጠ የግብር ሰነድ አይደለም።",
          )}
        </p>
        <h3>{t("Shortcuts", "አቋራጮች")}</h3>
        <pre>
          Ctrl / ⌘ K · {t("Search and commands", "ፍለጋና ትዕዛዞች")}
          {"\n"}Ctrl Enter · {t("Analyse", "ተንትን")}
          {"\n"}Ctrl Z / Y · {t("Undo / redo", "መልስ / ድገም")}
          {"\n"}← → · {t("Timeline", "የጊዜ መስመር")} · Esc · {t("Close", "ዝጋ")}
        </pre>
      </div>
    </div>
  );
}
