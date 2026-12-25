"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import {
  Sun,
  Moon,
  Languages,
  X,
  ChevronDown,
  Shirt,
  Croissant,
  Headphones,
  Coffee,
  Flower2,
  BookOpen,
  Footprints,
  Utensils,
  ChevronRight,
  SkipBack,
  SkipForward,
  RotateCcw,
} from "lucide-react";
import { samples } from "@/lib/samples";
import { money } from "@/lib/engine";
import { animate, useReducedMotion } from "motion/react";
export const App = createContext({
  am: false,
  light: false,
  gptReady: false,
  setGptReady: (available: boolean) => {
    void available;
  },
  t: (en: string, am: string) => en || am,
  toggle: (_button?: HTMLButtonElement) => {
    void _button;
  },
  language: () => {},
  go: (page: string, sample?: number) => {
    void page;
    void sample;
  },
  toast: (msg: string) => {
    void msg;
  },
});
import { describe } from "@/lib/labels";
const original = (s: string) => s;
export function useApp() {
  const context = useContext(App);
  return { ...context, label: context.am ? describe : original };
}
export function Brand() {
  const { go, gptReady, t } = useApp();
  return (
    <button className="brand" onClick={() => go("home")}>
      <svg width="36" height="36" viewBox="0 0 40 40">
        <path
          fill="currentColor"
          d="M3 9Q3 3 9 3H31Q37 3 37 9V26Q37 32 31 32H17L7 39V32Q3 31 3 26Z"
        />
        <path fill="var(--bg)" d="M10 26V9H15L25 19V9H30V26H25L15 16V26Z" />
        <path fill="#659428" d="M7 32H17L7 39Z" />
      </svg>
      <span>
        NEGADÉ
        {gptReady && (
          <b
            className="gptMark"
            title={t("GPT reply suggestions available", "የGPT የመልስ ሐሳቦች ይገኛሉ")}
          >
            {" "}
            AI
          </b>
        )}
      </span>
    </button>
  );
}
export function Switches() {
  const { t, language } = useApp();
  return (
    <>
      <button
        className="lang"
        lang={t("am", "en")}
        title="English / አማርኛ"
        onClick={language}
      >
        <Languages size={17} />
        <span>{t("አማርኛ", "English")}</span>
      </button>
      <ThemeToggle />
    </>
  );
}
export function ThemeToggle() {
  const { t, toggle, light } = useApp();
  return (
    <button
      className="icon themeToggle"
      aria-label="Toggle theme"
      aria-pressed={light}
      title={
        light ? t("Use dark mode", "ጨለማ ገጽታ") : t("Use light mode", "ብርሃን ገጽታ")
      }
      onClick={(event) => toggle(event.currentTarget)}
    >
      {light ? <Moon /> : <Sun />}
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const trigger = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      // React may detach the dialog before the browser can restore focus.
      if (
        trigger instanceof HTMLElement &&
        trigger.isConnected &&
        document.activeElement === document.body
      )
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="stack">
        <div className="between">
          <h3>{title}</h3>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export const shops = [
  Shirt,
  Croissant,
  Headphones,
  Coffee,
  Flower2,
  BookOpen,
  Footprints,
  Utensils,
];
export function ChatChoices({
  pick,
  index,
}: {
  pick: (index: number) => void;
  index?: number;
}) {
  const { t } = useApp();
  return (
    <div
      className="chatChoices"
      role="group"
      aria-label={t("Example chats", "የውይይት ምሳሌዎች")}
    >
      {samples.map((sample, i) => {
        const Icon = shops[i];
        return (
          <button
            key={sample.store}
            className={"chip caseButton" + (index === i ? " selected" : "")}
            aria-pressed={index === undefined ? undefined : index === i}
            onClick={() => pick(i)}
          >
            <Icon size={18} />
            <span>
              <strong>{t(sample.name, sample.am)}</strong>
              <small>{t(sample.topic[0], sample.topic[1])}</small>
            </span>
            <ChevronRight size={14} />
          </button>
        );
      })}
    </div>
  );
}
export function Picker({
  index,
  pick,
}: {
  index: number;
  pick: (n: number) => void;
}) {
  const { t } = useApp(),
    Icon = shops[index];
  return (
    <label className="picker">
      <Icon size={17} />
      {t(samples[index].name, samples[index].am)}
      <ChevronDown size={15} />
      <select
        aria-label="Switch example"
        value={index}
        onChange={(e) => pick(+e.target.value)}
      >
        {samples.map((s, i) => (
          <option key={i} value={i}>
            {t(s.name, s.am)}
          </option>
        ))}
      </select>
    </label>
  );
}
// Never show intermediate currency values on an actual order.
export function OrderTotal({ value }: { value: number }) {
  return (
    <span className="orderAmount" key={value}>
      {money(value)}
    </span>
  );
}
export function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null),
    prev = useRef(value),
    reduce = useReducedMotion();
  useEffect(() => {
    if (prev.current === value || reduce) {
      prev.current = value;
      if (ref.current) ref.current.textContent = money(value);
      return;
    }
    const a = animate(prev.current, value, {
      duration: 0.34,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = money(Math.round(n));
      },
    });
    prev.current = value;
    return () => a.stop();
  }, [value, reduce]);
  return <span ref={ref}>{money(value)}</span>;
}
export function usePlayer(length: number, start = 0, auto = false) {
  const [i, set] = useState(start),
    [play, pause] = useState(auto),
    [speed, rate] = useState(1),
    reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      pause(false);
      if (auto) set(length - 1);
    }
  }, [reduce, auto, length]);
  useEffect(() => {
    if (!play) return;
    if (i >= length - 1) {
      pause(false);
      return;
    }
    const id = setTimeout(() => set(i + 1), (auto ? 1350 : 1750) / speed);
    return () => clearTimeout(id);
  }, [i, play, length, speed, auto]);
  const jump = (n: number) => {
    set(Math.max(0, Math.min(n, length - 1)));
    pause(false);
  };
  const toggle = () => {
    if (i >= length - 1) set(0);
    pause(!play);
  };
  const { t } = useApp();
  const controls = (
    <div className="player">
      <button
        className="icon"
        aria-label="Replay"
        title="Replay"
        onClick={() => {
          set(0);
          pause(true);
        }}
      >
        <RotateCcw />
      </button>
      <button
        className="icon"
        aria-label="Previous"
        disabled={!i}
        onClick={() => jump(i - 1)}
      >
        <SkipBack />
      </button>
      <button
        aria-label={play ? "Pause" : "Play"}
        className="play"
        onClick={toggle}
      >
        <span aria-hidden="true" className="playGlyph" data-playing={play}>
          <i />
          <i />
        </span>
      </button>
      <button
        className="icon"
        aria-label="Next"
        disabled={i >= length - 1}
        onClick={() => jump(i + 1)}
      >
        <SkipForward />
      </button>
      <input
        aria-label="Conversation timeline"
        type="range"
        min={0}
        max={Math.max(0, length - 1)}
        value={i}
        onChange={(e) => jump(+e.target.value)}
        style={{
          background:
            "linear-gradient(to right,var(--lime) " +
            (100 * i) / Math.max(1, length - 1) +
            "%,var(--line) 0%)",
        }}
      />
      <small className="mono">
        {i + 1} / {length}
      </small>
      {!auto && (
        <>
          <button
            onClick={() => rate(speed === 2 ? 0.5 : speed === 0.5 ? 1 : 2)}
          >
            {speed}×
          </button>
          <button onClick={() => jump(length - 1)}>
            {t("Latest", "የመጨረሻ")}
          </button>
        </>
      )}
    </div>
  );
  return {
    i,
    jump,
    controls,
    toggle,
    play,
    seek: (n: number) => {
      set(n);
      pause(false);
    },
  };
}
export function download(
  file: string,
  data: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
