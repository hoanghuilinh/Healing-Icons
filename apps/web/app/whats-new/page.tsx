import type { Metadata } from "next";
import { WhatsNewPage } from "@/components/WhatsNewPage";

export const metadata: Metadata = {
  title: "What's new",
  description: "Release notes for Healing Icons: new icons and package changes in every version.",
  alternates: { canonical: "/whats-new", languages: { en: "/whats-new", vi: "/vi/whats-new" } },
};

export default function Page() {
  return <WhatsNewPage lang="en" />;
}
