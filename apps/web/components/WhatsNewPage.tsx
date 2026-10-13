import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageShell } from "@/components/SiteChrome";
import { getIcon } from "@/lib/icon-data";
import { getT, type Lang } from "@/lib/i18n";

type Release = { version: string; date: string; notes: string[] };
type HistoryEntry = { version: string; date: string; total: number; added: string[]; removed: string[]; initial?: boolean };

// Read at build time (the page is static) from the package sources. Exact file paths keep
// the build's file tracing from pulling in the whole package folder.
const CHANGELOG = path.join(process.cwd(), "../../packages/healing-icons/CHANGELOG.md");
const HISTORY = path.join(process.cwd(), "../../packages/healing-icons/history.json");

function releases(): Release[] {
  const text = readFileSync(CHANGELOG, "utf8");
  return text
    .split(/\n(?=## )/)
    .filter((s) => /^## \d/.test(s))
    .map((section) => {
      const [head, ...body] = section.split("\n");
      const [, version, date] = head.match(/^## (\S+) - (\S+)/) ?? [];
      // Bullets, with continuation lines joined.
      const notes = body.join("\n").split(/\n(?=- )/).map((b) => b.replace(/^- /, "").replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
      return { version, date, notes };
    });
}

const history = (): HistoryEntry[] => JSON.parse(readFileSync(HISTORY, "utf8"));

/** Minimal inline markdown: **bold** and `code`. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith("**") ? (
      <strong key={i} className="font-semibold text-foreground">
        {inline(part.slice(2, -2))}
      </strong>
    ) : part.startsWith("`") ? (
      <code key={i} className="rounded bg-background px-1 py-0.5 font-mono text-[0.85em]">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

export function WhatsNewPage({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const byVersion = new Map(history().map((h) => [h.version, h]));
  const dateFmt = new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en", { dateStyle: "long", timeZone: "UTC" });

  return (
    <PageShell lang={lang}>
      <section className="anim-rise-in max-w-3xl py-10">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("whatsNew")}</h1>
        <p className="mt-3 text-lg text-muted">{t("whatsNewSub")}</p>

        <ol className="mt-10 space-y-6">
          {releases().map((r, i) => {
            const h = byVersion.get(r.version);
            return (
              <li
                key={r.version}
                className="anim-rise-in rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]"
                style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-xl font-semibold">v{r.version}</h2>
                  <time dateTime={r.date} className="text-sm text-muted">
                    {dateFmt.format(new Date(`${r.date}T00:00:00Z`))}
                  </time>
                </div>
                <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[15px] text-muted marker:text-accent">
                  {r.notes.map((n, j) => (
                    <li key={j}>{inline(n)}</li>
                  ))}
                </ul>
                {h && (h.added.length > 0 || h.removed.length > 0 || h.initial) && (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-sm font-medium">
                      {h.initial ? t("initialRelease", { n: h.total }) : t("newIcons", { n: h.added.length })}
                      {h.removed.length > 0 && <span className="text-muted"> · {t("removedIcons", { n: h.removed.length })}</span>}
                    </p>
                    {h.added.length > 0 && (
                      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
                        {h.added.slice(0, 48).map((name) => {
                          const icon = getIcon(name);
                          const svg = icon && (icon.svgs.outline ?? Object.values(icon.svgs)[0]);
                          return (
                            <li key={name}>
                              <Link
                                href={`/icons/${name}`}
                                title={name}
                                className="icon-card group flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-line bg-background p-1"
                              >
                                {svg && <span className="icon-glyph" dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg width="22" height="22" ') }} />}
                                <span className="w-full truncate text-center text-[10px] text-muted">{name}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </PageShell>
  );
}
