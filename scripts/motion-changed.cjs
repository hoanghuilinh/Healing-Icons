#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
// In ra (một dòng, cách nhau dấu phẩy) tên icon mà hình hoặc chuyển động đổi so với một commit gốc, cho CI đo vượt khung
// (npm run motion:clip -- <tên>) chỉ trên icon đổi thay vì cả 3.503 icon.
//   node scripts/motion-changed.cjs <commit gốc>
// Tính: icons/<style>/<danh mục>/<tên>.svg, motion/<tên>.json, khoá đổi trong motion/keyframes/*.json và motion/fit.json.
// Đổi motion/springs.json ảnh hưởng mọi icon: in "*". Đổi preset (src/lib/motion-presets.ts): thêm mọi icon dùng preset.
const { execFileSync } = require("child_process");
const base = process.argv[2];
if (!base) throw new Error("Cần commit gốc");
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const files = git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean);
if (files.includes("motion/springs.json")) {
  console.log("*");
  process.exit(0);
}
const names = new Set();
// Đổi preset: chỉ icon dùng preset ở ít nhất một style (không có keyframe, hoặc keyframe chỉ cho vài style), khoảng 40% bộ (17/12/2026).
if (files.includes("src/lib/motion-presets.ts")) {
  const fs = require("fs"), path = require("path");
  const root = path.resolve(__dirname, "..");
  const kf = {};
  for (const f of ["auto.json", "custom.json", "inward.json", "springs.json", "remade.json"]) {
    const p = path.join(root, "motion/keyframes", f);
    if (fs.existsSync(p)) Object.assign(kf, JSON.parse(fs.readFileSync(p, "utf8")));
  }
  for (const c of fs.readdirSync(path.join(root, "icons/outline"))) {
    for (const f of fs.readdirSync(path.join(root, "icons/outline", c))) {
      const n = f.replace(/\.svg$/, "");
      if (!kf[n] || kf[n].styles) names.add(n);
    }
  }
}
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
