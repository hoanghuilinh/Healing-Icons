// Xuất "Animated SVG": SVG tự chạy chuyển động nhờ CSS @keyframes nhúng bên trong, không cần JavaScript.
// Dùng chung dữ liệu với website: keyframe riêng (motion-keyframes.ts) hoặc preset danh mục (đổi sang
// cùng định dạng track ở presetSpec). Mỗi phần tử con của <svg> được lấy mẫu 60 khung hình/giây rồi rút gọn:
// bỏ khung nằm trên đường thẳng nối hai khung giữ lại (sai số nhỏ hơn TOL), nên file vẫn gọn.
import { loadKeyframes, keyframesFor, originOf, stateAt, value, type KeyframeSpec, type PartSpec, type Track } from "./motion-keyframes";
import { presetFor, type PresetChoice } from "./motion-presets";
import type { IconStyle } from "./motion-types";

export type Trigger = "loop" | "once" | "hover";
/** Spec dùng để xuất: keyframe riêng, hoặc preset (lag2: lớp color-2 chạy trễ; draw: vẽ lại mọi nét). */
export type ExportSpec = KeyframeSpec & { lag2?: boolean; draw?: boolean };

const E = "0.33,0,0.67,1"; // easy ease, như motion/presets.css
const LAG = 50;
const FPS = 60;
const PAUSE = 1200; // nghỉ giữa hai lượt khi chạy lặp

const steps = (dur: number, vals: number[]): Track => vals.map((v, i) => [Math.round((dur * i) / (vals.length - 1)), v, null]);
const at = (pts: [number, number][], ease: string | null = null): Track => pts.map(([t, v]) => [t, v, ease]);

/** Preset của motion/presets.css viết lại thành track, cùng số đo. */
export function presetSpec(c: PresetChoice): ExportSpec {
  const o = "vb 9 9";
  const base = { kind: "preset", lag2: true };
  switch (c.preset) {
    case "bounce":
      return { ...base, dur: 600, root: { o, s: at([[0, 1], [72, 0.6], [192, 1.14], [288, 0.94], [384, 1.04], [480, 0.99], [600, 1]]) } };
    case "pulse":
      return { ...base, dur: 600, root: { o, s: steps(600, [1, 1.16, 1.17, 1.05, 0.92, 0.89, 0.95, 1.02, 1.04, 1.02, 1]) } };
    case "wiggle":
      return { ...base, dur: 600, root: { o, r: steps(600, [0, 13.7, 7.5, -6.6, -9.1, 0, 6.1, 2.8, -1.9, -1.5, 0]) } };
    case "rotate":
      return { ...base, dur: 810, root: { o, r: at([[0, 0], [810, 360]], E) } };
    case "slide": {
      const dx = c.dx ?? 3.4, dy = c.dy ?? 0;
      return {
        ...base,
        dur: 600,
        root: {
          o,
          tx: at([[0, 0], [240, dx], [246, -dx], [600, 0]], E),
          ty: at([[0, 0], [240, dy], [246, -dy], [600, 0]], E),
          op: at([[0, 1], [240, 0], [246, 0], [600, 1]], E),
        },
      };
    }
    case "draw":
      return { ...base, draw: true, dur: 600, root: { o, d: at([[0, 1], [600, 0]], E) } };
  }
}

/** Spec chuyển động của một icon: keyframe riêng nếu có, không thì preset. */
export async function exportSpecFor(name: string, category: string, style: IconStyle): Promise<ExportSpec> {
  await loadKeyframes();
  return keyframesFor(name) ?? presetSpec(presetFor(name, category, style));
}

const TOL = { t: 0.01, r: 0.3, s: 0.003, d: 0.004, op: 0.01 };
type Frame = { t: number; root: number[]; part: number[]; d: number | null; op: number | null };

