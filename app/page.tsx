"use client";
import { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { App } from "@/components/ui";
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
    const id = new URLSearchParams(location.search).get("demo");
    example(id && /^[0-3]$/.test(id) ? +id : undefined);
  }
  useEffect(() => {
    sync();
    try {
      lang(localStorage.am === "true");
      mode(localStorage.light === "true");
    } catch {}
    const online = () =>
      fetch("/api/analyse")
        .then((r) => r.json())
        .then((r) => connect(r.available))
        .catch(() => connect(false));
    const offline = () => {
      connect(false);
      toast("Offline · Local tools remain available");
    };
    online();
    void import("@/components/desk").catch(() => {});
    window.addEventListener("popstate", sync);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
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
    history.pushState(
      null,
      "",
      "/" +
        (p === "home" ? "" : p) +
        (i !== undefined
          ? "?demo=" + i
          : p === "paste" && page === "home"
            ? "?new=1"
            : ""),
    );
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
          language: () => {
            lang(!am);
            try {
              localStorage.am = !am;
            } catch {}
          },
          toggle: () => {
            mode(!light);
            try {
              localStorage.light = !light;
            } catch {}
          },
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
