import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { IconPageDetails } from "@/components/IconPageDetails";
import { PageShell } from "@/components/SiteChrome";
import { addedIn, getIcon, relatedIcons, renamedTo } from "@/lib/icon-data";
import { icons, styles } from "@/lib/icons";
import { componentName } from "@/lib/packages";
import { categoryLabel, titleCase } from "@/lib/labels";

// Prerender one icon per category at build time; every other icon page is rendered on its
// first request and then cached (prerendering all 3,500 would make the build huge).
export async function generateStaticParams() {
  const seen = new Set<string>();
  return icons.filter((i) => !seen.has(i.category) && seen.add(i.category)).map((i) => ({ name: i.name }));
}

export async function generateMetadata({ params }: PageProps<"/icons/[name]">): Promise<Metadata> {
  const { name } = await params;
  const icon = getIcon(name);
  if (!icon) return {};
  const available = styles.filter((s) => icon.svgs[s]).map(titleCase);
  const description = `Free ${name} icon in ${available.join(", ")}. Copy SVG, download PNG, or use it in React, Vue, Svelte, Angular or React Native (${componentName(name)}).${
    icon.tags.length ? ` Tags: ${icon.tags.slice(0, 8).join(", ")}.` : ""
  }`;
  return {
    title: `${name} icon`,
    description,
    alternates: { canonical: `/icons/${name}` },
    openGraph: { title: `${name} icon · Healing Icons`, description, url: `/icons/${name}` },
  };
}

// The shell (header, footer, skeleton) renders instantly on navigation; the icon streams in.
export default function IconPage({ params }: PageProps<"/icons/[name]">) {
  return (
    <PageShell>
      <Suspense fallback={<IconPageSkeleton />}>
        <IconPageContent params={params} />
      </Suspense>
    </PageShell>
  );
}

function IconPageSkeleton() {
  // Mirrors the loaded layout so the content doesn't shift when it streams in.
  return (
    <div aria-busy="true" role="status" aria-label="Loading icon">
      <div className="pt-6">
        <div className="skeleton h-5 w-56 rounded" />
      </div>
      <div className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0">
          <div className="skeleton h-10 w-44 rounded-lg" />
          <div className="skeleton mt-2 h-6 w-72 rounded" />
          <div className="skeleton mt-6 h-[660px] max-w-2xl rounded-2xl" />
        </section>
        <aside className="hidden min-w-0 lg:block">
          <div className="skeleton h-5 w-32 rounded" />
          <div className="skeleton mt-3 h-72 rounded-xl" />
        </aside>
      </div>
    </div>
  );
}

async function IconPageContent({ params }: { params: PageProps<"/icons/[name]">["params"] }) {
  const { name } = await params;
  const icon = getIcon(name);
  if (!icon) {
    // Old names of renamed icons keep their links working.
    const current = renamedTo(name);
    if (current) permanentRedirect(`/icons/${current}`);
    notFound();
  }
  const version = addedIn(name);
  const related = relatedIcons(name, 12);
  const firstStyle = styles.find((s) => icon.svgs[s])!;

  return (
    <>
      <nav aria-label="Breadcrumb" className="pt-6 text-sm text-muted">
        <Link href="/" className="hover:text-foreground">
          All icons
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/?category=${icon.category}`} className="hover:text-foreground">
          {categoryLabel(icon.category)}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">{name}</span>
      </nav>

      <div className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* No fade-in on the main content: elements that start at opacity 0 are not LCP candidates. */}
        <section className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{name}</h1>
          <p className="mt-2 text-muted">
            {categoryLabel(icon.category)} · <span className="font-mono">{componentName(name)}</span> ·{" "}
            {styles.filter((s) => icon.svgs[s]).length} styles
            {version ? (
              <>
                {" · "}
                <Link href="/whats-new" className="hover:text-foreground hover:underline">
                  Added in v{version}
                </Link>
              </>
            ) : (
              " · New, not released yet"
            )}
          </p>
          {icon.aliases.length > 0 && (
            <p className="mt-1 text-sm text-muted">
              Formerly <span className="font-mono">{icon.aliases.join(", ")}</span> (old names still work, but are deprecated)
            </p>
          )}
          <div className="mt-6 max-w-2xl rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
            <IconPageDetails name={name} category={icon.category} tags={icon.tags} styles={styles} svgs={icon.svgs} />
          </div>
        </section>

        <aside className="anim-rise-in min-w-0" style={{ animationDelay: "80ms" }}>
          {related.length > 0 && (
            <>
              <h2 className="text-sm font-semibold">Related icons</h2>
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {related.map((r) => (
                  <li key={r.name}>
                    <Link
                      href={`/icons/${r.name}`}
                      className="icon-card group flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-transparent bg-surface p-1.5 hover:border-line"
                      title={r.name}
                    >
                      <span
                        className="icon-glyph"
                        dangerouslySetInnerHTML={{
                          __html: (r.svgs[firstStyle] ?? Object.values(r.svgs)[0]).replace("<svg ", '<svg width="22" height="22" '),
                        }}
                      />
                      <span className="w-full truncate text-center text-[10px] text-muted group-hover:text-foreground">{r.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <Link
            href={`/?category=${icon.category}`}
            className="press mt-6 inline-flex items-center gap-1 text-sm font-medium text-accent underline-offset-2 hover:underline"
          >
            More in {categoryLabel(icon.category)} →
          </Link>
        </aside>
      </div>
    </>
  );
}
