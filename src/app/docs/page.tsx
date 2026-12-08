import type { Metadata } from "next";
import { DocsArticle } from "@/components/DocsArticle";

export const metadata: Metadata = {
  title: "Docs",
  description: "How to use Healing Icons: copy SVG or React code, size and recolor icons, and license.",
  alternates: { canonical: "/docs/", languages: { en: "/docs/", vi: "/docs/vi/" } },
};

export default function DocsPage() {
  return <DocsArticle lang="en" />;
}
