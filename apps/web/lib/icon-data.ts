// Server-side icon data for the /icons/[name] pages (read at build time from the same
// content-hashed JSON files the browser loads; see scripts/copy-data.mjs).
import { readFileSync } from "node:fs";
import path from "node:path";
import manifest from "./data-manifest.json";
import { icons, styles } from "./icons";
import type { IconRow } from "./useIconData";

export type IconEntry = {
  name: string;
  category: string;
  tags: string[];
  /** style -> SVG markup, only for styles the icon exists in */
  svgs: Record<string, string>;
};

let cache: Map<string, IconEntry> | null = null;

function load() {
  if (cache) return cache;
  const map = new Map<string, IconEntry>();
  for (const style of styles) {
    const url = (manifest as Record<string, string>)[style];
    const rows: IconRow[] = JSON.parse(readFileSync(path.join(process.cwd(), "public", url), "utf8"));
    for (const [name, category, svg, tags] of rows) {
      const entry = map.get(name) ?? { name, category, tags, svgs: {} };
      entry.svgs[style] = svg;
      map.set(name, entry);
    }
  }
  cache = map;
  return map;
}

export const allIconNames = () => icons.map((i) => i.name);

export const getIcon = (name: string) => load().get(name);

/** Icons that share tags with this one (same category counts a little), best first. */
export function relatedIcons(name: string, limit = 24): IconEntry[] {
  const all = load();
  const self = all.get(name);
  if (!self) return [];
  const tags = new Set(self.tags);
  const scored: [number, IconEntry][] = [];
  for (const other of all.values()) {
    if (other.name === name) continue;
    let score = other.category === self.category ? 1 : 0;
    for (const t of other.tags) if (tags.has(t)) score += 2;
    if (score > 1) scored.push([score, other]);
  }
  return scored
    .sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name))
    .slice(0, limit)
    .map(([, e]) => e);
}
