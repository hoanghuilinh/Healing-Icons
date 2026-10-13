import Link from "next/link";
import Image from "next/image";
import pkg from "healing-icons/package.json";
import { IconBrowser } from "@/components/IconBrowser";
import { IconMarquee } from "@/components/IconMarquee";
import { InstallCommand } from "@/components/InstallCommand";
import { Toaster } from "@/components/ui";
import { categories, icons, styles } from "@/lib/icons";

const REACT_EXAMPLE = `import { HeartIcon } from "@healing-icons/react";        // outline
import { HeartIcon as HeartFill } from "@healing-icons/react/fill";

export function Like({ liked }) {
  return liked ? <HeartFill color="tomato" /> : <HeartIcon size={20} />;
}`;

const VUE_EXAMPLE = `<script setup>
import { HeartIcon } from "@healing-icons/vue";
import { HeartIcon as HeartFill } from "@healing-icons/vue/fill";
defineProps(["liked"]);
</script>

<template>
  <HeartFill v-if="liked" color="tomato" />
  <HeartIcon v-else :size="20" />
</template>`;

const SVG_EXAMPLE =`// any framework / bundler
import heartUrl from "healing-icons/svg/outline/heart.svg";

<img src={heartUrl} alt="" />`;

const NAV_LINK =
  "relative py-1 transition-colors hover:text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100";

const EXAMPLES = [
  { title: "React", code: REACT_EXAMPLE },
  { title: "Vue 3", code: VUE_EXAMPLE },
  { title: "Plain SVG", code: SVG_EXAMPLE },
];

export default function Home() {
  return (
    <div className="relative isolate w-full">
      {/* Full-bleed brand glow (outside the max-width container so it spans wide screens). */}
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px]" />
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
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
          <nav className="flex gap-5 text-sm text-muted">
            <a href="#usage" className={NAV_LINK}>
              Usage
            </a>
            <a href="https://www.npmjs.com/package/healing-icons" className={NAV_LINK}>
              npm
            </a>
          </nav>
        </header>

        <section className="pt-10 pb-6 sm:pt-14">
          <a
            href="#usage"
            className="anim-rise-in inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted shadow-sm transition-colors hover:border-accent hover:text-accent"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-60" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            v{pkg.version} · React, Vue & SVG packages
          </a>
          <h1
            className="anim-rise-in mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
            style={{ animationDelay: "60ms" }}
          >
            <span className="text-brand-gradient">{icons.length.toLocaleString("en")}</span> icons in {styles.length} styles.
          </h1>
          <p className="anim-rise-in mt-4 max-w-xl text-lg text-muted" style={{ animationDelay: "120ms" }}>
            Search, copy SVG, or install them as React or Vue components. Free and MIT licensed.
          </p>
          <div className="anim-rise-in mt-7" style={{ animationDelay: "180ms" }}>
            <InstallCommand />
          </div>
          <IconMarquee />
        </section>

        <IconBrowser total={icons.length} styles={styles} categories={categories} />

        <section id="usage" className="mt-8 scroll-mt-6 border-t border-line py-14">
          <h2 className="text-2xl font-semibold tracking-tight">Usage</h2>
          <p className="mt-2 text-muted">
            Styles:{" "}
            {styles.map((s) => (
              <code key={s} className="mr-1.5 inline-block rounded-md bg-surface px-1.5 py-0.5 font-mono text-sm">
                {s}
              </code>
            ))}
            . Import from <code className="font-mono text-sm">@healing-icons/react/&lt;style&gt;</code> or{" "}
            <code className="font-mono text-sm">@healing-icons/vue/&lt;style&gt;</code>; plain files are in{" "}
            <code className="font-mono text-sm">healing-icons/svg/&lt;style&gt;</code>.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {EXAMPLES.map((ex) => (
              <div
                key={ex.title}
                className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface transition-shadow duration-300 hover:shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-line" />
                  <span className="h-2.5 w-2.5 rounded-full bg-line" />
                  <h3 className="ml-2 text-sm font-medium">{ex.title}</h3>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">{ex.code}</pre>
              </div>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-8 text-sm text-muted">
          <span>Healing Icons · MIT License</span>
          <span className="flex gap-5">
            <a href="https://www.npmjs.com/package/healing-icons" className={NAV_LINK}>
              npm
            </a>
          </span>
        </footer>
      </div>
      <Toaster />
    </div>
  );
}
