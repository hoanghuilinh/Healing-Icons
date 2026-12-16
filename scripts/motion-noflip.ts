// Chọn icon tự sinh không nên dùng kiểu flip, ghi motion/no-flip.json rồi chạy unflip.py (đổi sang pop / wiggle).
//   1. Soi gương: icon flip có tên chữ / số / tiền / mũi tên / hướng và lệch trái phải từ 10% trở lên (lật giữa chừng
//      thì chữ, mũi tên ngược chiều). Chữ, số, tiền sang pop; còn lại sang wiggle.
//   2. Mỗi danh mục (từ 5 icon tự sinh) tối đa 30% kiểu flip: bỏ lật những icon lệch trái phải nhiều nhất trước,
//      sang kiểu ít hơn trong danh mục giữa pop và wiggle.
// Mục đã có trong no-flip.json giữ nguyên. Chạy sau npm run icons, mỗi khi sinh lại auto.json hoặc nhập icon mới:
//   npm run motion:noflip            (thêm -- --dry để chỉ in danh sách)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = path.resolve(import.meta.dirname, "..");
const dry = process.argv.includes("--dry");
const MIRROR = 0.1, CAP = 0.3, MIN_CAT = 5;
const NAME = /(^|-)(arrow|arrows|chevron|chevrons|caret|text|letter|font|type|heading|number|numbers|share|export|import|upload|download|send|reply|forward|undo|redo|external|left|right|back|next|previous|prev|login|logout|enter|exit|sign|quote|code|terminal|hashtag|percent|dollar|euro|currency|translate|language|sort|bold|italic|underline|indent|outdent|list|align|subscript|superscript|rotate|clockwise|counterclockwise|repeat|shuffle|trending|trend|chart-line|follow|move|swap|exchange|transfer|direction|navigation|play|fast|rewind|skip|media|sidebar|window|tile|discount|scale|size)(-|$)/;
const TEXT = /(text|type|heading|subscript|superscript|dollar|currency|number|code|discount|font|letter|percent|euro)/;

type Spec = { kind: string };
const auto = JSON.parse(readFileSync(path.join(ROOT, "motion/keyframes/auto.json"), "utf8")) as Record<string, Spec>;
const nfFile = path.join(ROOT, "motion/no-flip.json");
const nf = JSON.parse(readFileSync(nfFile, "utf8")) as Record<string, string>;
const icons = (JSON.parse(readFileSync(path.join(ROOT, "public/icons.json"), "utf8")) as { icons: { name: string; category: string }[] }).icons;
const cat = Object.fromEntries(icons.map((i) => [i.name, i.category]));
// Icon có keyframe làm tay (springs.json, custom.json) thắng auto.json lúc build: không xét.
const manual = new Set(["springs.json", "custom.json", "inward.json"].flatMap((f) => Object.keys(JSON.parse(readFileSync(path.join(ROOT, "motion/keyframes", f), "utf8")))));
const flips = Object.keys(auto).filter((n) => auto[n].kind === "flip" && !(n in nf) && !manual.has(n));

// Độ lệch trái phải: tỉ lệ điểm ảnh khác nhau giữa icon và ảnh soi gương của nó (Outline, 64px).
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 200, height: 80 } });
await page.setContent('<div id=a style="position:absolute;left:0;top:0;width:64px;height:64px"></div><div id=b style="position:absolute;left:100px;top:0;width:64px;height:64px;transform:scaleX(-1)"></div>');
const asym: Record<string, number> = {};
for (const n of flips) {
  const svg = readFileSync(path.join(ROOT, "public/svg/outline", `${n}.svg`), "utf8").replace('width="24" height="24"', 'width="64" height="64"');
  await page.evaluate((svg: string) => {
    document.getElementById("a")!.innerHTML = svg;
    document.getElementById("b")!.innerHTML = svg;
  }, svg);
  const [A, B] = await Promise.all(["#a", "#b"].map(async (s) => sharp(await page.locator(s).screenshot()).greyscale().raw().toBuffer()));
  let ink = 0, bad = 0;
  for (let i = 0; i < A.length; i++) {
    const x = 255 - A[i], y = 255 - B[i];
    if (x > 60 || y > 60) ink++;
    if (Math.abs(x - y) > 96) bad++;
  }
  asym[n] = bad / Math.max(1, ink);
}
await browser.close();

const add: Record<string, string> = {};
// 1. Soi gương
for (const n of flips) if (NAME.test(n) && asym[n] >= MIRROR) add[n] = TEXT.test(n) ? "pop" : "wiggle";
// 2. Giới hạn flip theo danh mục
const kindOf = (n: string) => (n in add ? add[n] : n in nf && auto[n].kind === "flip" ? nf[n] : auto[n].kind);
const live = Object.keys(auto).filter((n) => !manual.has(n));
const cats = [...new Set(live.map((n) => cat[n]))];
for (const c of cats) {
  const members = live.filter((n) => cat[n] === c);
  if (members.length < MIN_CAT) continue;
  const cap = Math.floor(CAP * members.length);
  const left = members.filter((n) => kindOf(n) === "flip").sort((a, b) => (asym[b] ?? 0) - (asym[a] ?? 0));
  for (const n of left.slice(0, Math.max(0, left.length - cap))) {
    const count = (k: string) => members.filter((m) => kindOf(m) === k).length;
    add[n] = count("pop") <= count("wiggle") ? "pop" : "wiggle";
  }
}

const names = Object.keys(add).sort();
console.log(`motion:noflip: ${names.length} icon mới bỏ kiểu flip (${names.filter((n) => add[n] === "pop").length} pop, ${names.filter((n) => add[n] === "wiggle").length} wiggle)`);
if (dry || !names.length) {
  for (const n of names) console.log(`  ${n} (${cat[n]}) -> ${add[n]}, lệch ${(asym[n] * 100).toFixed(0)}%`);
} else {
  writeFileSync(nfFile, JSON.stringify({ ...nf, ...add }, null, 2) + "\n");
  console.log(execFileSync("python3", [path.join(ROOT, "scripts/motion-ref-v1/unflip.py")], { encoding: "utf8" }).trim());
}
