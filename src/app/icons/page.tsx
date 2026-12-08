import type { Metadata } from "next";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { CONTAINER, TOTAL_ICONS } from "@/lib/site";
import { IconBrowser } from "@/components/IconBrowser";

export const metadata: Metadata = {
  title: "Icons",
  description: `Browse ${TOTAL_ICONS.toLocaleString("en-US")} icons in 4 styles. Copy SVG or React code, or download SVG and PNG.`,
};

export default function IconsPage() {
  return (
    <main className={cn(CONTAINER, "py-6")}>
      <h1 className="sr-only">All icons</h1>
      <Suspense>
        <IconBrowser />
      </Suspense>
    </main>
  );
}
