"use client";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { MotionConfig } from "motion/react";
import { App } from "@/components/ui";
import { sampleIndex } from "@/lib/samples";
import Landing from "@/components/landing";
import dynamic from "next/dynamic";
const Desk = dynamic(() => import("@/components/desk"), {
  ssr: false,
  loading: () => <div className="loading">NEGADÉ · ነጋዴ</div>,
});
const place = () => location.pathname.slice(1) || "home";
export default function Home() {
  const [am, lang] = useState(false),
    [light, mode] = useState(false),
    [page, set] = useState("home"),
    [sample, example] = useState<number>(),
    [message, toast] = useState("");
  function sync() {
    set(place());
    const params = new URLSearchParams(location.search),
      id = params.get("demo");
    example(sampleIndex(id));
    const locale = params.get("lang"),
      theme = params.get("theme");
    let a = false,
      b = false;
    try {
      a = localStorage.am === "true";
      b = localStorage.light === "true";
    } catch {}
    if (locale === "am" || locale === "en") a = locale === "am";
    if (theme === "dark" || theme === "light") b = theme === "light";
    lang(a);
    mode(b);
    try {
      if (locale === "en" || locale === "am") localStorage.am = String(a);
      if (theme === "light" || theme === "dark") localStorage.light = String(b);
    } catch {}
  }
  function prefer(a: boolean, b: boolean, button?: HTMLButtonElement) {
    const root = document.documentElement;
    const effect = a !== am ? "language" : "theme";
    const update = () => {
      const url = new URL(location.href);
      url.searchParams.set("lang", a ? "am" : "en");
      url.searchParams.set("theme", b ? "light" : "dark");
      history.replaceState(history.state, "", url);
      flushSync(sync);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      update();
      return;
    }
    if (!document.startViewTransition) {
      update();
      document.body.animate?.([{ opacity: 0.55 }, { opacity: 1 }], {
        duration: 200,
      });
      return;
    }
    if (root.dataset.switching) return;
    if (effect === "theme") {
      // The command menu can also switch themes. Use the visible switch then.
      const source =
        button ??
        Array.from(
          document.querySelectorAll<HTMLButtonElement>(".themeToggle"),
        ).find((el) => el.getClientRects().length);
      const rect = source?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : innerHeight / 2;
      const radius =
        Math.ceil(
          Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
        ) + 2;
      root.style.setProperty("--reveal-origin", x + "px " + y + "px");
      root.style.setProperty("--reveal-radius", radius + "px");
      root.style.setProperty(
        "--reveal-time",
        Math.min(570, 340 + radius * 0.14) + "ms",
      );
    }
    root.dataset.switching = effect;
    const transition = document.startViewTransition(update);
    const clear = () => {
      delete root.dataset.switching;
      for (const name of ["origin", "radius", "time"])
        root.style.removeProperty("--reveal-" + name);
    };
    void transition.finished.then(clear, clear);
  }
  useEffect(() => {
    sync();
    const offline = () => {
      toast(
        document.documentElement.lang === "am"
          ? "ከመስመር ውጭ · በመሣሪያዎ ላይ መስራት ይችላሉ"
          : "Offline · You can keep editing this order",
      );
    };
    void import("@/components/desk").catch(() => {});
    window.addEventListener("popstate", sync);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("offline", offline);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = am ? "am" : "en";
    document.documentElement.dataset.theme = light ? "light" : "dark";
  }, [am, light]);
  useEffect(() => {
    const id = setTimeout(() => toast(""), 4200);
    return () => clearTimeout(id);
  }, [message]);
  function go(p: string, i?: number) {
    const url = new URL("/" + (p === "home" ? "" : p), location.href);
    if (i !== undefined) url.searchParams.set("demo", String(i));
    else if (p === "paste" && page === "home") url.searchParams.set("new", "1");
    if (
      location.search.includes("lang=") ||
      location.search.includes("theme=")
    ) {
      url.searchParams.set("lang", am ? "am" : "en");
      url.searchParams.set("theme", light ? "light" : "dark");
    }
    history.pushState(null, "", url);
    sync();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <MotionConfig reducedMotion="user">
      <App.Provider
        value={{
          am,
          light,
          t: (en, a) => (am ? a : en),
          go,
          toast,
          language: () => prefer(!am, light),
          toggle: (button) => prefer(am, !light, button),
        }}
      >
        {page === "home" ? <Landing /> : <Desk page={page} sample={sample} />}
        {message && (
          <div className="toast" role="status">
            {message}
          </div>
        )}
      </App.Provider>
    </MotionConfig>
  );
}
