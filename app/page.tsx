"use client";
import { useEffect, useState } from "react";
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
    [message, toast] = useState(""),
    [available, connect] = useState(false);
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
  function prefer(a: boolean, b: boolean) {
    const url = new URL(location.href);
    url.searchParams.set("lang", a ? "am" : "en");
    url.searchParams.set("theme", b ? "light" : "dark");
    history.replaceState(null, "", url);
    sync();
  }
  useEffect(() => {
    sync();
    const online = () =>
      fetch("/api/analyse")
        .then((r) => r.json())
        .then((r) => connect(r.available))
        .catch(() => connect(false));
    const offline = () => {
      connect(false);
      toast(
        document.documentElement.lang === "am"
          ? "ከመስመር ውጭ · በመሣሪያዎ ላይ መስራት ይችላሉ"
          : "Offline · Local tools remain available",
      );
    };
    online();
    void import("@/components/desk").catch(() => {});
    window.addEventListener("popstate", sync);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    window.addEventListener("focus", online);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      window.removeEventListener("focus", online);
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
          available,
          toast,
          language: () => prefer(!am, light),
          toggle: () => prefer(am, !light),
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
