// Đo khung bao hình vẽ (đơn vị viewBox 18 x 18) của icon đã chuẩn hoá, trong Chromium (Playwright).
// Tính cả transform và nửa nét stroke. Dùng cho icons:import: báo hình ra ngoài khung và style bị dịch lệch
// (Linh, 16/12/2026: 14 file Fill lệch 0,5 nên lố khung, chỉ thấy khi làm animation).
import { createRequire } from "node:module";

export type Box = [number, number, number, number];
const require = createRequire(import.meta.url);

/** null nếu máy không có Playwright (bỏ qua bước đo, không chặn nhập icon). */
export async function measureBounds(items: { key: string; body: string }[]): Promise<Map<string, Box> | null> {
  // Kiểu tối thiểu đủ dùng: Playwright không nằm trong dependencies (CI cài riêng bản global).
  type Page = { evaluate<R, A>(fn: (arg: A) => R | Promise<R>, arg: A): Promise<R> };
  let chromium: { launch: () => Promise<{ newPage: () => Promise<Page>; close: () => Promise<void> }> };
  try {
    ({ chromium } = require("playwright"));
  } catch {
    return null;
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const out = new Map<string, Box>();
  const S = 100; // px mỗi đơn vị
  for (let i = 0; i < items.length; i += 400) {
    const batch = items.slice(i, i + 400);
    const res: (Box | null)[] = await page.evaluate(
      ({ bodies, S }: { bodies: string[]; S: number }) => {
        document.body.style.margin = "0";
        return bodies.map((body) => {
          document.body.innerHTML = `<svg viewBox="0 0 18 18" width="${18 * S}" height="${18 * S}" style="overflow:visible;position:absolute;left:${5 * S}px;top:${5 * S}px">${body}</svg>`;
          const svg = document.body.firstElementChild as SVGSVGElement;
          const o = svg.getBoundingClientRect();
          let b: number[] | null = null;
          for (const e of svg.querySelectorAll("path,circle,rect,ellipse,line,polyline,polygon")) {
            if ((e as Element).closest("defs,clipPath,mask")) continue;
            const r = (e as Element).getBoundingClientRect();
            if (!r.width && !r.height) continue;
            const cs = getComputedStyle(e as Element);
            const st = cs.stroke && cs.stroke !== "none" ? (parseFloat(cs.strokeWidth) || 0) / 2 : 0;
            const box = [(r.left - o.left) / S - st, (r.top - o.top) / S - st, (r.right - o.left) / S + st, (r.bottom - o.top) / S + st];
            b = b ? [Math.min(b[0], box[0]), Math.min(b[1], box[1]), Math.max(b[2], box[2]), Math.max(b[3], box[3])] : box;
          }
          return b && (b.map((v) => Math.round(v * 1000) / 1000) as [number, number, number, number]);
        });
      },
      { bodies: batch.map((x) => x.body), S },
    );
    res.forEach((r, j) => r && out.set(batch[j].key, r));
  }
  // Khung bao cộng nửa nét ở cả hai chiều nên phóng đại ở nét chéo / cung: icon nghi lố khung thì vẽ ra
  // điểm ảnh (40 px mỗi đơn vị, trừ 1 px viền khử răng cưa: nét chạm đúng mép như hand-check không bị tính là lố) và lấy khoảng cách mực xa nhất ngoài khung làm số đo thật.
  const suspects = items.filter((x) => out.has(x.key) && overflow(out.get(x.key)!) > 0.05);
  for (const x of suspects) {
    const far: number = await page.evaluate(async (body: string) => {
      const P = 40, M = 4, W = (18 + 2 * M) * P;
      const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-M} ${-M} ${18 + 2 * M} ${18 + 2 * M}" width="${W}" height="${W}" style="color:#000">${body}</svg>`;
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = W;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, W, W).data;
      let far = 0;
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++) {
          if (d[(y * W + x) * 4 + 3] < 128) continue;
          const u = Math.max(M * P - x, x + 1 - (M + 18) * P, M * P - y, y + 1 - (M + 18) * P);
          if (u > 1) far = Math.max(far, (u - 1) / P);
        }
      return far;
    }, x.body);
    const b = out.get(x.key)!;
    // Giữ khung bao nhưng kẹp phần lố về đúng số đo điểm ảnh.
    out.set(x.key, [Math.max(b[0], -far), Math.max(b[1], -far), Math.min(b[2], 18 + far), Math.min(b[3], 18 + far)]);
  }
  await browser.close();
  return out;
}

/** Phần lố ra ngoài khung 18 x 18 lớn nhất (đơn vị viewBox), 0 nếu nằm trọn. */
export const overflow = (b: Box) => Math.max(0, -b[0], -b[1], b[2] - 18, b[3] - 18);

/** Cùng kích thước hình (sai số 0,02) nhưng dịch chỗ từ 0,25 trở lên: dấu hiệu dời nhầm vị trí khi vẽ. */
export function shifted(a: Box, b: Box): [number, number] | null {
  const same = Math.abs(a[2] - a[0] - (b[2] - b[0])) < 0.02 && Math.abs(a[3] - a[1] - (b[3] - b[1])) < 0.02;
  const dx = Math.round((a[0] - b[0]) * 100) / 100, dy = Math.round((a[1] - b[1]) * 100) / 100;
  return same && (Math.abs(dx) >= 0.25 || Math.abs(dy) >= 0.25) ? [dx, dy] : null;
}
