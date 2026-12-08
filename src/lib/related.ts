// Icon liên quan: cùng họ tên (arrow-up, arrow-up-left...), rồi tới chung tag và cùng danh mục.

import type { IconMeta } from "@/lib/icon-types";

const commonPrefix = (a: string[], b: string[]) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

export function relatedIcons(icon: IconMeta, all: IconMeta[], limit = 12): IconMeta[] {
  const parts = icon.n.split("-");
  const tags = new Set(icon.t);
  const scored: { m: IconMeta; s: number }[] = [];
  for (const m of all) {
    if (m.n === icon.n) continue;
    const mp = m.n.split("-");
    const prefix = commonPrefix(parts, mp);
    let s = prefix * 4;
    if (prefix && prefix === Math.min(parts.length, mp.length)) s += 3; // một tên là phần đầu của tên kia
    let shared = 0;
    for (const t of m.t) if (tags.has(t)) shared++;
    s += Math.min(shared, 4);
    if (m.c === icon.c) s += 1;
    if (s >= 5) scored.push({ m, s: s - Math.abs(mp.length - parts.length) * 0.5 });
  }
  return scored
    .sort((a, b) => b.s - a.s || a.m.n.localeCompare(b.m.n))
    .slice(0, limit)
    .map((x) => x.m);
}
