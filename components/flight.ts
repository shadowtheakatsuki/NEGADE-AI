// The form commits immediately. Only the decorative icon travels to the result.
export function flyMessage(form: HTMLFormElement, selector: string) {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !Element.prototype.animate
  )
    return;
  const icon = form.querySelector<SVGElement>(".sendAction svg");
  if (!icon) return;
  const start = icon.getBoundingClientRect();
  const x = start.left + start.width / 2,
    y = start.top + start.height / 2;
  const plane = icon.cloneNode(true) as SVGElement;

  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>(selector);
    if (!target || !form.isConnected) return;
    const dest = target.getBoundingClientRect();
    const tx = dest.left + dest.width / 2,
      ty = dest.top + dest.height / 2;
    const dx = tx - x,
      dy = ty - y;
    const distance = Math.hypot(dx, dy);
    if (!dest.width || distance < 32) return;

    const duration = Math.min(560, 330 + distance * 0.32);
    // A quadratic arc bends upward on desktop and inwards on narrow screens.
    const bend = Math.min(105, distance * 0.34);
    const mx = dx / 2 + (dy / distance) * bend,
      my = dy / 2 - (dx / distance) * bend;
    const frames = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24,
        u = 1 - t;
      const a = 2 * u * t * mx + t * t * dx,
        b = 2 * u * t * my + t * t * dy;
      const angle =
        Math.atan2(u * my + t * (dy - my), u * mx + t * (dx - mx)) +
        Math.PI / 4;
      return {
        transform:
          "translate3d(" +
          a +
          "px," +
          b +
          "px,0) rotate(" +
          angle +
          "rad) scale(" +
          (0.76 + Math.sin(t * Math.PI) * 0.44) +
          ")",
        opacity: Math.min(1, t * 12, u * 6),
      };
    });
    const overlay = document.createElement("div");
    overlay.className = "messageFlight";
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.left = x + "px";
    overlay.style.top = y + "px";
    document.body.append(overlay);
    const options = {
      duration,
      easing: "cubic-bezier(.27,.02,.28,1)",
      fill: "both" as const,
    };
    for (let i = 3; i > 0; i--) {
      const dot = overlay.appendChild(document.createElement("i"));
      dot.style.scale = String(1 - i * 0.19);
      dot.animate(frames, { ...options, delay: i * 21 });
    }
    overlay.append(plane);
    const animation = plane.animate(frames, options);
    const ring = overlay.appendChild(document.createElement("span"));
    ring.style.left = dx + "px";
    ring.style.top = dy + "px";
    const landing = ring.animate(
      [
        { opacity: 0.7, transform: "scale(.3)" },
        { opacity: 0, transform: "scale(1.7)" },
      ],
      {
        delay: duration * 0.75,
        duration: 280,
        fill: "both",
        easing: "ease-out",
      },
    );
    const clean = () => overlay.remove();
    animation.oncancel = clean;
    landing.onfinish = landing.oncancel = clean;
  });
}
