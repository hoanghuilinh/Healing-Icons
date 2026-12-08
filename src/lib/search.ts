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

// ---- Gợi ý khi không có kết quả ----
// Từ đồng nghĩa hay gặp (từ người dùng gõ -> từ có trong tên / tag của bộ icon).
const SYNONYMS: Record<string, string[]> = {
  trash: ["delete", "bin"],
  remove: ["delete", "minus"],
  bin: ["delete", "trash"],
  cog: ["gear", "settings"],
  setting: ["gear", "settings"],
  magnifier: ["search"],
  find: ["search"],
  person: ["user"],
  people: ["users"],
  profile: ["user"],
  house: ["home"],
  mail: ["envelope", "email"],
  email: ["envelope", "mail"],
  picture: ["image", "photo"],
  photo: ["image", "camera"],
  bell: ["notification"],
  alert: ["warning", "notification"],
  error: ["warning", "xmark"],
  close: ["xmark"],
  cross: ["xmark"],
  tick: ["check"],
  done: ["check"],
  plus: ["add"],
  add: ["plus"],
  edit: ["pen", "pencil"],
  write: ["pen", "pencil"],
  love: ["heart"],
  like: ["heart", "thumbs-up"],
  favorite: ["star", "heart"],
  money: ["dollar", "wallet"],
  cart: ["shopping"],
  time: ["clock"],
  date: ["calendar"],
  phone: ["mobile", "call"],
  chat: ["message", "comment"],
  lock: ["security", "padlock"],
  play: ["media-play"],
};

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// Từ vựng của bộ icon kèm số lần xuất hiện (từ dùng nhiều được gợi ý trước, tránh gợi ý từ gõ sai trong tag).
let vocabCache: { icons: IconMeta[]; words: Map<string, number> } | null = null;
const vocabulary = (icons: IconMeta[]) => {
  if (vocabCache?.icons === icons) return vocabCache.words;
  const words = new Map<string, number>();
  const add = (w: string, n: number) => words.set(w, (words.get(w) ?? 0) + n);
  for (const i of icons) {
    for (const p of i.n.split("-")) if (p.length > 2) add(p, 3);
    for (const t of i.t) if (t.length > 2 && !t.includes(" ")) add(t.toLowerCase(), 1);
  }
  vocabCache = { icons, words };
  return words;
};

/** Gợi ý từ khoá thay thế khi tìm không ra: từ đồng nghĩa, rồi từ gần đúng chính tả. Chỉ trả từ có kết quả. */
export function suggestQueries(icons: IconMeta[], query: string, labelOf: (slug: string) => string, limit = 4): string[] {
  const words = norm(query).replace(/[-_]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out: string[] = [];
  const push = (q: string) => {
    if (!out.includes(q) && q !== norm(query) && searchIcons(icons, q, labelOf).length) out.push(q);
  };
  const last = words[words.length - 1];
  const head = words.slice(0, -1).join(" ");
  const withHead = (w: string) => (head ? `${head} ${w}` : w);
  for (const s of SYNONYMS[last] ?? SYNONYMS[singular(last)] ?? []) push(withHead(s));
  const max = last.length <= 4 ? 1 : 2;
  const near = [...vocabulary(icons)]
    .map(([w, freq]) => ({ w, freq, d: editDistance(last, w, max) }))
    .filter((x) => x.d <= max)
    .sort((a, b) => a.d - b.d || b.freq - a.freq);
  for (const { w } of near) {
    if (out.length >= limit) break;
    push(withHead(w));
  }
  // Nhiều từ mà không khớp: thử từng từ riêng.
  if (!out.length && words.length > 1) for (const w of words) push(w);
  return out.slice(0, limit);
}

/** Sửa chính tả từng từ theo từ vựng của bộ icon ("arow up rigth" thành "arrow up right"). Từ đã có trong từ vựng giữ nguyên. */
export function correctQuery(icons: IconMeta[], query: string): string {
  const vocab = vocabulary(icons);
  return norm(query)
    .replace(/[-_]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (vocab.has(w) || w.length < 3) return w;
      const max = w.length <= 4 ? 1 : 2;
      // Bằng khoảng cách thì ưu tiên từ cùng chữ cái đầu (hart thành heart, không thành chart), rồi từ dùng nhiều.
      let best: { w: string; d: number; s: number; f: number } | null = null;
      for (const [v, f] of vocab) {
        const d = editDistance(w, v, max);
        const same = v[0] === w[0] ? 1 : 0;
        if (d <= max && (!best || d < best.d || (d === best.d && (same > best.s || (same === best.s && f > best.f))))) best = { w: v, d, s: same, f };
      }
      return best?.w ?? w;
    })
    .join(" ");
}
