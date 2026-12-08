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
