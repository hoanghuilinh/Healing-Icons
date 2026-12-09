"use client";

import { useEffect, useRef, useState } from "react";
import type { StyleId } from "@/lib/icon-types";
import { STYLES, STYLE_LABELS } from "@/lib/icon-types";
import { loadKeyframes, playKeyframes, type KeyframeSpec } from "@/lib/motion-keyframes";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";

// Trang /motion/: tối đa 12 icon có animation riêng (giới hạn hiệu năng, docs/motion-rules.md).
// Mở trang thì chạy lần lượt một lượt; rê chuột / chạm vào ô thì chạy lại ô đó.
export function MotionShowcase({ icons }: { icons: { n: string; b: Partial<Record<StyleId, string>> }[] }) {
  const [style, setStyle] = useState<StyleId>("outline-duo");
  const [specs, setSpecs] = useState<Record<string, KeyframeSpec> | null>(null);
  const grid = useRef<HTMLUListElement>(null);
  useEffect(() => {
    void loadKeyframes().then(setSpecs);
  }, []);
  const play = (svg: SVGSVGElement | null, name: string) => {
    const spec = specs?.[name];
    if (svg && spec) playKeyframes(svg, spec);
  };
  const playAll = () => {
    grid.current?.querySelectorAll<SVGSVGElement>("svg[data-name]").forEach((svg, i) => {
      window.setTimeout(() => play(svg, svg.dataset.name!), i * 120);
    });
  };
  // Chạy một lượt khi dữ liệu sẵn sàng và mỗi lần đổi style.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (specs) playAll(); }, [specs, style]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          value={style}
          onValue={setStyle}
          ariaLabel="Icon style"
          items={STYLES.map((s) => ({ value: s, label: STYLE_LABELS[s] }))}
        />
        <Button variant="outline" onClick={playAll}>
          Play all
        </Button>
      </div>
      <ul ref={grid} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {icons.map((icon) => {
          const body = icon.b[style] ?? icon.b.outline!;
          return (
            <li key={icon.n}>
              <button
                type="button"
                aria-label={`Play ${icon.n}`}
                onPointerEnter={(e) => play(e.currentTarget.querySelector("svg"), icon.n)}
                onClick={(e) => play(e.currentTarget.querySelector("svg"), icon.n)}
                className="flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-3xl bg-muted/60 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <svg
                  key={style}
                  data-name={icon.n}
                  viewBox="0 0 18 18"
                  className="size-16 overflow-visible"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: body }}
                />
                <span className="text-sm text-muted-foreground">{icon.n}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
