"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useSpring, useReducedMotion } from "motion/react";

// The curves share a set of control points. Only the region near the pointer lifts.
function strand(n: number, px = 0, py = 0, strength = 0) {
  const lift = (x: number) =>
    strength *
    Math.exp(-(((px - x) / 320) ** 2)) *
    (0.45 + 0.55 * Math.sin((n / 35) * Math.PI)) *
    (25 + py * 54);
  return `M-30 ${80 + n * 5 - lift(0)} C220 ${40 + n * 9 - lift(220)} 275 ${410 - n * 5 - lift(275)} 568 ${275 + n * 2 - lift(568)} S940 ${70 + n * 6 - lift(940)} 1150 ${200 + n * 4 - lift(1150)} Q1310 ${258 + n * 4 - lift(1310)} 1470 ${12 + n * 4 - lift(1440)}`;
}
export function HeroSurface({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null),
    thread = useRef<SVGSVGElement>(null);
  const x = useSpring(0, { stiffness: 100, damping: 23 }),
    y = useSpring(0, { stiffness: 100, damping: 23 });
  useEffect(() => {
    const surface = host.current!,
      paths = thread.current!.querySelectorAll("path");
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      tx = 0.5,
      ty = 0.5,
      x0 = 0.5,
      y0 = 0.5,
      alpha = 0,
      target = 0;
    const draw = () => {
      frame = 0;
      const settled =
        Math.max(
          Math.abs(tx - x0),
          Math.abs(ty - y0),
          Math.abs(target - alpha),
        ) < 0.002;
      const blend = settled ? 1 : 0.16;
      x0 += (tx - x0) * blend;
      y0 += (ty - y0) * blend;
      alpha += (target - alpha) * blend;
      surface.style.setProperty("--field-x", x0 * 100 + "%");
      surface.style.setProperty("--field-y", y0 * 100 + "%");
      surface.style.setProperty("--field-opacity", String(alpha));
      paths.forEach((path, n) =>
        path.setAttribute("d", strand(n, 1440 * x0, y0, alpha)),
      );
      if (!settled) frame = requestAnimationFrame(draw);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    function move(e: PointerEvent) {
      if (query.matches || e.pointerType === "touch" || e.buttons) return;
      const box = surface.getBoundingClientRect();
      tx = (e.clientX - box.left) / box.width;
      ty = (e.clientY - box.top) / box.height;
      if (alpha === 0) {
        x0 = tx;
        y0 = ty;
      }
      target = 1;
      x.set(24 * (tx - 0.5));
      y.set(16 * (ty - 0.5));
      schedule();
    }
    function leave() {
      if (target === 0) return;
      target = 0;
      x.set(0);
      y.set(0);
      schedule();
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      x.jump(0);
      y.jump(0);
      target = alpha = 0;
      x0 = tx;
      y0 = ty;
      draw();
    }
    surface.addEventListener("pointermove", move, { passive: true });
    surface.addEventListener("pointerdown", move, { passive: true });
    surface.addEventListener("pointerleave", leave);
    surface.addEventListener("pointercancel", leave);
    query.addEventListener("change", stop);
    return () => {
      cancelAnimationFrame(frame);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerdown", move);
      surface.removeEventListener("pointerleave", leave);
      surface.removeEventListener("pointercancel", leave);
      query.removeEventListener("change", stop);
    };
  }, [x, y]);
  return (
    <div className="heroWrap" ref={host}>
      <motion.div aria-hidden className="wovenField" style={{ x, y }}>
        <svg
          ref={thread}
          className="landscape"
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="thread">
              <stop stopColor="currentColor" />
              <stop offset=".45" stopColor="currentColor" stopOpacity=".16" />
              <stop offset="1" stopColor="currentColor" />
            </linearGradient>
          </defs>
          {Array.from({ length: 36 }, (_, n) => (
            <path
              key={n}
              stroke="url(#thread)"
              strokeWidth=".75"
              fill="none"
              d={strand(n)}
            />
          ))}
        </svg>
      </motion.div>
      {children}
    </div>
  );
}

export function FeatureGrid({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return (
    <section
      className="features"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const card = (e.target as Element).closest("article");
        if (!card) return;
        const { clientX, clientY } = e;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--pointer-x", clientX - rect.left + "px");
          card.style.setProperty("--pointer-y", clientY - rect.top + "px");
        });
      }}
    >
      {children}
    </section>
  );
}
