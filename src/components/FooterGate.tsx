"use client";

import { usePathname } from "next/navigation";

/** Ẩn footer ở trang duyệt icon (/icons/ và /icons/category/*): lưới dài, cuộn tới cuối không nên gặp footer. */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const browsing = path === "/icons" || path === "/icons/" || path.startsWith("/icons/category/");
  return browsing ? null : children;
}
