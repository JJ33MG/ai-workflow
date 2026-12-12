// Touch joystick (bottom-left). The page switches to touch layout on the first touch.
import { $ } from "./dom.js";

export function createStick() {
  const v = { x: 0, y: 0 };
  const stick = $("stick"), nub = stick.querySelector(".nub");
  let id = null;
  const move = (e) => {
    const r = stick.getBoundingClientRect(), R = r.width / 2;
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy), m = R * 0.75;
    if (d > m) { dx *= m / d; dy *= m / d; }
    v.x = dx / m; v.y = dy / m;
    nub.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stick.addEventListener("pointerdown", (e) => { e.stopPropagation(); id = e.pointerId; stick.setPointerCapture(id); move(e); });
  stick.addEventListener("pointermove", (e) => { if (e.pointerId === id) move(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; v.x = v.y = 0; nub.style.transform = ""; };
  stick.addEventListener("pointerup", end); stick.addEventListener("pointercancel", end);
  if (isTouch()) document.body.classList.add("touch");
  window.addEventListener("touchstart", () => document.body.classList.add("touch"), { once: true, passive: true });
  return v;
}

export const isTouch = () => { try { return matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0; } catch { return false; } };
