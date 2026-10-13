import type { Metadata } from "next";
import { ShowcasePage } from "@/components/ShowcasePage";

export const metadata: Metadata = {
  title: "Showcase",
  description: "Giao diện làm bằng Healing Icons: menu, thanh tab, cài đặt, thanh công cụ, thẻ tính năng và thông báo.",
  alternates: { canonical: "/vi/showcase", languages: { en: "/showcase", vi: "/vi/showcase" } },
};

export default function Page() {
  return <ShowcasePage lang="vi" />;
}
