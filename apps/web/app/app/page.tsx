import type { Metadata } from "next";
import { I18nProvider } from "@/components/I18nProvider";
import { WebApp } from "@/components/WebApp";
import { categories, icons, styles } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Web app",
  description: "A focused workspace for Healing Icons: browse, resize, rotate, recolor and export icons as SVG, JSX, PNG or data URI.",
  alternates: { canonical: "/app", languages: { en: "/app", vi: "/vi/app" } },
};

export default function Page() {
  return (
    <I18nProvider lang="en">
      <WebApp lang="en" total={icons.length} styles={styles} categories={categories} />
    </I18nProvider>
  );
}
