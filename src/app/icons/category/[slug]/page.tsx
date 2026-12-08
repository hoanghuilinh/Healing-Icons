import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import dataFiles from "@/generated/data-files.json";
import { cn } from "@/lib/utils";
import { CONTAINER } from "@/lib/site";
import { IconBrowser } from "@/components/IconBrowser";

export const dynamicParams = false;

export function generateStaticParams() {
  return dataFiles.categories.map((c) => ({ slug: c.slug }));
}

const find = (slug: string) => dataFiles.categories.find((c) => c.slug === slug);

export async function generateMetadata({ params }: PageProps<"/icons/category/[slug]">): Promise<Metadata> {
  const c = find((await params).slug);
  if (!c) return {};
  const image = `/og/site/${c.slug}.png`;
  return {
    title: `${c.label} icons`,
    description: `${c.count} ${c.label} icons in 4 styles, free and open source.`,
    openGraph: { siteName: "Healing Icons", title: `${c.label} icons`, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function CategoryPage({ params }: PageProps<"/icons/category/[slug]">) {
  const { slug } = await params;
  const c = find(slug);
  if (!c) notFound();
  return (
    <main className={cn(CONTAINER, "py-6")}>
      <h1 className="sr-only">{c.label} icons</h1>
      <Suspense>
        <IconBrowser category={slug} />
      </Suspense>
    </main>
  );
}
