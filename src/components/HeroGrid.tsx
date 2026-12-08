"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { STYLES, STYLE_LABELS, type IconMeta, type StyleId } from "@/lib/icon-types";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { IconGlyph } from "@/components/IconGlyph";

/** Lưới icon mẫu ở trang chủ, đổi style tại chỗ. */
export function HeroGrid({ icons }: { icons: IconMeta[] }) {
  const [style, setStyle] = useState<StyleId>("outline-duo");
  const router = useRouter();
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ToggleGroup
          type="single"
          value={style}
          onValueChange={(v) => v && setStyle(v as StyleId)}
          aria-label="Preview style"
          variant="outline"
          spacing={0}
          className="bg-muted/60 p-0.5"
        >
          {STYLES.map((s) => (
            <ToggleGroupItem key={s} value={s} size="sm" className="border-0 px-3 aria-checked:bg-background aria-checked:shadow-sm data-[state=on]:bg-background data-[state=on]:shadow-sm">
              {STYLE_LABELS[s]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
        {icons.map((icon, i) => (
          <button
            key={icon.n}
            type="button"
            aria-label={`${icon.n} icon`}
            onClick={() => router.push(`/icons/?icon=${icon.n}`)}
            data-icon-color={i % 5 === 0 ? "emerald" : "default"}
            className="icon-tint flex aspect-square items-center justify-center rounded-2xl bg-muted/60 outline-none transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
          >
            <IconGlyph name={icon.n} category={icon.c} style={style} size={32} />
          </button>
        ))}
      </div>
    </div>
  );
}
