import type { Metadata } from "next";
import { WhatsNewPage } from "@/components/WhatsNewPage";

export const metadata: Metadata = {
  title: "Có gì mới",
  description: "Ghi chú phát hành của Healing Icons: icon mới và thay đổi của gói qua từng phiên bản.",
  alternates: { canonical: "/vi/whats-new", languages: { en: "/whats-new", vi: "/vi/whats-new" } },
};

export default function Page() {
  return <WhatsNewPage lang="vi" />;
}
