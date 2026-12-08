// Tìm icon theo tên, tag và danh mục. Xếp hạng: trùng tên > tên bắt đầu bằng từ khoá
// > một từ trong tên > tag > danh mục > chứa chuỗi. Nhiều từ: icon phải khớp mọi từ.

import type { IconMeta } from "@/lib/icon-types";

const norm = (s: string) => s.toLowerCase().trim();
const singular = (w: string) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

function scoreWord(icon: IconMeta, word: string, categoryLabel: string): number {
  const name = icon.n;
  const parts = name.split("-");
  const w = singular(word);
  if (name === word) return 100;
  if (name.startsWith(word)) return 80;
  if (parts.includes(word) || parts.includes(w)) return 70;
  if (icon.t.some((t) => t === word || singular(t) === w)) return 50;
  if (parts.some((p) => p.startsWith(word))) return 40;
  if (icon.t.some((t) => t.startsWith(word))) return 30;
  if (norm(categoryLabel).includes(word) || icon.c.includes(word)) return 20;
  if (name.includes(word)) return 10;
  return 0;
}

export function searchIcons(icons: IconMeta[], query: string, labelOf: (slug: string) => string): IconMeta[] {
  const words = norm(query).replace(/[-_]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return icons;
  const joined = words.join("-");
  const scored: { icon: IconMeta; score: number }[] = [];
  for (const icon of icons) {
    let total = 0;
    let all = true;
    for (const w of words) {
      const s = scoreWord(icon, w, labelOf(icon.c));
      if (!s) {
        all = false;
        break;
      }
      total += s;
    }
    if (!all) continue;
    if (icon.n === joined) total += 200;
    else if (icon.n.startsWith(joined)) total += 50;
    scored.push({ icon, score: total - icon.n.length * 0.1 });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.icon);
}
