// Xuất "Animated SVG": SVG tự chạy chuyển động nhờ CSS @keyframes nhúng bên trong, không cần JavaScript.
// Dùng chung lõi với website (motion-core.ts): cùng spec, cùng lấy mẫu và rút gọn khung, nên chạy y hệt.
// Phần tử có cùng chuỗi khung (ví dụ chuyển động cả khối) dùng chung một @keyframes; lớp trễ dùng animation-delay.
// animationCss không cần DOM (Node dùng được, PR sau); animatedSvg là bản cho trình duyệt.
import { planFor, samplePlan, simplify, transformOf, num, type ElInfo, type KeyframeSpec } from "./motion-core";
import { isColor2, loadKeyframes, strokedShapes } from "./motion-keyframes";
import { specFor } from "./motion-play";
import type { IconStyle } from "./motion-types";

export type Trigger = "loop" | "once" | "hover";
const PAUSE = 1200; // nghỉ giữa hai lượt khi chạy lặp

/** Spec chuyển động của một icon: keyframe riêng nếu có, không thì preset. */
export async function exportSpecFor(name: string, category: string, style: IconStyle): Promise<KeyframeSpec> {
  await loadKeyframes().catch(() => null);
  return specFor(name, category, style);
}

/** Phần tử con của <svg> khi xuất: thông tin cho lõi, cộng hai thao tác gắn pathLength. */
export type ExportEl = ElInfo & { dashSelf: () => void; dashShapes: () => number };

/** CSS chuyển động cho các phần tử con (theo thứ tự) của một <svg class="cls">. */
export function animationCss(els: ExportEl[], spec: KeyframeSpec, cls: string, trigger: Trigger) {
  const dur = spec.dur;
  const cycle = trigger === "loop" ? dur + PAUSE : dur;
  const pct = (t: number) => `${+((t / cycle) * 100).toFixed(2)}%`;
  const run = (name: string) =>
    trigger === "loop" ? `${name} ${cycle}ms linear infinite` : `${name} ${dur}ms linear ${trigger === "once" ? "both" : "backwards"}`;
  const hov = trigger === "hover" ? ":hover" : "";
  const child = (k: number) => `.${cls}${hov}>:nth-child(${k + 1})`;
  const body = (rules: string[]) => (trigger === "loop" ? [...rules, `100%${rules[rules.length - 1].replace(/^[^{]+/, "")}`] : rules).join("");

  const groups = new Map<string, number[]>();
  const lagged: number[] = [];
  const base: string[] = [];
  let draw: { rules: string; lagged: number[] } | null = null;
  els.forEach((el, k) => {
    const plan = planFor(spec, el);
    if (!plan) return;
    const keep = simplify(samplePlan(plan, dur));
    if (plan.lag) lagged.push(k);
    if (plan.rootTf || plan.part || plan.op) {
      const rules = keep.map((s) => {
        const decl: string[] = [];
        const tf = transformOf(plan, s);
        if (tf) decl.push(`transform:${tf}`);
        if (plan.dSelf) decl.push(`stroke-dashoffset:${num(s.d ?? 0)}`);
        if (plan.op) decl.push(`opacity:${num(s.op ?? 1)}`);
        return `${pct(s.t)}{${decl.join(";")}}`;
      });
      const key = body(rules);
      groups.set(key, [...(groups.get(key) ?? []), k]);
      if (plan.dSelf) {
        el.dashSelf();
        base.push(`.${cls}>:nth-child(${k + 1}){stroke-dasharray:1 1}`);
      }
    }
    if (plan.dShapes && el.dashShapes()) {
      draw ??= { rules: body(keep.map((s) => `${pct(s.t)}{stroke-dashoffset:${num(s.d ?? 0)}}`)), lagged: [] };
      if (plan.lag) draw.lagged.push(k);
    }
  });

  const css = [`.${cls}>*{transform-box:view-box;transform-origin:0 0}`, ...base];
  let i = 0;
  for (const [rules, idx] of groups) {
    const name = `${cls}-${i++}`;
    css.push(`@keyframes ${name}{${rules}}`, `${idx.map((k) => child(k)).join(",")}{animation:${run(name)}}`);
  }
  if (draw) {
    const d = draw as { rules: string; lagged: number[] };
    css.push(`.${cls} [pathLength]{stroke-dasharray:1 1}`, `@keyframes ${cls}-d{${d.rules}}`, `.${cls}${hov} [pathLength]{animation:${run(`${cls}-d`)}}`);
    if (d.lagged.length) css.push(`${d.lagged.flatMap((k) => [`${child(k)} [pathLength]`, `${child(k)}[pathLength]`]).join(",")}{animation-delay:50ms}`);
  }
  const lagSel = lagged.filter((k) => [...groups.values()].some((idx) => idx.includes(k)));
  if (lagSel.length) css.push(`${lagSel.map((k) => child(k)).join(",")}{animation-delay:50ms}`);
  css.push(`@media (prefers-reduced-motion:reduce){.${cls} *{animation:none!important}}`);
  return css.join("");
}

/**
 * Tạo SVG tự chạy chuyển động (trình duyệt: đo hộp bộ phận bằng getBBox).
 * loop: lặp, nghỉ 1,2 giây giữa hai lượt; once: một lượt khi tải; hover: khi rê chuột (chỉ khi SVG nhúng trực tiếp).
 */
export function animatedSvg(body: string, spec: KeyframeSpec, opts: { id: string; size?: number; color?: string | null; trigger: Trigger }) {
  const size = opts.size ?? 24;
  const cls = `hi-${opts.id}`.replace(/[^a-zA-Z0-9_-]/g, "-");
  const NS = "http://www.w3.org/2000/svg";
  const host = document.createElementNS(NS, "svg");
  host.setAttribute("viewBox", "0 0 18 18");
  host.setAttribute("width", "18");
  host.setAttribute("height", "18");
  host.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
  host.innerHTML = body;
  document.body.appendChild(host);
  try {
    const els: ExportEl[] = (Array.from(host.children) as SVGGraphicsElement[]).map((el) => ({
      part: el.getAttribute("data-part"),
      color2: isColor2(el),
      bbox: () => el.getBBox(),
      dashSelf: () => el.setAttribute("pathLength", "1"),
      dashShapes: () => {
        const shapes = strokedShapes(el);
        shapes.forEach((s) => s.setAttribute("pathLength", "1"));
        return shapes.length;
      },
    }));
    const css = animationCss(els, spec, cls, opts.trigger);
    let inner = host.innerHTML;
    if (opts.color) inner = inner.replaceAll("currentColor", opts.color);
    return `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="0 0 18 18" class="${cls}">${inner}<style>${css}</style></svg>`;
  } finally {
    host.remove();
  }
}
