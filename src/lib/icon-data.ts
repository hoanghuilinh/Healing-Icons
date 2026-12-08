"use client";

// Tải dữ liệu icon phía client: meta (một lần) và phần thân SVG theo style + danh mục (khi cần).
// Mọi file có hash trong tên nên cache vĩnh viễn được.

import { useEffect, useState, useSyncExternalStore } from "react";
import dataFiles from "@/generated/data-files.json";
import type { Category, IconMeta, StyleId } from "@/lib/icon-types";

type Bodies = Record<string, string>;

export const CATEGORIES: Category[] = dataFiles.categories;
export const TOTAL_ICONS: number = dataFiles.total;
const STYLE_FILES = dataFiles.styles as Record<StyleId, Record<string, string>>;

const cache = new Map<string, Bodies>();
const pending = new Map<string, Promise<Bodies>>();
const listeners = new Set<() => void>();
let version = 0;

const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

/** Tải phần thân SVG của một danh mục trong một style. */
export function loadChunk(style: StyleId, category: string): Promise<Bodies> {
  const key = `${style}/${category}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  const url = STYLE_FILES[style]?.[category];
  if (!url) {
    cache.set(key, {});
    return Promise.resolve({});
  }
  let p = pending.get(key);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<Bodies>) : {}))
      .catch(() => ({}))
      .then((data) => {
        cache.set(key, data);
        pending.delete(key);
        emit();
        return data;
      });
    pending.set(key, p);
  }
  return p;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Phần thân SVG của một icon; undefined khi chưa tải xong (tự tải). */
export function useIconBody(style: StyleId, category: string, name: string): string | undefined {
  const key = `${style}/${category}`;
  useSyncExternalStore(subscribe, () => version, () => 0);
  const chunk = cache.get(key);
  useEffect(() => {
    if (!cache.has(key)) void loadChunk(style, category);
  }, [key, style, category]);
  return chunk?.[name];
}

let metaPromise: Promise<IconMeta[]> | null = null;
export function loadMeta(): Promise<IconMeta[]> {
  metaPromise ??= fetch(dataFiles.meta).then((r) => r.json() as Promise<IconMeta[]>);
  return metaPromise;
}

/** Danh sách icon đầy đủ; null khi đang tải. */
export function useIconMeta(): IconMeta[] | null {
  const [meta, setMeta] = useState<IconMeta[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadMeta().then((m) => alive && setMeta(m));
    return () => {
      alive = false;
    };
  }, []);
  return meta;
}

export const categoryLabel = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
