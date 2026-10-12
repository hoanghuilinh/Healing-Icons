"use client";

import { useEffect, useState } from "react";

/** [name, category, svg] */
export type IconRow = [string, string, string];

const cache = new Map<string, Promise<IconRow[]>>();

export function loadStyle(style: string) {
  if (!cache.has(style)) {
    cache.set(
      style,
      fetch(`/data/${style}.json`).then((r) => {
        if (!r.ok) throw new Error(`Không tải được dữ liệu ${style}`);
        return r.json();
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

/** "Arrow  left." -> ["arrow", "left"]: punctuation and spaces are ignored. */
export const searchTerms = (query: string) => query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
