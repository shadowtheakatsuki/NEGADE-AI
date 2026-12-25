"use client";
import { useEffect, useState, useRef } from "react";
import { flushSync } from "react-dom";
import { MotionConfig } from "motion/react";
import { App } from "@/components/ui";
import { sampleIndex } from "@/lib/samples";
import Landing from "@/components/landing";
import dynamic from "next/dynamic";
const Desk = dynamic(() => import("@/components/desk"), {
  ssr: false,
  loading: () => <div className="loading">NEGADÉ AI · ነጋዴ</div>,
});
const place = () =>
  location.pathname === "/judge"
    ? "home"
    : location.pathname.slice(1) || "home";
const Access = dynamic(() => import("./access"));
export default function Site({ start = "home" }: { start?: string }) {
  const [am, lang] = useState(false),
    [light, mode] = useState(false),
    [page, set] = useState(start),
    [judge, setJudge] = useState(false),
    [sample, example] = useState<number>(),
    [message, toast] = useState("");
  const switching = useRef<ViewTransition | null>(null);
  useEffect(() => {
    if (start === "login") return;
    let active = true;
    const verify = async () => {
      try {
        const response = await fetch("/api/judge?status=1", {
          cache: "no-store",
          signal: AbortSignal.timeout(9000),
        });
        if (!response.ok) return;
        const { signedIn } = await response.json();
        if (!active) return;
        setJudge(signedIn === true);
        if (!signedIn && location.pathname === "/judge")
          location.replace("/login");
      } catch {
        /* Local orders and the public demos still work offline. */
      }
    };
    void verify();
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) void verify();
    };
    window.addEventListener("pageshow", restored);
    window.addEventListener("focus", verify);
    return () => {
      active = false;
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("focus", verify);
    };
  }, [start]);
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
    // Storage and history can be restricted in embedded mobile browsers.
    const update = () => {
      root.dataset.theme = b ? "light" : "dark";
      root.lang = a ? "am" : "en";
      flushSync(() => {
        lang(a);
        mode(b);
      });
      try {
        localStorage.am = String(a);
        localStorage.light = String(b);
      } catch {}
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", root.lang);
        url.searchParams.set("theme", root.dataset.theme);
        history.replaceState(history.state, "", url);
      } catch {}
    };
    if (switching.current) {
      switching.current.skipTransition();
      update();
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      update();
      return;
    }
    // Mobile view-transition snapshots swallow a second tap on the adjacent
    // theme switch. Fade the content while keeping the header interactive.
    if (effect === "language" && matchMedia("(max-width: 800px)").matches) {
      update();
      for (const node of document.querySelectorAll(
        ".hero, .desk .content, dialog[open] section",
      )) {
        node.animate?.([{ opacity: 0.36 }, { opacity: 1 }], {
          duration: 190,
          easing: "ease-out",
        });
      }
      return;
    }
    if (!document.startViewTransition) {
      update();
      document.body.animate?.([{ opacity: 0.55 }, { opacity: 1 }], {
        duration: 200,
      });
      return;
    }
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
    const clear = () => {
      switching.current = null;
      delete root.dataset.switching;
      for (const name of ["origin", "radius", "time"])
        root.style.removeProperty("--reveal-" + name);
    };
    try {
      const transition = document.startViewTransition(update);
      switching.current = transition;
      void transition.finished.then(clear, clear);
    } catch {
      clear();
      update();
    }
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
    // Keep the first render clear and warm the workspace when the browser is idle.
    const warm = () => {
      void import("@/components/desk").catch(() => {});
    };
    const idle = window.requestIdleCallback?.(warm, { timeout: 1600 });
    window.addEventListener("popstate", sync);
    window.addEventListener("offline", offline);
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("offline", offline);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = am ? "am" : "en";
    document.documentElement.dataset.theme = light ? "light" : "dark";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#fcf9f2" : "#090b0a");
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
          judge,
          t: (en, a) => (am ? a : en),
          go,
          toast,
          language: () => prefer(!am, light),
          toggle: (button) => prefer(am, !light, button),
        }}
      >
        {page === "home" ? (
          <Landing />
        ) : page === "login" ? (
          <Access />
        ) : (
          <Desk page={page} sample={sample} />
        )}
        {message && (
          <div className="toast" role="status">
            {message}
          </div>
        )}
      </App.Provider>
    </MotionConfig>
  );
}
