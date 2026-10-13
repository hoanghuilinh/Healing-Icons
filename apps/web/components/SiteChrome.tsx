import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

export const NAV_LINK =
  "relative py-1 transition-colors hover:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100";

/** Full-bleed brand glow + centered container shared by every public page. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate w-full">
      {/* Outside the max-width container so it spans wide screens. */}
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px]" />
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <SiteHeader />
        {children}
        <SiteFooter />
      </div>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="anim-fade-in flex items-center justify-between py-5">
      <Link href="/" className="group flex items-center gap-2.5 text-lg font-semibold tracking-tight">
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
        Healing Icons
      </Link>
      <nav className="flex items-center gap-5 text-sm text-muted">
        <Link href="/#usage" className={NAV_LINK}>
          Usage
        </Link>
        <a href="https://www.npmjs.com/package/healing-icons" className={NAV_LINK}>
          npm
        </a>
        <ThemeToggle />
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line py-8 text-sm text-muted">
      <span>Healing Icons · MIT License</span>
      <span className="flex gap-5">
        <Link href="/" className={NAV_LINK}>
          All icons
        </Link>
        <a href="https://www.npmjs.com/package/healing-icons" className={NAV_LINK}>
          npm
        </a>
      </span>
    </footer>
  );
}
