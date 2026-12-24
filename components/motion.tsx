"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useSpring, useReducedMotion } from "motion/react";

// Use motion values so pointer travel never re-renders the conversation or its controls.
export function HeroSurface({
  art,
  children,
}: {
  art: ReactNode;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const x = useSpring(0, { stiffness: 100, damping: 23 });
  const y = useSpring(0, { stiffness: 100, damping: 23 });
  function reset() {
    x.set(0);
    y.set(0);
  }
  return (
    <div
      className="heroWrap"
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || e.buttons) return;
        const box = e.currentTarget.getBoundingClientRect();
        x.set(24 * ((e.clientX - box.left) / box.width - 0.5));
        y.set(16 * ((e.clientY - box.top) / box.height - 0.5));
      }}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <motion.div
        aria-hidden
        className="wovenField"
        style={reduce ? {} : { x, y }}
      >
        {art}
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
