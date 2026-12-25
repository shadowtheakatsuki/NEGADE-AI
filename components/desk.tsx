"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  Box,
  ChartNoAxesCombined,
  BookOpen,
  ReceiptText,
  Settings2,
  FlaskConical,
  Plus,
  ShoppingBag,
  Search,
  Download,
  PanelLeft,
  Menu,
  CircleHelp,
  CheckCheck,
  ChevronRight,
} from "lucide-react";
import {
  Brand,
  Switches,
  ThemeToggle,
  Modal,
  useApp,
  download,
  ChatChoices,
} from "./ui";
import { Order } from "@/lib/engine";
import { demo, blank, samples } from "@/lib/samples";
import { defaults, Settings } from "./invoice";
import Editor from "./editor";
import { AiMode } from "./clarifier";
import { Records, Inventory, Preferences, Help, Item } from "./records";
const Lab = dynamic(() => import("./lab"), {
  loading: () => <div className="loading">Evaluation…</div>,
});
const Analytics = dynamic(() => import("./analytics"), {
  loading: () => <div className="loading">Analytics…</div>,
});
type Store = {
  orders: Order[];
  stock: Item[];
  settings: Settings;
  selected: string;
};
const key = "negade.v1";
function initial(sample?: number): Store {
  if (sample !== undefined) {
    const o = demo(sample);
    return {
      orders: [o],
      stock: samples[sample].stock.map(([name, price], i) => ({
        name: String(name),
        price: +price * 100,
        stock: i ? 6 : 12,
        low: 3,
      })),
      settings: { ...defaults, store: samples[sample].store },
      selected: o.id,
    };
  }
  return { orders: [], stock: [], settings: defaults, selected: "" };
}
function load() {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || initial();
  } catch {
    return initial();
  }
}
const links = [
  ["workspace", "Workspace", "የስራ ቦታ", LayoutDashboard],
  ["orders", "Orders", "ትዕዛዞች", ShoppingBag],
  ["invoices", "Invoices", "ደረሰኞች", ReceiptText],
  ["inventory", "Inventory", "ክምችት", Box],
  ["analytics", "Analytics", "ትንታኔ", ChartNoAxesCombined],
  ["evaluation", "Order tests", "የትዕዛዝ ሙከራዎች", FlaskConical],
  ["settings", "Settings", "ቅንብሮች", Settings2],
  ["docs", "Documentation", "መመሪያ", BookOpen],
] as const;
export default function Desk({
  sample,
  page,
}: {
  sample?: number;
  page: string;
}) {
  const { go, t, language, toggle, toast, judge } = useApp();
  const [mine, store] = useState<Store>(() =>
      page === "paste" && location.search.includes("new=1")
        ? { ...load(), selected: "" }
        : load(),
    ),
    [test, save] = useState(() => initial(sample)),
    [fold, shrink] = useState(false),
    [popup, show] = useState(""),
    [saved, success] = useState(true),
    [query, search] = useState(""),
    [cursor, select] = useState(0),
    [fresh, reset] = useState(0);
  const sandbox = sample !== undefined,
    db = sandbox ? test : mine,
    set = sandbox ? save : store;
  const [draft, newDraft] = useState(blank);
  const activeSample = useRef(sample);
  const order = db.orders.find((o) => o.id === db.selected) || draft;
  const panel = page === "paste" || page === "invoice" ? "workspace" : page;
  useEffect(() => {
    if (location.search.includes("new=1")) {
      const url = new URL(location.href);
      url.searchParams.delete("new");
      history.replaceState(null, "", url);
    }
    // Initial state and explicit sample selections are already populated.
    // Only browser history changes need to rebuild the sample here.
    if (activeSample.current !== sample) {
      activeSample.current = sample;
      save(initial(sample));
      reset((n) => n + 1);
    }
  }, [sample]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(mine));
      success(true);
    } catch {
      success(false);
    }
  }, [mine]);
  function update(o: Order) {
    set({
      ...db,
      orders: [o, ...db.orders.filter((i) => i.id !== o.id)],
      selected: o.id,
    });
  }
  function open(o: Order, invoice = false) {
    set({ ...db, selected: o.id });
    go(invoice ? "invoice" : "workspace", sample);
    show("");
  }
  function create(p = "workspace") {
    newDraft(blank());
    store({ ...mine, selected: "" });
    go(p);
    show("");
  }
  function nav(p: string) {
    go(p, sample);
    show("");
  }
  function pick(n: number) {
    activeSample.current = n;
    save(initial(n));
    go("workspace", n);
    reset((x) => x + 1);
    show("");
  }
  function exportAll() {
    try {
      download("negade-workspace.json", JSON.stringify(db, null, 2));
      toast("JSON ✓");
    } catch {
      toast("Export failed. Check browser download permissions.");
    }
  }
  const palette = () => {
    show("search");
    select(0);
    search("");
  };
  const act = (cmd: string) => {
    show("");
    if (panel !== "workspace") nav("workspace");
    setTimeout(
      () => window.dispatchEvent(new CustomEvent("command", { detail: cmd })),
      150,
    );
  };
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      switch (e.key.toLowerCase()) {
        case "k":
        case "f":
          e.preventDefault();
          palette();
          break;
        case "s":
          e.preventDefault();
          toast(
            sandbox
              ? "Temporary demo"
              : saved
                ? "Saved locally ✓"
                : "Storage unavailable · Export your records",
          );
          break;
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [sandbox, saved, toast]);
  const commands: [string, () => void][] = [
    ["New order", () => create()],
    ["Paste conversation", () => act("paste")],
    ["Analyse conversation", () => act("analyse")],
    ["Open sample", () => show("sample")],
    ["Generate invoice", () => nav("invoice")],
    ["Search orders", () => nav("orders")],
    ["Toggle theme", toggle],
    ["Change language", language],
    ["Open evaluation lab", () => nav("evaluation")],
    ["Open settings", () => nav("settings")],
    ["Export workspace", exportAll],
    ...db.orders.map((o): [string, () => void] => [
      o.id + " · " + o.customer,
      () => open(o),
    ]),
  ];
  const matches = commands.filter(([v]) =>
    v.toLowerCase().includes(query.toLowerCase()),
  );
  function run(i: number) {
    if (matches[i]) {
      show("");
      matches[i][1]();
    }
  }
  const buttons = links.map(([p, en, am, Icon]) => (
    <button
      key={p}
      title={t(en, am)}
      className={panel === p ? "selected" : ""}
      onClick={() => nav(p)}
    >
      <Icon />
      <span>{t(en, am)}</span>
    </button>
  ));
  const title = links.find((l) => l[0] === panel)!;
  if (sandbox && test.orders[0]?.sample !== sample)
    return <div className="loading">NEGADÉ AI</div>;
  return (
    <main className={"desk " + (fold ? "fold" : "")}>
      <aside>
        <Brand />
        <button
          className="btn"
          title={t("Paste a chat", "ውይይት ለጥፍ")}
          onClick={() => create("paste")}
        >
          <Plus />
          <span>{t("Paste a chat", "ውይይት ለጥፍ")}</span>
        </button>
        <nav>{buttons}</nav>
        <div className="sideEnd stack">
          <div className="row">
            <i className="online" />
            <small>{t("On this device", "በመሣሪያዎ ላይ")}</small>
          </div>
          <div className="row">
            <Switches />
          </div>
        </div>
      </aside>
      <div className="mainArea">
        <div className="topbar between">
          <div className="row">
            <button
              className="icon sidebarToggle"
              aria-label="Collapse sidebar"
              onClick={() => shrink(!fold)}
            >
              <PanelLeft />
            </button>
            <div className="mobileBrand">
              <Brand />
            </div>
            <span className="crumb">{db.settings.store}</span>
            <ChevronRight className="crumb" size={15} />
            <strong>{title && t(title[1], title[2])}</strong>
          </div>
          <div className="row">
            {judge && (
              <AiMode
                compact
                chat={
                  panel === "workspace"
                    ? order.steps
                        .filter((step) => step.role !== "Merchant")
                        .map((step) => step.role + ": " + step.text)
                        .join("\n")
                    : ""
                }
              />
            )}
            <ThemeToggle />
            <button className="searchBtn" title="Search" onClick={palette}>
              <Search />
              <span>{t("Search", "ፈልግ")}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon wide"
              title="Help"
              onClick={() => nav("docs")}
            >
              <CircleHelp />
            </button>
            <button
              className="icon wide"
              title="Export workspace"
              onClick={exportAll}
            >
              <Download />
            </button>
            <button
              className="btn"
              aria-label="New order"
              onClick={() => create()}
            >
              <Plus />
              <span>{t("New order", "አዲስ ትዕዛዝ")}</span>
            </button>
          </div>
        </div>
        <div className="content">
          <div className="context between" data-saved={!sandbox && saved}>
            {sandbox ? (
              <>
                <strong>
                  ◈ {t("Sample", "ምሳሌ")} ·{" "}
                  {t(samples[sample].name, samples[sample].am)}
                </strong>
                <button onClick={() => pick(sample)}>
                  {t("Reset demo", "እንደገና")}
                </button>
                <button onClick={() => go("workspace")}>
                  {t("Exit demo", "ውጣ")}
                </button>
              </>
            ) : (
              <>
                <small className="row">
                  <CheckCheck size={16} />
                  {saved
                    ? t("Saved on this device", "በዚህ መሣሪያ ተቀምጧል")
                    : "Storage unavailable • export now"}
                </small>
                <button onClick={() => show("sample")}>
                  {t("Try demo", "ምሳሌ ይሞክሩ")}
                </button>
              </>
            )}
          </div>
          {panel === "workspace" && (
            <Editor
              key={order.id + fresh + page}
              o={order}
              save={update}
              sample={() => show("sample")}
              start={page}
              settings={db.settings}
              pick={pick}
            />
          )}
          {["orders", "invoices"].includes(panel) && (
            <Records
              key={panel}
              orders={db.orders}
              open={open}
              invoice={panel === "invoices"}
              create={() => create()}
            />
          )}
          {panel === "inventory" && (
            <Inventory
              stock={db.stock}
              orders={db.orders}
              change={(stock, orders) => set({ ...db, stock, orders })}
            />
          )}
          {panel === "analytics" && <Analytics orders={db.orders} />}
          {panel === "settings" && (
            <Preferences
              c={db.settings}
              change={(settings) => set({ ...db, settings })}
              erase={() => {
                localStorage.removeItem(key);
                for (const k of ["light", "am", "negade.results"])
                  localStorage.removeItem(k);
                location.replace("/");
              }}
            />
          )}
          {panel === "docs" && <Help />}
          {panel === "evaluation" && <Lab />}
        </div>
      </div>
      <div className="bottomNav">
        {buttons.slice(0, 2)}
        {buttons[3]}
        {buttons[5]}
        <button onClick={() => show("menu")}>
          <Menu />
          {t("More", "ተጨማሪ")}
        </button>
      </div>
      {popup && (
        <Modal
          title={
            popup === "search"
              ? t("Commands & orders", "ትዕዛዞች")
              : popup === "menu"
                ? "ነጋዴ"
                : t("Choose an example chat", "የውይይት ምሳሌ ይምረጡ")
          }
          close={() => show("")}
        >
          {popup === "menu" ? (
            <>
              <Brand />
              <div className="sheetLinks">
                {buttons}
                <button onClick={exportAll}>Export JSON</button>
                <Switches />
              </div>
            </>
          ) : popup === "sample" ? (
            <ChatChoices pick={pick} index={sample} />
          ) : (
            <>
              <input
                autoFocus
                aria-label="Search"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  select(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") run(cursor);
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const n = Math.min(
                      matches.length - 1,
                      Math.max(0, cursor + (e.key === "ArrowUp" ? -1 : 1)),
                    );
                    select(n);
                    document
                      .getElementById("cmd" + n)
                      ?.scrollIntoView({ block: "nearest" });
                  }
                }}
              />
              <div className="commands">
                {matches.map(([s], i) => (
                  <button
                    id={"cmd" + i}
                    key={s}
                    className={i === cursor ? "selected" : ""}
                    onClick={() => run(i)}
                  >
                    {s}
                  </button>
                ))}
                {!matches.length && (
                  <p>No matches. Try an order ID or customer.</p>
                )}
              </div>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
