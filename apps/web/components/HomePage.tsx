import pkg from "healing-icons/package.json";
import { IconBrowser } from "@/components/IconBrowser";
import { IconMarquee } from "@/components/IconMarquee";
import { InstallCommand } from "@/components/InstallCommand";
import { PageShell } from "@/components/SiteChrome";
import { ToolCards } from "@/components/ToolCards";
import Link from "next/link";
import { docsPath, getT, type Lang } from "@/lib/i18n";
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

const SVG_EXAMPLE = `// any framework / bundler
import heartUrl from "healing-icons/svg/outline/heart.svg";

<img src={heartUrl} alt="" />`;

/** The library page, in English ("/") or Vietnamese ("/vi"). */
export function HomePage({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const nf = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en");
  const examples = [
    { title: "React", code: REACT_EXAMPLE },
    { title: "Vue 3", code: VUE_EXAMPLE },
    { title: t("plainSvg"), code: SVG_EXAMPLE },
  ];

  return (
    <PageShell lang={lang}>
      <section className="pt-10 pb-6 sm:pt-14">
        <a
          href="#usage"
          className="anim-rise-in inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted shadow-sm transition-colors hover:border-accent hover:text-accent"
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-60" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          v{pkg.version} · {t("heroBadge")}
        </a>
        <h1
          className="anim-rise-in mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
          style={{ animationDelay: "60ms" }}
        >
          <span className="text-brand-gradient">{nf.format(icons.length)}</span> {t("heroTitle", { styles: styles.length })}
        </h1>
        <p className="anim-rise-in mt-4 max-w-xl text-lg text-muted" style={{ animationDelay: "120ms" }}>
          {t("heroSub")}
        </p>
        <div className="anim-rise-in mt-7" style={{ animationDelay: "180ms" }}>
          <InstallCommand />
        </div>
        <IconMarquee />
      </section>

      <IconBrowser total={icons.length} styles={styles} categories={categories} />

      <section id="usage" className="mt-8 scroll-mt-6 border-t border-line py-14">
        <h2 className="text-2xl font-semibold tracking-tight">{t("usageTitle")}</h2>
        <p className="mt-2 text-muted">
          {t("usageStyles")}{" "}
          {styles.map((s) => (
            <code key={s} className="mr-1.5 inline-block rounded-md bg-surface px-1.5 py-0.5 font-mono text-sm">
              {s}
            </code>
          ))}
          . {t("usageImport")} <code className="font-mono text-sm">@healing-icons/react/&lt;style&gt;</code> {t("usageOr")}{" "}
          <code className="font-mono text-sm">@healing-icons/vue/&lt;style&gt;</code>; {t("usageSvgFiles")}{" "}
          <code className="font-mono text-sm">healing-icons/svg/&lt;style&gt;</code>.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {examples.map((ex) => (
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
              {/* Focusable so the horizontally scrollable code can be scrolled with the keyboard. */}
              <pre tabIndex={0} aria-label={ex.title} className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
                {ex.code}
              </pre>
            </div>
          ))}
        </div>
        <p className="mt-6 text-muted">
          {t("usageMore")}{" "}
          <Link href={docsPath(lang)} className="font-medium text-accent underline-offset-2 hover:underline">
            {t("readDocs")} →
          </Link>
        </p>
      </section>

      <section id="tools" aria-labelledby="tools-title" className="scroll-mt-6 border-t border-line py-14">
        <h2 id="tools-title" className="text-2xl font-semibold tracking-tight">
          {t("toolsTitle")}
        </h2>
        <p className="mt-2 mb-6 text-muted">{t("toolsSub")}</p>
        <ToolCards lang={lang} />
      </section>
    </PageShell>
  );
}
