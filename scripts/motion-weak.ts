// Tìm icon chuyển động quá yếu (gần như đứng yên). Chạy sau npm run icons.
//   npm run motion:weak                  mọi icon tự sinh / preset / kiểu nhấn (bỏ icon làm tay), style Outline
//   npm run motion:weak -- bell,umbrella  chỉ vài icon
//   npm run motion:weak -- --fix         icon yếu chuyển sang kiểu nhấn vào trong (motion/keyframes/inward.json), bỏ hệ số ở fit.json
// Cách đo: vẽ Animated SVG Outline, so từng thời điểm (mỗi 25 ms; mọi animation dừng sẵn từ đầu để icon chạy xong trước khi đo không bị tính là đứng yên) với khung nghỉ; độ mạnh = tổng lệch điểm ảnh lớn nhất
// chia cho lượng mực của icon. Kiểu nhấn vào trong đo được khoảng 0,8 đến 1,2; dưới MIN thì coi là yếu (17/12/2026).
// Thoát mã 1 nếu có icon yếu (CI Motion verify chạy trên icon PR đổi).
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { INWARD_VARIANTS, inwardVariant } from "./lib/inward.ts";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "public/svg-animated/outline");
const KF = path.join(ROOT, "motion/keyframes");
const MIN = 0.5;
const U = 4, CELL = 18 * U, COLS = 30, BATCH = 600;

const FIX = process.argv.includes("--fix");
const only = (process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "").split(",").filter(Boolean);
const handMade = new Set(["custom.json", "springs.json", "remade.json"].flatMap((f) => Object.keys(JSON.parse(readFileSync(path.join(KF, f), "utf8")))));
const all = readdirSync(DIR).map((f) => f.replace(/\.svg$/, "")).sort();
const names = (only.length ? only.filter((n) => all.includes(n)) : all).filter((n) => !handMade.has(n));

async function measure(list: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const browser = await chromium.launch();
  for (let b = 0; b < list.length; b += BATCH) {
    const part = list.slice(b, b + BATCH);
    const rows = Math.ceil(part.length / COLS);
    const page = await browser.newPage({ viewport: { width: COLS * CELL, height: rows * CELL }, deviceScaleFactor: 1 });
    const cells = part.map((n, i) => `<div style="position:absolute;left:${(i % COLS) * CELL}px;top:${Math.floor(i / COLS) * CELL}px;width:${CELL}px;height:${CELL}px;overflow:hidden">${readFileSync(path.join(DIR, `${n}.svg`), "utf8").replace('width="24" height="24"', `width="${CELL}" height="${CELL}"`)}</div>`).join("");
    await page.setContent(`<style>body{margin:0;background:#fff;color:#000;--hi-c2:#000}svg{display:block}*{animation-play-state:paused!important}</style>${cells}`);
    const dur: number = await page.evaluate(() => {
      let m = 0;
      for (const a of document.getAnimations()) { a.pause(); const t = a.effect?.getComputedTiming(); m = Math.max(m, Number(t?.delay ?? 0) + Number(t?.duration ?? 0)); }
      return Math.min(m, 3000);
    });
    const shot = async (t: number) => {
      await page.evaluate((tt: number) => new Promise<void>((res) => { for (const a of document.getAnimations()) a.currentTime = tt; requestAnimationFrame(() => requestAnimationFrame(() => res())); }), t);
      const { data, info } = await sharp(await page.screenshot({ type: "png" })).greyscale().raw().toBuffer({ resolveWithObject: true });
      return { data: data as Buffer, w: info.width as number };
    };
    const rest = await shot(0);
    const ink = part.map(() => 0), best = part.map(() => 0);
    const each = (fn: (i: number, k: number) => void) => part.forEach((_, i) => {
      const x0 = (i % COLS) * CELL, y0 = Math.floor(i / COLS) * CELL;
      for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) fn(i, (y0 + y) * rest.w + x0 + x);
    });
    each((i, k) => { ink[i] += (255 - rest.data[k]) / 255; });
    for (let t = 25; t <= dur; t += 25) {
      const s = await shot(t);
      const d = part.map(() => 0);
      each((i, k) => { d[i] += Math.abs(s.data[k] - rest.data[k]) / 255; });
      d.forEach((v, i) => { best[i] = Math.max(best[i], v / Math.max(ink[i], 1)); });
    }
    part.forEach((n, i) => out.set(n, Math.round(best[i] * 1000) / 1000));
    await page.close();
    process.stdout.write(`\r  ${Math.min(b + BATCH, list.length)}/${list.length}`);
  }
  await browser.close();
  return out;
}

const amount = await measure(names);
const weak = [...amount].filter(([, v]) => v < MIN).sort((a, b) => a[1] - b[1]);
const inwardNow = JSON.parse(readFileSync(path.join(KF, "inward.json"), "utf8"));
console.log(`\nmotion:weak: ${weak.length} icon chuyển động yếu (dưới ${MIN})`);
for (const [n, v] of weak) console.log(`  ${n}: ${v}${n in inwardNow ? " (đã là kiểu nhấn)" : ""}`);
writeFileSync(path.join(ROOT, "reports/motion-weak.json"), JSON.stringify(Object.fromEntries(weak), null, 1) + "\n");

if (FIX && weak.length) {
  const category = new Map(readdirSync(path.join(ROOT, "icons/outline")).flatMap((c) => readdirSync(path.join(ROOT, "icons/outline", c)).map((f) => [f.replace(/\.svg$/, ""), c] as const)));
  const INWARD = path.join(KF, "inward.json"), FITS = path.join(ROOT, "motion/fit.json");
  const inward = JSON.parse(readFileSync(INWARD, "utf8"));
  const fit: Record<string, number> = JSON.parse(readFileSync(FITS, "utf8"));
  for (const [n] of weak) {
    if (n in inward) continue; inward[n] = INWARD_VARIANTS[inwardVariant(n, category.get(n) ?? "")]; delete fit[n]; }
  writeFileSync(INWARD, JSON.stringify(inward) + "\n");
  writeFileSync(FITS, JSON.stringify(Object.fromEntries(Object.entries(fit).sort()), null, 1) + "\n");
  console.log(`motion:weak --fix: ${weak.length} icon chuyển sang kiểu nhấn vào trong; chạy lại npm run icons rồi motion:clip`);
} else if (weak.length) process.exitCode = 1;
