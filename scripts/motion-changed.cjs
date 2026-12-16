#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
// In ra (một dòng, cách nhau dấu phẩy) tên icon mà hình hoặc chuyển động đổi so với một commit gốc, cho CI đo vượt khung
// (npm run motion:clip -- <tên>) chỉ trên icon đổi thay vì cả 3.503 icon.
//   node scripts/motion-changed.cjs <commit gốc>
// Tính: icons/<style>/<danh mục>/<tên>.svg, motion/<tên>.json, khoá đổi trong motion/keyframes/*.json và motion/fit.json.
// Đổi preset (src/lib/motion-presets.ts) hoặc motion/springs.json ảnh hưởng mọi icon: in "*".
const { execFileSync } = require("child_process");
const base = process.argv[2];
if (!base) throw new Error("Cần commit gốc");
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const files = git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean);
if (files.some((f) => f === "src/lib/motion-presets.ts" || f === "motion/springs.json")) {
  console.log("*");
  process.exit(0);
}
const names = new Set();
for (const f of files) {
  let m = f.match(/^icons\/[^/]+\/[^/]+\/([^/]+)\.svg$/);
  if (m) names.add(m[1]);
  m = f.match(/^motion\/([^/]+)\.json$/);
  if (m && !["fit", "springs", "no-flip"].includes(m[1])) names.add(m[1]);
  if (/^motion\/keyframes\/[^/]+\.json$/.test(f) || f === "motion/fit.json") {
    const read = (ref) => {
      try { return JSON.parse(execFileSync("git", ["show", `${ref}:${f}`], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] })); } catch { return {}; }
    };
    const a = read(base), b = read("HEAD");
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) names.add(k);
    }
  }
}
// Tên icon đã xoá thì motion:clip tự bỏ qua.
console.log([...names].sort().join(","));
