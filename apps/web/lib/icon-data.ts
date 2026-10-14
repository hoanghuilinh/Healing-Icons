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
  /** Old names of a renamed icon. */
  aliases: string[];
};

let cache: Map<string, IconEntry> | null = null;

function load() {
  if (cache) return cache;
  const map = new Map<string, IconEntry>();
  for (const style of styles) {
    const url = (manifest as Record<string, string>)[style];
    const rows: IconRow[] = JSON.parse(readFileSync(path.join(process.cwd(), "public", url), "utf8"));
    for (const [name, category, svg, tags, aliases = []] of rows) {
      const entry = map.get(name) ?? { name, category, tags, svgs: {}, aliases };
      entry.svgs[style] = svg;
      map.set(name, entry);
    }
  }
  cache = map;
  return map;
}

export const allIconNames = () => icons.map((i) => i.name);

export const getIcon = (name: string) => load().get(name);

/** The current name for an old (renamed) icon name, if there is one. */
export const renamedTo = (oldName: string) => icons.find((i) => i.aliases?.includes(oldName))?.name;

type HistoryEntry = { version: string; added: string[]; initial?: boolean };
let releases: { history: HistoryEntry[]; released: Set<string> } | null = null;

/**
 * Version that first shipped the icon, from the release history the Release workflow keeps
 * (packages/healing-icons/history.json + released-icons.txt). Undefined for icons not released yet.
 */
export function addedIn(name: string) {
  // Whole file paths (not the folder), so file tracing ships just these two files with the function.
  releases ??= {
    history: JSON.parse(readFileSync(path.join(process.cwd(), "../../packages/healing-icons/history.json"), "utf8")),
    released: new Set(readFileSync(path.join(process.cwd(), "../../packages/healing-icons/released-icons.txt"), "utf8").split(/\r?\n/)),
  };
  if (!releases.released.has(name)) return undefined;
  return (releases.history.find((h) => h.added.includes(name)) ?? releases.history.find((h) => h.initial))?.version;
}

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