const vec = (sp: PartSpec | undefined, t: number) => {
  if (!sp) return [];
  const s = stateAt(sp, t);
  return [s.r, s.tx, s.ty, s.sx, s.sy];
};
const tolOf = [TOL.r, TOL.t, TOL.t, TOL.s, TOL.s];

/** Khung i..j: mọi khung giữa có nằm trên đoạn thẳng nối i và j (trong sai số) không. */
function straight(fr: Frame[], i: number, j: number) {
  const a = fr[i], b = fr[j];
  for (let k = i + 1; k < j; k++) {
    const c = fr[k], u = (c.t - a.t) / (b.t - a.t);
    const off = (x: number, y: number, z: number, tol: number) => Math.abs(x + (y - x) * u - z) > tol;
    for (let n = 0; n < a.root.length; n++) if (off(a.root[n], b.root[n], c.root[n], tolOf[n])) return false;
    for (let n = 0; n < a.part.length; n++) if (off(a.part[n], b.part[n], c.part[n], tolOf[n])) return false;
    if (a.d !== null && off(a.d, b.d!, c.d!, TOL.d)) return false;
    if (a.op !== null && off(a.op, b.op!, c.op!, TOL.op)) return false;
  }
  return true;
}

function simplify(fr: Frame[]) {
  const keep = [fr[0]];
  let i = 0;
  while (i < fr.length - 1) {
    let j = i + 1;
    while (j + 1 < fr.length && straight(fr, i, j + 1)) j++;
    keep.push(fr[j]);
    i = j;
  }
  return keep;
}

const num = (n: number) => String(+n.toFixed(3));
const fnList = (v: number[], [ox, oy]: [number, number]) =>
  `translate(${num(ox + v[1])}px,${num(oy + v[2])}px) rotate(${num(v[0])}deg) scale(${num(v[3])},${num(v[4])}) translate(${num(-ox)}px,${num(-oy)}px)`;

/**
 * Tạo SVG tự chạy chuyển động. Cần DOM (đo hộp của bộ phận bằng getBBox), chỉ gọi phía trình duyệt.
 * loop: chạy lặp, nghỉ 1,2 giây giữa hai lượt; once: chạy một lượt khi tải; hover: chạy khi rê chuột (chỉ khi SVG nhúng trực tiếp).
 */
