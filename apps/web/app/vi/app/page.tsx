import type { Metadata } from "next";
import { I18nProvider } from "@/components/I18nProvider";
import { WebApp } from "@/components/WebApp";
import { categories, icons, styles } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Web app",
  description: "Không gian làm việc với Healing Icons: duyệt, đổi cỡ, xoay, đổi màu và xuất icon dạng SVG, JSX, PNG hoặc data URI.",
  alternates: { canonical: "/vi/app", languages: { en: "/app", vi: "/vi/app" } },
};

export default function Page() {
  return (
    <I18nProvider lang="vi">
      <div lang="vi">
        <WebApp lang="vi" total={icons.length} styles={styles} categories={categories} />
      </div>
    </I18nProvider>
  );
}
