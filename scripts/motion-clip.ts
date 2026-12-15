// Tìm icon mà chuyển động vượt ra ngoài khung 18 x 18 (bị cắt khi hiển thị). Chạy sau npm run icons.
//   npm run motion:clip                 mọi icon, 4 style; ghi reports/motion-clip.json và in tóm tắt
//   npm run motion:clip -- bell,umbrella   chỉ vài icon
// Cách đo: vẽ Animated SVG với overflow visible, có lề 6 đơn vị quanh khung; tạm dừng mọi animation ở từng thời điểm
// (mỗi 25 ms tới hết lượt), chụp, đếm điểm mực nằm ngoài khung (cho phép lệch 0,5 đơn vị cho khử răng cưa).
// Mực tính theo độ đậm, nên phần đang mờ dần (độ mờ thấp) ít bị tính.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "public/svg-animated");
const STYLES = ["outline", "outline-duo", "fill", "fill-duo"];
const U = 2; // px mỗi đơn vị viewBox
const M = 6; // lề (đơn vị)
const CELL = (18 + 2 * M) * U;
const COLS = 40;
const TOL = 0.5 * U; // px
const MIN_INK = 4; // tổng độ đậm (đơn vị: điểm đen đặc) tối thiểu để tính là bị cắt

const only = (process.argv[2] ?? "").split(",").filter(Boolean);
const names = only.length ? only : readdirSync(path.join(DIR, "outline")).map((f) => f.replace(/\.svg$/, "")).sort();
const items = names.flatMap((n) => STYLES.map((s) => ({ n, s })));

type Hit = { n: string; s: string; out: number; t: number; side: string };
const worst = new Map<string, Hit>();

const browser = await chromium.launch();
const BATCH = 800;
for (let b = 0; b < items.length; b += BATCH) {
  const part = items.slice(b, b + BATCH);
  const rows = Math.ceil(part.length / COLS);
  const page = await browser.newPage({ viewport: { width: COLS * CELL, height: rows * CELL }, deviceScaleFactor: 1 });
  const cells = part
    .map(({ n, s }, i) => {
      const svg = readFileSync(path.join(DIR, s, `${n}.svg`), "utf8").replace('width="24" height="24"', `width="${18 * U}" height="${18 * U}"`);
      return `<div style="position:absolute;left:${(i % COLS) * CELL + M * U}px;top:${Math.floor(i / COLS) * CELL + M * U}px;width:${18 * U}px;height:${18 * U}px">${svg}</div>`;
    })
    .join("");
  await page.setContent(`<style>body{margin:0;background:#fff;color:#000;--hi-c2:#000}svg{overflow:visible;display:block}</style>${cells}`);
  const dur: number = await page.evaluate(() => {
    let m = 0;
    for (const a of document.getAnimations()) {
      a.pause();
      const t = a.effect?.getComputedTiming();
      m = Math.max(m, Number(t?.delay ?? 0) + Number(t?.duration ?? 0));
    }
    return Math.min(m, 3000);
  });
  for (let t = 0; t <= dur; t += 25) {
    await page.evaluate((tt: number) => {
      for (const a of document.getAnimations()) a.currentTime = tt;
    }, t);
    const png = await page.screenshot({ type: "png" });
    const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
    part.forEach(({ n, s }, i) => {
      const x0 = (i % COLS) * CELL, y0 = Math.floor(i / COLS) * CELL;
      const lo = M * U - TOL, hi = (M + 18) * U + TOL;
      let ink = 0, far = 0;
      const sides = { left: 0, right: 0, top: 0, bottom: 0 };
      for (let y = 0; y < CELL; y++) {
        for (let x = 0; x < CELL; x++) {
          if (x >= lo && x < hi && y >= lo && y < hi) continue;
          const v = (255 - data[(y0 + y) * info.width + x0 + x]) / 255;
          if (v < 0.15) continue;
          ink += v;
          const d = Math.max(lo - x, x - hi + 1, lo - y, y - hi + 1, 0) / U;
          far = Math.max(far, d);
          if (x < lo) sides.left += v;
          if (x >= hi) sides.right += v;
          if (y < lo) sides.top += v;
          if (y >= hi) sides.bottom += v;
        }
      }
      if (ink < MIN_INK) return;
      const key = `${n}/${s}`;
      const prev = worst.get(key);
      const out = Math.round((far + 0.5) * 100) / 100; // đơn vị viewBox vượt ra ngoài khung
      if (!prev || out > prev.out) {
        const side = Object.entries(sides).sort((a, b) => b[1] - a[1])[0][0];
        worst.set(key, { n, s, out, t, side });
      }
    });
  }
  await page.close();
  process.stdout.write(`\r  ${Math.min(b + BATCH, items.length)}/${items.length}`);
}
await browser.close();

const hits = [...worst.values()].sort((a, b) => b.out - a.out);
mkdirSync(path.join(ROOT, "reports"), { recursive: true });
if (!only.length) writeFileSync(path.join(ROOT, "reports/motion-clip.json"), JSON.stringify(hits, null, 1));
const icons = new Set(hits.map((h) => h.n));
console.log(`\nmotion:clip: ${icons.size} icon (${hits.length} icon x style) vượt khung`);
for (const h of hits.slice(0, 30)) console.log(`  ${h.n} ${h.s}: ${h.out} đơn vị, ${h.side}, ${h.t} ms`);
if (hits.length) process.exitCode = 1;
