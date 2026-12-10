// Đọc dữ liệu icon đầy đủ lúc build (chỉ dùng trong Server Component).
import { readFileSync } from "node:fs";
import path from "node:path";
import type { IconMeta, StyleId } from "@/lib/icon-types";

export type IconFull = IconMeta & { b: Partial<Record<StyleId, string>> };

let cache: IconFull[] | null = null;
export function getAllIcons(): IconFull[] {
  cache ??= JSON.parse(readFileSync(path.join(process.cwd(), "src/generated/icons.json"), "utf8")) as IconFull[];
  return cache;
}

export const getIcon = (name: string) => getAllIcons().find((i) => i.n === name) ?? null;

/** Icon thêm gần đây (ngày ghi ở data/added.json khi chạy icons:import --apply), mới nhất trước. */
export function getRecentlyAdded(limit = 24): { icon: IconFull; date: string }[] {
  let dates: Record<string, string> = {};
  try {
    dates = JSON.parse(readFileSync(path.join(process.cwd(), "data/added.json"), "utf8")) as Record<string, string>;
  } catch {
    return [];
  }
  return Object.entries(dates)
    .sort((a, b) => b[1].localeCompare(a[1]) || a[0].localeCompare(b[0]))
    .map(([n, date]) => ({ icon: getIcon(n), date }))
    .filter((x): x is { icon: IconFull; date: string } => x.icon !== null)
    .slice(0, limit);
}

export type ChangelogEntry = { date: string; title: string; summary: string; added: string[]; redrawn: string[]; removed: string[]; animated?: string[]; install?: string; links?: { label: string; href: string }[] };

/** Nhật ký cập nhật icon (data/changelog.json, mới nhất trước). */
export function getChangelog(): ChangelogEntry[] {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), "data/changelog.json"), "utf8")) as ChangelogEntry[];
  } catch {
    return [];
  }
}
