"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { getT, type Lang, type T } from "@/lib/i18n";

const Ctx = createContext<{ lang: Lang; t: T }>({ lang: "en", t: getT("en") });

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: getT(lang) }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Translation function and language for client components (English outside a provider). */
export const useT = () => useContext(Ctx);
