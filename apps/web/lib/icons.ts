import meta from "healing-icons/icons.json";

export type IconMeta = { name: string; component: string; category: string; styles: string[]; aliases?: string[] };

const STYLE_ORDER = ["outline", "outline-duo", "fill", "glyph-duo"];

export const icons: IconMeta[] = meta;

export const styles = [...new Set(icons.flatMap((i) => i.styles))].sort(
  (a, b) => (STYLE_ORDER.indexOf(a) + 1 || 99) - (STYLE_ORDER.indexOf(b) + 1 || 99),
);

export const categories = Object.entries(
  icons.reduce<Record<string, number>>((acc, i) => ((acc[i.category] = (acc[i.category] ?? 0) + 1), acc), {}),
)
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => a.name.localeCompare(b.name));
