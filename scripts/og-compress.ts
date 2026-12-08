// Chạy sau `next build`: nén ảnh chia sẻ trong out/og/ (PNG bảng màu, nhìn như cũ, nhẹ hơn khoảng 4 lần).
// Ảnh do next/og sinh ra là PNG 32-bit; 3.500+ ảnh làm bản build nặng thêm khoảng 140 MB nếu không nén.

import { readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OG = path.resolve(import.meta.dirname, "..", "out/og");

const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".png")) files.push(p);
  }
};
try {
  walk(OG);
} catch {
  console.log("og-compress: không có out/og, bỏ qua");
  process.exit(0);
}

let before = 0;
let after = 0;
const BATCH = 16;
for (let i = 0; i < files.length; i += BATCH) {
  await Promise.all(
    files.slice(i, i + BATCH).map(async (f) => {
      const size = statSync(f).size;
      const out = await sharp(f).png({ palette: true, quality: 80, compressionLevel: 9, effort: 7 }).toBuffer();
      before += size;
      if (out.length < size) {
        writeFileSync(f, out);
        after += out.length;
      } else after += size;
    }),
  );
}
console.log(`og-compress: ${files.length} ảnh, ${(before / 1e6).toFixed(1)} MB thành ${(after / 1e6).toFixed(1)} MB`);
