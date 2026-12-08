import type { Metadata } from "next";
import { DocsArticle } from "@/components/DocsArticle";

export const metadata: Metadata = {
  title: "Hướng dẫn",
  description: "Cách dùng Healing Icons: copy SVG hoặc code React, đổi cỡ, đổi màu icon, và giấy phép MIT.",
  alternates: { canonical: "/docs/vi/", languages: { en: "/docs/", vi: "/docs/vi/" } },
  openGraph: { locale: "vi_VN", siteName: "Healing Icons", images: [{ url: "/og/site/home.png", width: 1200, height: 630 }] },
};

export default function DocsViPage() {
  return <DocsArticle lang="vi" />;
}
