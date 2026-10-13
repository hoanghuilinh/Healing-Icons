import type { Metadata } from "next";
import { ShowcasePage } from "@/components/ShowcasePage";

export const metadata: Metadata = {
  title: "Showcase",
  description: "Interfaces built with Healing Icons: navigation, tab bars, settings, toolbars, feature cards and alerts.",
  alternates: { canonical: "/showcase", languages: { en: "/showcase", vi: "/vi/showcase" } },
};

export default function Page() {
  return <ShowcasePage lang="en" />;
}
