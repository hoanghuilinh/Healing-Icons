// Animation theo keyframe riêng của từng icon (Đợt 2): motion/keyframes/custom.json (làm tay, từng bộ phận)
// và auto.json (tự sinh, cả khối), gộp lúc build thành /data/motion.<hash>.json, tải lười khi bật Animation.
// Track: [ms, giá trị, easing "x1,y1,x2,y2" của đoạn tới mốc sau | null = tuyến tính].
// Mỗi phần tử con của <svg> nhận một animation (Web Animations API) đã gộp: gốc (root) rồi bộ phận (part).
// Icon không có keyframe dùng preset chung (motion-play.ts).
import dataFiles from "@/generated/data-files.json";

export type Track = [number, number, string | null][];
/** o: gốc biến đổi, "vb x y" (toạ độ viewBox) hoặc "fb x% y%" (hộp của chính phần tử). */
export type PartSpec = { o: string; [track: string]: Track | string };
export type KeyframeSpec = { dur: number; src?: string; kind?: string; root?: PartSpec; parts?: Record<string, PartSpec>; tint?: string };

const LAG = 50; // lớp màu phụ (tint) chạy trễ, như preset
const FPS = 60;

let cache: Record<string, KeyframeSpec> | null = null;
let loading: Promise<Record<string, KeyframeSpec>> | null = null;
export function loadKeyframes() {
  loading ??= fetch((dataFiles as { motion: string }).motion)
    .then((r) => r.json() as Promise<Record<string, KeyframeSpec>>)
    .then((d) => (cache = d));
  return loading;
}
export const keyframesFor = (name: string) => cache?.[name];

function bezier(e: string | null, x: number) {
  if (!e) return x;
  const [x1, y1, x2, y2] = e.split(",").map(Number);
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 30; i++) {
    t = (lo + hi) / 2;
    const bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t ** 2 * x2 + t ** 3;
    if (bx < x) lo = t;
    else hi = t;
  }
  return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3;
}

export function value(track: Track, t: number) {
  if (t <= track[0][0]) return track[0][1];
  for (let i = 0; i < track.length - 1; i++) {
    const [t0, v0, e] = track[i], [t1, v1] = track[i + 1];
    if (t <= t1) return t1 === t0 ? v1 : v0 + (v1 - v0) * bezier(e, (t - t0) / (t1 - t0));
  }
  return track[track.length - 1][1];
}

export type State = { r: number; tx: number; ty: number; sx: number; sy: number; d: number | null };
export function stateAt(spec: PartSpec, t: number): State {
  const s: State = { r: 0, tx: 0, ty: 0, sx: 1, sy: 1, d: null };
  for (const [key, tr] of Object.entries(spec)) {
    if (key === "o") continue;
    const v = value(tr as Track, t);
    if (key.startsWith("r")) s.r += v;
    else if (key.startsWith("tx")) s.tx += v;
    else if (key.startsWith("ty")) s.ty += v;
    else if (key === "s" || key.startsWith("s2")) { s.sx *= v; s.sy *= v; }
    else if (key.startsWith("sx")) s.sx *= v;
    else if (key.startsWith("sy")) s.sy *= v;
    else if (key === "d") s.d = v;
  }
  return s;
}

export function originOf(o: string, el: SVGGraphicsElement): [number, number] {
  const [kind, x, y] = o.split(" ");
  if (kind === "vb") return [parseFloat(x), parseFloat(y)];
  const b = el.getBBox();
  return [b.x + (b.width * parseFloat(x)) / 100, b.y + (b.height * parseFloat(y)) / 100];
}

const f = (n: number) => +n.toFixed(4);
function transformOf(s: State, [ox, oy]: [number, number]) {
  if (!s.r && !s.tx && !s.ty && s.sx === 1 && s.sy === 1) return "";
  return `translate(${f(ox + s.tx)}px,${f(oy + s.ty)}px) rotate(${f(s.r)}deg) scale(${f(s.sx)},${f(s.sy)}) translate(${f(-ox)}px,${f(-oy)}px)`;
}

const running = new WeakMap<SVGSVGElement, Animation[]>();

/** Chạy keyframe của icon một lần trên <svg>. Trả về false nếu máy bật giảm chuyển động. */
export function playKeyframes(svg: SVGSVGElement, spec: KeyframeSpec) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  running.get(svg)?.forEach((a) => a.cancel());
  svg.classList.remove("is-playing"); // tắt preset nếu đang chạy dở
  const anims: Animation[] = [];
  for (const node of Array.from(svg.children)) {
    const el = node as SVGGraphicsElement;
    const name = el.getAttribute("data-part") ?? "";
    const isTint = name === "tint";
    const part = isTint ? (spec.tint ? spec.parts?.[spec.tint] : undefined) : spec.parts?.[name];
    if (!spec.root && !part) continue;
    const lag = isTint && part ? LAG : 0;
    const total = spec.dur + lag;
    const rootO = spec.root ? originOf(spec.root.o, el) : null;
    const partO = part ? originOf(part.o, el) : null;
    const n = Math.max(2, Math.round((total / 1000) * FPS));
    const frames: Keyframe[] = [];
    for (let i = 0; i <= n; i++) {
      const t = (total * i) / n;
      const fr: Keyframe = { offset: i / n };
      const tf = [spec.root && rootO ? transformOf(stateAt(spec.root, t), rootO) : "", part && partO ? transformOf(stateAt(part, t - lag), partO) : ""]
        .filter(Boolean)
        .join(" ");
      fr.transform = tf || "none";
      if (part && "d" in part) fr.strokeDashoffset = String(stateAt(part, t - lag).d ?? 0);
      frames.push(fr);
    }
    const dash = !!part && "d" in part;
    el.style.transformBox = "view-box";
    el.style.transformOrigin = "0 0";
    if (dash) {
      el.setAttribute("pathLength", "1");
      el.style.strokeDasharray = "1 1";
    }
    const a = el.animate(frames, { duration: total, easing: "linear" });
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
  }
  running.set(svg, anims);
  return true;
}
