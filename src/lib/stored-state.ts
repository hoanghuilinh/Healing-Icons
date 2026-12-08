"use client";

import { useCallback, useSyncExternalStore } from "react";

// State lưu localStorage, an toàn với trang tĩnh: lúc dựng HTML và lần render đầu dùng giá trị mặc định,
// sau đó đọc giá trị đã lưu (useSyncExternalStore, không setState trong effect).
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

export function useStoredState<T extends string | number | boolean>(key: string, fallback: T, valid: (v: unknown) => v is T) {
  const read = () => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const raw = useSyncExternalStore(subscribe, read, () => null);
  let value = fallback;
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (valid(parsed)) value = parsed;
    } catch {
      // Dữ liệu lưu hỏng: dùng mặc định.
    }
  }
  const set = useCallback(
    (v: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        // Trình duyệt chặn lưu: bỏ qua.
      }
      listeners.forEach((fn) => fn());
    },
    [key],
  );
  return [value, set] as const;
}
