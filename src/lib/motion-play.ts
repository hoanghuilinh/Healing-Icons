// Chạy preset chuyển động một lần trên <svg> của icon (Đợt 2, công tắc Animation ở lưới).
// CSS: motion/presets.css. Máy bật "giảm chuyển động" thì CSS tự tắt animation.

import { presetFor, type PresetChoice } from "./motion-presets";
import { keyframesFor, loadKeyframes, playKeyframes } from "./motion-keyframes";
import type { IconStyle } from "./motion-types";

const SHAPES = "path,line,polyline,polygon,rect,circle,ellipse";
const timers = new WeakMap<SVGSVGElement, number>();

export function playMotion(svg: SVGSVGElement, choice: PresetChoice) {
  svg.classList.add("hi-motion");
  svg.dataset.preset = choice.preset;
  if (choice.dx !== undefined) {
    svg.style.setProperty("--hi-dx", `${choice.dx}px`);
    svg.style.setProperty("--hi-dy", `${choice.dy ?? 0}px`);
  }
  if (choice.preset === "draw") {
    svg.querySelectorAll(SHAPES).forEach((el) => {
      if (getComputedStyle(el).stroke !== "none") el.setAttribute("pathLength", "1");
    });
  }
  svg.classList.remove("is-playing");
  void svg.getBoundingClientRect(); // chạy lại từ đầu nếu đang chạy dở
  svg.classList.add("is-playing");
  const cs = getComputedStyle(svg);
  const ms = (v: string) => (v.trim().endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000) || 0;
  const total = ms(cs.getPropertyValue("--hi-motion-duration")) + ms(cs.getPropertyValue("--hi-motion-lag")) + 100;
  window.clearTimeout(timers.get(svg));
  timers.set(svg, window.setTimeout(() => svg.classList.remove("is-playing"), total));
}

/** Chạy chuyển động của một icon: keyframe riêng nếu có (tải dữ liệu khi cần), không thì preset. */
export async function playIcon(svg: SVGSVGElement, name: string, category: string, style: IconStyle) {
  await loadKeyframes().catch(() => null);
  const spec = keyframesFor(name);
  if (spec) playKeyframes(svg, spec);
  else playMotion(svg, presetFor(name, category, style));
}
