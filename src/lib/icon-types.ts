// Kiểu dữ liệu icon dùng chung cho script build và website.

export const STYLES = ["outline", "outline-duo", "fill", "fill-duo"] as const;
export type StyleId = (typeof STYLES)[number];

export const STYLE_LABELS: Record<StyleId, string> = {
  outline: "Outline",
  "outline-duo": "Outline Duo",
  fill: "Fill",
  "fill-duo": "Fill Duo",
};

/** Một dòng trong meta.json (khoá ngắn để file nhẹ). */
export type IconMeta = {
  /** tên, kebab-case */
  n: string;
  /** slug danh mục */
  c: string;
  /** các style đang có */
  s: StyleId[];
  /** tag tìm kiếm */
  t: string[];
};

export type Category = { slug: string; label: string; count: number };
