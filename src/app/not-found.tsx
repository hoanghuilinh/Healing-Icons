import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import { CONTAINER } from "@/lib/site";
import { NotFoundClient } from "@/components/NotFoundClient";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className={cn(CONTAINER, "py-16 sm:py-24")}>
      <NotFoundClient />
    </main>
  );
}