export function animatedSvg(body: string, spec: ExportSpec, opts: { id: string; size?: number; color?: string | null; trigger: Trigger }) {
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
    const kids = Array.from(host.children) as SVGGraphicsElement[];
    const isLagged = (el: Element) =>
      spec.lag2 ? el.matches('[data-color="color-2"]') || !!el.querySelector(':scope > [data-color="color-2"]') : el.getAttribute("data-part") === "tint" && !!spec.tint;
    const anyLag = kids.some(isLagged);
    const T = spec.dur + (anyLag ? LAG : 0);
    const cycle = opts.trigger === "loop" ? T + PAUSE : T;
    const n = Math.max(2, Math.round((T / 1000) * FPS));
    const css: string[] = [`.${cls}>*{transform-box:view-box;transform-origin:0 0}`];
    const run = (name: string) => (opts.trigger === "loop" ? `${name} ${cycle}ms linear infinite` : `${name} ${T}ms linear${opts.trigger === "once" ? " both" : ""}`);
    const sel = (k: number, extra = "") => `.${cls}${opts.trigger === "hover" ? ":hover" : ""}>:nth-child(${k + 1})${extra}`;
    const pct = (t: number) => `${+((t / cycle) * 100).toFixed(2)}%`;

    kids.forEach((el, k) => {
      const name = el.getAttribute("data-part") ?? "";
      const isTint = name === "tint";
      const part = spec.lag2 ? undefined : isTint ? (spec.tint ? spec.parts?.[spec.tint] : undefined) : spec.parts?.[name];
      const root = spec.root;
      if (!root && !part) return;
      const lag = isLagged(el) && (part || spec.lag2) ? LAG : 0;
      const rootO = root ? originOf(root.o, el) : null;
      const partO = part ? originOf(part.o, el) : null;
      const hasD = !!part && "d" in part;
      const hasOp = !!root && "op" in root;
      const transformed = !!root && Object.keys(root).some((key) => !["o", "op", "d"].includes(key));
      // Lưới 60 khung hình/giây, cộng thêm đúng các mốc keyframe (giữ góc gãy và bước nhảy của track).
      const keys = [root, part].flatMap((sp) =>
        sp ? Object.entries(sp).flatMap(([key, tr]) => (key === "o" ? [] : (tr as Track).map(([ms]) => ms + lag))) : [],
      );
      const times = [...new Set([...Array.from({ length: n + 1 }, (_, i) => (T * i) / n), ...keys.filter((x) => x > 0 && x < T)])]
        .sort((a, b) => a - b)
        .filter((x, i, arr) => i === 0 || x - arr[i - 1] > 0.5);
      const frames: Frame[] = [];
      for (const t of times) {
        const tt = t - lag;
        frames.push({
          t,
          root: root && transformed ? vec(root, tt) : [],
          part: vec(part, tt),
          d: hasD ? (stateAt(part!, tt).d ?? 0) : spec.draw ? (stateAt(root!, tt).d ?? 0) : null,
          op: hasOp ? value(root!.op as Track, tt) : null,
        });
      }
      const keep = simplify(frames);
      const kf = `${cls}-${k}`;
      const rules = keep.map((f) => {
        const decl: string[] = [];
        const tf = [f.root.length && rootO ? fnList(f.root, rootO) : "", f.part.length && partO ? fnList(f.part, partO) : ""].filter(Boolean).join(" ");
        if (tf) decl.push(`transform:${tf}`);
        if (hasD && f.d !== null) decl.push(`stroke-dashoffset:${num(f.d)}`);
        if (f.op !== null) decl.push(`opacity:${num(f.op)}`);
        return `${pct(f.t)}{${decl.join(";")}}`;
      });
      if (opts.trigger === "loop") rules.push(`100%{${rules[rules.length - 1].replace(/^[^{]+\{/, "").replace(/\}$/, "")}}`);
      if (rules.some((r) => r.length > r.indexOf("{") + 2)) {
        css.push(`@keyframes ${kf}{${rules.join("")}}`);
        css.push(`${sel(k)}{animation:${run(kf)}}`);
      }
      if (hasD) {
        el.setAttribute("pathLength", "1");
        css.push(`.${cls}>:nth-child(${k + 1}){stroke-dasharray:1 1}`);
      }
      // Preset draw: vẽ lại mọi nét bên trong phần tử.
      if (spec.draw) {
        const shapes = [el, ...Array.from(el.querySelectorAll("path,line,polyline,polygon,rect,circle,ellipse"))].filter(
          (s) => s.matches("path,line,polyline,polygon,rect,circle,ellipse") && getComputedStyle(s).stroke !== "none",
        );
        if (!shapes.length) return;
        shapes.forEach((s) => s.setAttribute("pathLength", "1"));
        const dk = `${cls}-d${k}`;
        const dr = keep.map((f) => `${pct(f.t)}{stroke-dashoffset:${num(f.d ?? 0)}}`);
        if (opts.trigger === "loop") dr.push("100%{stroke-dashoffset:0}");
        css.push(`@keyframes ${dk}{${dr.join("")}}`);
        css.push(`${sel(k, " [pathLength]")},${sel(k, "[pathLength]")}{stroke-dasharray:1 1;animation:${run(dk)}}`);
      }
    });
    css.push(`@media (prefers-reduced-motion:reduce){.${cls} *{animation:none!important}}`);
    let inner = host.innerHTML;
    if (opts.color) inner = inner.replaceAll("currentColor", opts.color);
    return `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="0 0 18 18" class="${cls}">${inner}<style>${css.join("")}</style></svg>`;
  } finally {
    host.remove();
  }
}
