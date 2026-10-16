"use client";
// Favorites, recently viewed icons and the web app collection, kept in this browser (localStorage). Storage can be
// unavailable (private mode, blocked site data): everything degrades to in-memory lists.

import { useSyncExternalStore } from "react";

const KEYS = { favorites: "hi:favorites", recent: "hi:recent", collection: "hi:collection" } as const;
type List = keyof typeof KEYS;
const MAX_RECENT = 48;

const memory: Record<List, string[]> = { favorites: [], recent: [], collection: [] };
const loaded: Record<List, boolean> = { favorites: false, recent: false, collection: false };
const listeners = new Set<() => void>();

function read(list: List) {
  if (!loaded[list]) {
    loaded[list] = true;
    try {
      const raw = localStorage.getItem(KEYS[list]);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) memory[list] = parsed.filter((x): x is string => typeof x === "string");
    } catch {
      /* storage unavailable */
    }
  }
  return memory[list];
}

function write(list: List, names: string[]) {
  memory[list] = names;
  try {
    localStorage.setItem(KEYS[list], JSON.stringify(names));
  } catch {
    /* storage unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key && (Object.values(KEYS) as string[]).includes(e.key)) {
      loaded.favorites = loaded.recent = loaded.collection = false;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

const EMPTY: string[] = [];

/** Names in the list (most recent first). Empty during SSR. */
export function useSavedIcons(list: List) {
  return useSyncExternalStore(subscribe, () => read(list), () => EMPTY);
}

export function toggleFavorite(name: string) {
  const current = read("favorites");
  const has = current.includes(name);
  write("favorites", has ? current.filter((n) => n !== name) : [name, ...current]);
  return !has;
}

export function addFavorites(names: string[]) {
  const current = read("favorites");
  write("favorites", [...names.filter((n) => !current.includes(n)), ...current]);
}

export function addRecent(name: string) {
  const current = read("recent");
  if (current[0] === name) return;
  write("recent", [name, ...current.filter((n) => n !== name)].slice(0, MAX_RECENT));
}

export function clearRecent() {
  write("recent", []);
}

/** Web app collection: icons gathered to download together. Returns whether it is now in it. */
export function toggleCollected(name: string) {
  const current = read("collection");
  const has = current.includes(name);
  write("collection", has ? current.filter((n) => n !== name) : [...current, name]);
  return !has;
}

export function clearCollection() {
  write("collection", []);
}
