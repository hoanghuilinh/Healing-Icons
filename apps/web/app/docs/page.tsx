import type { Metadata } from "next";
import { DocsPage } from "@/components/DocsPage";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "How to use Healing Icons in React, Vue, Svelte, Angular, React Native, Web Components and plain SVG: install, props, CDN, sprites.",
  alternates: { canonical: "/docs", languages: { en: "/docs", vi: "/vi/docs" } },
};

export default function Page() {
  return <DocsPage lang="en" />;
}
