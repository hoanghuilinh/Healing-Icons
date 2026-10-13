import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";

const DESCRIPTION = "Hơn 3.500 icon SVG miễn phí, 4 kiểu. Tìm kiếm, copy SVG hoặc dùng với React, Vue, Svelte, Angular, React Native hay web component.";

export const metadata: Metadata = {
  title: { absolute: "Healing Icons: thư viện icon SVG" },
  description: DESCRIPTION,
  alternates: { canonical: "/vi", languages: { en: "/", vi: "/vi" } },
  openGraph: { title: "Healing Icons", description: DESCRIPTION, url: "/vi", locale: "vi_VN" },
};

export default function HomeVi() {
  return <HomePage lang="vi" />;
}
