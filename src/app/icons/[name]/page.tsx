import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { CONTAINER } from "@/lib/site";
import { getAllIcons, getIcon } from "@/lib/icons.server";
import { STYLE_LABELS } from "@/lib/icon-types";
import { IconPageClient } from "@/components/IconPageClient";
import { UiIcon } from "@/components/UiIcon";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllIcons().map((i) => ({ name: i.n }));
}

export async function generateMetadata({ params }: PageProps<"/icons/[name]">): Promise<Metadata> {
  const icon = getIcon((await params).name);
  if (!icon) return {};
  return {
    title: `${icon.n} icon`,
    openGraph: { siteName: "Healing Icons", title: `${icon.n} icon`, images: [{ url: `/og/${icon.n}.png`, width: 1200, height: 630, alt: `${icon.n} icon` }] },
    twitter: { card: "summary_large_image", images: [`/og/${icon.n}.png`] },
    description: `${icon.n} icon in ${icon.s.map((s) => STYLE_LABELS[s]).join(", ")}. Free SVG, PNG and React code.${icon.t.length ? ` Keywords: ${icon.t.slice(0, 8).join(", ")}.` : ""}`,
  };
}

export default async function IconPage({ params }: PageProps<"/icons/[name]">) {
  const { name } = await params;
  const full = getIcon(name);
  if (!full) notFound();
  const { b: _bodies, ...icon } = full;
  void _bodies;
  return (
    <main className={cn(CONTAINER, "space-y-6 py-6")}>
      <Link href="/icons/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <UiIcon name="chevron-left" className="size-3.5" />
        All icons
      </Link>
      <div className="overflow-hidden rounded-3xl border border-border">
        <IconPageClient icon={icon} />
      </div>
    </main>
  );
}
