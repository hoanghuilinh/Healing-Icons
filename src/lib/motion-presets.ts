// Gán preset chuyển động dùng chung cho icon chưa có animation riêng (Đợt 2, bản đầu).
// Thứ tự ưu tiên: motion/<tên>.json (làm riêng) > luật theo tên icon > preset của danh mục.
// CSS của các preset: motion/presets.css.

import type { IconStyle, MotionPreset } from "./motion-types";

export type SharedPreset = Exclude<MotionPreset, "custom">;

/** Preset mặc định của từng danh mục (key trong data/categories.json). */
export const CATEGORY_PRESETS: Record<string, SharedPreset> = {
  accessibility: "pulse",
  "animals-nature": "bounce",
  "ar-vr": "pulse",
  arrows: "slide",
  "bookmarks-favorites": "bounce",
  "business-finance": "pulse",
  charts: "draw",
  communication: "wiggle",
  "design-development": "draw",
  editing: "draw",
  emoji: "wiggle",
  "fashion-beauty": "bounce",
  files: "draw",
  "filtering-sorting": "slide",
  food: "bounce",
  gaming: "wiggle",
  hands: "wiggle",
  "healthcare-medical": "pulse",
  holidays: "bounce",
  "home-buildings": "bounce",
  loaders: "rotate",
  "love-romance": "pulse",
  "maps-location": "bounce",
  "no-category": "pulse",
  "photography-video": "pulse",
  "school-education": "bounce",
  security: "pulse",
  shopping: "bounce",
  "signs-symbols": "pulse",
  "sound-music": "wiggle",
  sport: "bounce",
  "technology-devices": "pulse",
  time: "wiggle",
  transportation: "slide",
  "ui-layout": "draw",
  users: "bounce",
  weather: "pulse",
};

/** Luật theo tên icon, thắng preset danh mục. */
const NAME_RULES: [RegExp, SharedPreset][] = [
  [/(^|-)(refresh|reload|sync|rotate|loader|spinner|gear|gears|settings|fan|recycle|repeat)(-|$)/, "rotate"],
  [/(^|-)(bell|alarm|phone|vibrate)(-|$)/, "wiggle"],
  [/(^|-)(heart|star|like|thumbs)(-|$)/, "bounce"],
];

/** Hướng trượt (đơn vị viewBox) theo từ chỉ hướng trong tên, cho preset slide. */
const DIRECTIONS: [RegExp, [number, number]][] = [
  [/(^|-)(up|top|upload|north)(-|$)/, [0, -2.5]],
  [/(^|-)(down|bottom|download|south)(-|$)/, [0, 2.5]],
  [/(^|-)(left|back|previous|prev|west|undo)(-|$)/, [-2.5, 0]],
];

export type PresetChoice = { preset: SharedPreset; dx?: number; dy?: number };

export function presetFor(name: string, category: string, style: IconStyle): PresetChoice {
  let preset = NAME_RULES.find(([re]) => re.test(name))?.[1] ?? CATEGORY_PRESETS[category] ?? "pulse";
  // draw cần nét: Fill / Fill Duo không có stroke nên dùng pulse.
  if (preset === "draw" && (style === "fill" || style === "fill-duo")) preset = "pulse";
  if (preset !== "slide") return { preset };
  const dir = DIRECTIONS.find(([re]) => re.test(name))?.[1] ?? [2.5, 0];
  return { preset, dx: dir[0], dy: dir[1] };
}
