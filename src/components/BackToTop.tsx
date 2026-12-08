"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/UiIcon";

/** Nút lên đầu trang, hiện khi đã cuộn xa (trang Icons không có footer nên cần điểm quay lại). */
export function BackToTop({ className }: { className?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 1200);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}
      className={cn(
        "fixed right-4 bottom-4 z-40 size-11 rounded-full bg-background shadow-lg transition-[opacity,translate] sm:right-6 sm:bottom-6",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        className,
      )}
    >
      <UiIcon name="arrow-up" className="size-[18px]" />
    </Button>
  );
}
