// Chạy chuyển động trên website (Đợt 2) bằng Web Animations API, không thư viện ngoài.
// Dữ liệu: motion/keyframes/custom.json (làm tay, từng bộ phận) và auto.json (tự sinh, cả khối), gộp lúc build
// thành /data/motion.<hash>.json, tải lười. Icon không có keyframe dùng preset (presetSpec ở motion-presets.ts).
// Mỗi phần tử con của <svg> nhận một animation đã gộp gốc (root) rồi bộ phận (part); preset draw vẽ lại từng nét.
// Chạy lại khi đang chạy dở: không nhảy về đầu, mà nối mượt từ dáng hiện tại vào lượt mới (BLEND ms).
import dataFiles from "@/generated/data-files.json";
import { planFor, samplePlan, simplify, transformsOf, num, type KeyframeSpec, type Plan, type Sample } from "./motion-core";

export type { Track, PartSpec, KeyframeSpec } from "./motion-core";

const BLEND = 120;
const SHAPES = "path,line,polyline,polygon,rect,circle,ellipse";

let cache: Record<string, KeyframeSpec> | null = null;
let loading: Promise<Record<string, KeyframeSpec>> | null = null;
export function loadKeyframes() {
  loading ??= fetch((dataFiles as { motion: string }).motion)
    .then((r) => r.json() as Promise<Record<string, KeyframeSpec>>)
    .then((d) => (cache = d));
  return loading;
}
export const keyframesFor = (name: string) => cache?.[name];
export const keyframesReady = () => cache !== null;

export const baseOpacity = (el: Element) => parseFloat(el.getAttribute("opacity") ?? "1");
export const isColor2 = (el: Element) => el.matches('[data-color="color-2"]') || !!el.querySelector(':scope > [data-color="color-2"]');
export const strokedShapes = (el: Element) =>
  [el, ...Array.from(el.querySelectorAll(SHAPES))].filter((s) => s.matches(SHAPES) && getComputedStyle(s).stroke !== "none");

const running = new WeakMap<SVGSVGElement, Animation[]>();

type Job = [SVGElement, Keyframe[], number, boolean];
// Việc của từng phần tử (khung đã tính sẵn), giữ theo phần tử: rê chuột lại chỉ còn gọi animate.
const jobsCache = new WeakMap<Element, { spec: KeyframeSpec; jobs: Job[] }>();
function jobsFor(el: SVGGraphicsElement, spec: KeyframeSpec): Job[] {
  const part = el.getAttribute("data-part");
  const plan = planFor(spec, { part, color2: isColor2(el), bbox: () => el.getBBox(), opacity: baseOpacity(el), stroked: strokedShapes(el).length > 0 });
  if (!plan) return [];
  const keep = samplesFor(spec, plan, part);
  const off = (t: number) => Math.min(1, t / spec.dur);
  const jobs: Job[] = [];
  if (plan.rootTf || plan.part || plan.op) {
    const tfs = transformsOf(plan, keep);
    const frames = keep.map((s, i) => {
      const f: Keyframe = { offset: off(s.t), transform: tfs[i] || "none" };
      if (plan.dSelf) f.strokeDashoffset = num(s.d ?? 0);
      if (plan.op) f.opacity = num(s.op ?? 1);
      return f;
    });
    jobs.push([el, frames, plan.lag, plan.dSelf]);
  }
  if (plan.dShapes) {
    const frames = keep.map((s) => ({ offset: off(s.t), strokeDashoffset: num(s.d ?? 0) }));
    for (const sh of strokedShapes(el)) jobs.push([sh as SVGElement, frames, plan.lag, true]);
  }
  return jobs;
}
// Khung đã lấy mẫu và rút gọn, theo spec và bộ phận (không phụ thuộc gốc biến đổi): rê chuột lại khỏi tính lại.
const sampled = new WeakMap<KeyframeSpec, Map<string, Sample[]>>();
function samplesFor(spec: KeyframeSpec, plan: Plan, part: string | null) {
  let m = sampled.get(spec);
  if (!m) sampled.set(spec, (m = new Map()));
  const key = `${part ?? ""}|${plan.dShapes}|${plan.baseOp}|${plan.reveal}`;
  let s = m.get(key);
  if (!s) m.set(key, (s = simplify(samplePlan(plan, spec.dur))));
  return s;
}

/** Chạy chuyển động một lần trên <svg>. Trả về false nếu máy bật giảm chuyển động. */
export function playKeyframes(svg: SVGSVGElement, spec: KeyframeSpec) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const prev = running.get(svg) ?? [];
  // Dáng hiện tại của từng phần tử đang chạy dở, để nối mượt.
  const now = new Map<Element, Keyframe>();
  for (const a of prev) {
    if (a.playState !== "running") continue;
    const el = (a.effect as KeyframeEffect | null)?.target;
    if (!el) continue;
    const cs = getComputedStyle(el);
    now.set(el, { transform: cs.transform, opacity: cs.opacity, strokeDashoffset: cs.strokeDashoffset });
  }
  prev.forEach((a) => a.cancel());
  const anims: Animation[] = [];
  const run = (el: SVGElement, frames: Keyframe[], lag: number, dash: boolean) => {
    el.style.transformBox = "view-box";
    el.style.transformOrigin = "0 0";
    if (dash) {
      el.setAttribute("pathLength", "1");
      el.style.strokeDasharray = "1 2";
    }
    const from = now.get(el);
    if (from) {
      // Bỏ các khung trong BLEND ms đầu, thay bằng dáng hiện tại: trình duyệt nội suy sang lượt mới.
      const rest = frames.filter((f) => (f.offset as number) * spec.dur >= BLEND);
      const keys = Object.keys(frames[0]).filter((k) => k !== "offset");
      frames = [{ offset: 0, ...Object.fromEntries(keys.map((k) => [k, from[k]])) }, ...rest];
    }
    const a = el.animate(frames, { duration: spec.dur, delay: from ? 0 : lag, easing: "linear", fill: "backwards" });
    const clean = () => {
      if (running.get(svg) !== anims) return; // đã có lượt chạy mới thay chỗ
      el.style.removeProperty("transform-box");
      el.style.removeProperty("transform-origin");
      if (dash) {
        el.style.removeProperty("stroke-dasharray");
        el.removeAttribute("pathLength");
      }
    };
    a.onfinish = clean;
    a.oncancel = clean;
    anims.push(a);
  };
  for (const node of Array.from(svg.children)) {
    const el = node as SVGGraphicsElement;
    let c = jobsCache.get(el);
    if (c?.spec !== spec) jobsCache.set(el, (c = { spec, jobs: jobsFor(el, spec) }));
    for (const [target, frames, lag, dash] of c.jobs) run(target, frames, lag, dash);
  }
  running.set(svg, anims);
  return true;
}
