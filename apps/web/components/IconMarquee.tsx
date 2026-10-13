"use client";

import { useMemo } from "react";
import { useIconData } from "@/lib/useIconData";

const COUNT = 36;

/** A slow, endless strip of sample icons for the hero (pauses on hover, static with reduced motion). */
export function IconMarquee() {
  const rows = useIconData("outline");
  const sample = useMemo(() => {
    if (!rows?.length) return [];
    const step = Math.max(1, Math.floor(rows.length / COUNT));
    return Array.from({ length: COUNT }, (_, i) => rows[(i * step + 7) % rows.length]);
  }, [rows]);

  return (
    <div className="marquee relative mt-10 h-16 overflow-hidden" aria-hidden>
      {sample.length > 0 && (
        <div className="marquee-track anim-fade-in flex w-max gap-3">
          {[...sample, ...sample].map(([name, , svg], i) => (
            <span
              key={`${name}-${i}`}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-muted transition-colors duration-300 hover:text-accent"
              dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg width="24" height="24" ') }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
