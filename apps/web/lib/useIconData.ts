"use client";

import { useEffect, useState } from "react";

/** [name, category, svg, tags] */
export type IconRow = [string, string, string, string[]];

const cache = new Map<string, Promise<IconRow[]>>();

export function loadStyle(style: string) {
  if (!cache.has(style)) {
    cache.set(
      style,
      fetch(`/data/${style}.json`)
        .then((r) => {
          if (!r.ok) throw new Error(`Không tải được dữ liệu ${style}`);
          return r.json();
        })
        .catch((e) => {
          cache.delete(style); // let the next call retry
          throw e;
        }),
    );
  }
  return cache.get(style)!;
}

/** Loads the built icons of one style; `rows` is null while loading. */
export function useIconData(style: string) {
  const [state, setState] = useState<{ style: string; rows: IconRow[] } | null>(null);
  useEffect(() => {
    let alive = true;
    loadStyle(style)
      .then((rows) => alive && setState({ style, rows }))
      .catch(() => alive && setState({ style, rows: [] }));
    return () => {
      alive = false;
    };
  }, [style]);
  return state?.style === style ? state.rows : null;
}

export const titleCase = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

const ACRONYMS = new Set(["ai", "ar", "vr", "ui", "ux", "3d", "tv"]);

/** "animals-nature" -> "Animals & Nature", "ar-vr" -> "AR & VR" (category folders are word pairs). */
export function categoryLabel(name: string) {
  if (name === "no-category") return "Uncategorized";
  const words = name.split("-").map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)));
  return words.length === 2 ? words.join(" & ") : words.join(" ");
}

