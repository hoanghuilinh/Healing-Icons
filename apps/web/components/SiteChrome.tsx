import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { I18nProvider } from "@/components/I18nProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { docsPath, getT, homePath, type Lang } from "@/lib/i18n";

export const NAV_LINK =
  "relative py-1 transition-colors hover:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100";

/**
 * Full-bleed brand glow + centered container shared by every public page.
 * `alternate`: this page in the other language (default: its home page).
 */
export function PageShell({ children, lang = "en", alternate }: { children: ReactNode; lang?: Lang; alternate?: string }) {
  return (
    <I18nProvider lang={lang}>
      <div lang={lang} className="relative isolate w-full">
        {/* Outside the max-width container so it spans wide screens. */}
        <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px]" />
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <SiteHeader lang={lang} alternate={alternate} />
          {children}
          <SiteFooter lang={lang} />
        </div>
      </div>
    </I18nProvider>
  );
}

export function SiteHeader({ lang = "en", alternate }: { lang?: Lang; alternate?: string }) {
  const t = getT(lang);
  const other: Lang = lang === "vi" ? "en" : "vi";
  return (
    <header className="anim-fade-in flex items-center justify-between gap-4 py-5">
      <Link href={homePath(lang)} className="group flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight">
        {/* Original 512px PNG, unoptimized so it isn't recompressed (the browser downsamples it crisply). */}
        <Image
          src="/logo.png"
          alt=""
          width={36}
          height={36}
          priority
          unoptimized
          className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:rotate-[72deg]"
        />
        <span className="hidden min-[400px]:inline">Healing Icons</span>
      </Link>
      <nav className="flex items-center gap-4 text-sm text-muted sm:gap-5">
        <Link href={lang === "vi" ? "/vi/app" : "/app"} className={NAV_LINK}>
          {t("webApp")}
        </Link>
        <Link href={docsPath(lang)} className={NAV_LINK}>
          {t("docs")}
        </Link>
        <Link href={lang === "vi" ? "/vi/whats-new" : "/whats-new"} className={`${NAV_LINK} hidden sm:inline`}>
          {t("whatsNew")}
        </Link>
        <a href="https://www.npmjs.com/package/healing-icons" className={NAV_LINK}>
          npm
        </a>
        <Link href={alternate ?? homePath(other)} hrefLang={other} lang={other} className={NAV_LINK} title={t("switchLangLabel")}>
          {t("switchLang")}
        </Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}

export function SiteFooter({ lang = "en" }: { lang?: Lang }) {
  const t = getT(lang);
  return (
    <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line py-8 text-sm text-muted">
      <span>{t("footer")}</span>
      <span className="flex gap-5">
        <Link href={homePath(lang)} className={NAV_LINK}>
          {t("allIconsLink")}
        </Link>
        <Link href={docsPath(lang)} className={NAV_LINK}>
          {t("docs")}
        </Link>
        <Link href={lang === "vi" ? "/vi/app" : "/app"} className={NAV_LINK}>
          {t("webApp")}
        </Link>
        <Link href={lang === "vi" ? "/vi/showcase" : "/showcase"} className={NAV_LINK}>
          {t("showcase")}
        </Link>
        <a href="https://www.npmjs.com/package/healing-icons" className={NAV_LINK}>
          npm
        </a>
      </span>
    </footer>
  );
}
