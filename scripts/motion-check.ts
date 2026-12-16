// Kiểm tra nhãn bộ phận (data-part) của các icon có file motion/<tên>.json:
// cùng một bộ phận phải nằm cùng chỗ ở mọi style. Vẽ riêng từng bộ phận (sharp), lấy trọng tâm,
// so với style đầu tiên có bộ phận đó; lệch quá ngưỡng là nhãn gán sai (ví dụ map-pin Outline 09/12/2026).
// Chạy sau `npm run icons` (cần public/svg/). Lệnh: npm run motion:check
import { createRequire } from "node:module";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..");
const sharp = createRequire(import.meta.url)("sharp");
const STYLES = ["outline", "outline-duo", "fill", "fill-duo"];
const LIMIT = 2.5; // đơn vị viewBox (lưới 18)
const PX = 72;
// Lệch do hình vẽ khác nhau giữa các style, không phải gán sai nhãn (đã xem tận mắt).
const KNOWN: Record<string, string> = {
  "download/fill/arrow": "Fill chỉ còn thân mũi tên phía trên, đầu mũi tên khoét vào khay",
  "envelope/fill/flap": "Fill tách phong bì thành nắp trên và thân dưới",
  "envelope/fill/body": "Fill tách phong bì thành nắp trên và thân dưới",
  "aperture/fill-duo/l0s0": "Fill Duo vẽ 3 lá chắn lớn thay cho vòng ngoài và 6 lá (chép Iconly, 10/12/2026)",
  "aperture/fill-duo/l0s5": "Fill Duo vẽ 3 lá chắn lớn thay cho vòng ngoài và 6 lá (chép Iconly, 10/12/2026)",
};

async function centroid(svg: string, part: string): Promise<[number, number] | null> {
  const one = svg
    .replace(/ width="\d+" height="\d+"/, ` width="${PX}" height="${PX}"`)
    .replace(/<svg([^>]*)>/, `<svg$1><style>[data-part]:not([data-part="${part}"]){display:none}</style>`)
    .replaceAll("currentColor", "#000")
    .replaceAll("var(--hi-c2,currentColor)", "#000");
  const { data, info } = await sharp(Buffer.from(one)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let sx = 0, sy = 0, n = 0;
  for (let i = 0; i < info.width * info.height; i++) {
    const a = data[i * 4 + 3];
    if (!a) continue;
    sx += (i % info.width) * a;
    sy += Math.floor(i / info.width) * a;
    n += a;
  }
  const k = 18 / PX;
  return n ? [(sx / n) * k, (sy / n) * k] : null;
}

const problems: string[] = [];
let checked = 0;
for (const file of readdirSync(path.join(ROOT, "motion")).filter((f) => f.endsWith(".json"))) {
  const { icon, partMap } = JSON.parse(readFileSync(path.join(ROOT, "motion", file), "utf8"));
  const ref: Record<string, { style: string; c: [number, number] }> = {};
  for (const style of STYLES) {
    const p = path.join(ROOT, "public/svg", style, `${icon}.svg`);
    if (!existsSync(p) || !partMap?.[style]) continue;
    const svg = readFileSync(p, "utf8");
    for (const part of new Set<string>(partMap[style])) {
      if (part === "tint") continue;
      const c = await centroid(svg, part);
      checked++;
      if (!c) {
        problems.push(`${icon} ${style}: bộ phận "${part}" không vẽ ra gì`);
        continue;
      }
      if (!ref[part]) {
        ref[part] = { style, c };
        continue;
      }
      const d = Math.hypot(c[0] - ref[part].c[0], c[1] - ref[part].c[1]);
      if (d > LIMIT && !KNOWN[`${icon}/${style}/${part}`]) {
        problems.push(
          `${icon} ${style}: "${part}" lệch ${d.toFixed(1)} so với ${ref[part].style} ` +
            `(${c.map((v) => v.toFixed(1)).join(",")} / ` + ref[part].c.map((v) => v.toFixed(1)).join(",") + ")"
        );
      }
    }
  }
}

console.log(`motion:check: ${checked} bộ phận, ${problems.length} nghi gán sai nhãn`);
for (const p of problems) console.log("  - " + p);
if (problems.length) process.exitCode = 1;
