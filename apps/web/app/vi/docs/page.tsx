import type { Metadata } from "next";
import { DocsPage } from "@/components/DocsPage";

export const metadata: Metadata = {
  title: "Tài liệu",
  description:
    "Cách dùng Healing Icons với React, Vue, Svelte, Angular, React Native, Web Components và SVG thuần: cài đặt, thuộc tính, CDN, sprite.",
  alternates: { canonical: "/vi/docs", languages: { en: "/docs", vi: "/vi/docs" } },
};

export default function Page() {
  return <DocsPage lang="vi" />;
}
