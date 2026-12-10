/* eslint-disable @typescript-eslint/no-require-imports */
// So khung hình: hàng đầu là mẫu Iconly (lottie-web), các hàng sau là Animated SVG của Healing ở 4 style, cùng thời điểm.
// Chạy sau npm run icons: node scripts/motion-iconly2/compare.cjs <tên,tên> [--out reports/iconly-compare.png]
// Ảnh ghi vào reports/ (không commit) để duyệt bằng mắt.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "../..");
const args = process.argv.slice(2);
const oi = args.indexOf("--out");
const out = path.resolve(ROOT, oi >= 0 ? args.splice(oi, 2)[1] : "reports/iconly-compare.png");
const names = (args[0] || "").split(",").filter(Boolean);
const kf = JSON.parse(fs.readFileSync(path.join(ROOT, "motion/keyframes/iconly.json"), "utf8"));
const index = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, "references/iconly-animations/index.json"), "utf8")).map((a) => [a.id, a]));
const STYLES = ["outline", "outline-duo", "fill", "fill-duo"];
const TIMES = [0, 100, 200, 300, 400, 500, 600, 750, 900, 1050, 1250, 1480];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 200 } });
  let rows = "";
  const lotties = [];
  for (const n of names) {
    const ref = +(kf[n]?.src.match(/\((\d+)\)/)?.[1]);
    if (ref && index[ref]) {
      const id = lotties.length;
      lotties.push(JSON.parse(fs.readFileSync(path.join(ROOT, "references/iconly-animations", index[ref].file), "utf8")));
      rows += `<tr><td>${n}<br><small>Iconly ${index[ref].name}</small></td>${TIMES.map((t) => `<td><div class="l" data-l="${id}" data-t="${t}"></div></td>`).join("")}</tr>`;
    }
    for (const s of STYLES) {
      const f = path.join(ROOT, "public/svg-animated", s, n + ".svg");
      if (!fs.existsSync(f)) continue;
      const svg = fs.readFileSync(f, "utf8").replace('width="24" height="24"', 'width="56" height="56"');
      rows += `<tr><td><small>${s}</small></td>${TIMES.map((t) => `<td data-t="${t}">${svg}</td>`).join("")}</tr>`;
    }
  }
  await p.setContent(`<style>body{font:11px sans-serif;margin:4px;color:#111}td{padding:2px 4px;border-bottom:1px solid #eee;--hi-c2:#10b98166}.l{width:56px;height:56px}</style><table><tr><td></td>${TIMES.map((t) => `<td>${t}ms</td>`).join("")}</tr>${rows}</table>`);
  await p.addScriptTag({ path: require.resolve("lottie-web/build/player/lottie.min.js") });
  await p.evaluate((lotties) => {
    for (const el of document.querySelectorAll(".l")) {
      const d = lotties[+el.dataset.l];
      const a = lottie.loadAnimation({ container: el, renderer: "svg", loop: false, autoplay: false, animationData: d });
      a.goToAndStop(Math.min(a.totalFrames - 1, (+el.dataset.t * (d.fr || 60)) / 1000), true);
    }
    for (const td of document.querySelectorAll("td[data-t]")) for (const a of td.getAnimations({ subtree: true })) { a.pause(); a.currentTime = +td.dataset.t; }
  }, lotties);
  await p.waitForTimeout(200);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await p.locator("table").screenshot({ path: out });
  console.log("Đã ghi " + path.relative(ROOT, out));
  await b.close();
})();
