"use client";

import { ThemeProvider as NextThemes } from "next-themes";

/** Sáng / tối bằng class `.dark` trên <html>. Chỉ đổi ở ThemeToggle. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}
