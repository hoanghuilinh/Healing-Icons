"use client";

import { forwardRef } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { STYLES, STYLE_LABELS, type StyleId } from "@/lib/icon-types";
import { ICON_COLORS, isCustomColor, type IconColor } from "@/lib/svg-tools";
import { CustomColorButton } from "@/components/CustomColorButton";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UiIcon } from "@/components/UiIcon";

export type ColorId = IconColor;
export const SIZE_PRESETS = [16, 24, 32, 48, 56] as const;

type Props = {
  query: string;
  onQuery: (q: string) => void;
  style: StyleId;
  onStyle: (s: StyleId) => void;
  color: ColorId;
  onColor: (c: ColorId) => void;
  size: number;
  onSize: (n: number) => void;
  selecting: boolean;
  onSelecting: (on: boolean) => void;
  motion: boolean;
  onMotion: (on: boolean) => void;
  categoriesButton?: React.ReactNode;
};

/** Thanh công cụ của lưới: hàng 1 tìm kiếm; hàng 2 màu, style, cỡ, Select. */
export const IconToolbar = forwardRef<HTMLInputElement, Props>(function IconToolbar(p, searchRef) {
  // "Black" là currentColor: ở nền tối icon hiện màu sáng nên gọi là White cho đúng.
  const { resolvedTheme } = useTheme();
  const labelOf = (c: (typeof ICON_COLORS)[number]) => (c.id === "default" && resolvedTheme === "dark" ? "White" : c.label);
  return (
    <div className="space-y-4 rounded-3xl border border-border bg-card p-3 transition-shadow group-data-[stuck]/toolbar:shadow-md sm:p-4">
      <div className="relative">
        <UiIcon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchRef}
          type="search"
          value={p.query}
          onChange={(e) => p.onQuery(e.target.value)}
          placeholder="Search by name, tag or category"
          aria-label="Search icons"
          className="h-11 rounded-xl pr-12 pl-10 text-base sm:text-sm"
        />
        <Kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 sm:inline-flex">/</Kbd>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Icon color" className="flex items-center gap-1.5">
          {ICON_COLORS.map((c) => (
            <Tooltip key={c.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  role="radio"
                  aria-checked={p.color === c.id}
                  aria-label={labelOf(c)}
                  onClick={() => p.onColor(c.id)}
                  data-swatch={c.id}
                  className={cn(
                    "swatch size-7 rounded-full ring-offset-2 ring-offset-card transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "aria-checked:ring-2 aria-checked:ring-foreground/70",
                  )}
                />
              </TooltipTrigger>
              <TooltipContent>{labelOf(c)}</TooltipContent>
            </Tooltip>
          ))}
          <CustomColorButton value={isCustomColor(p.color) ? p.color : null} onChange={p.onColor} />
        </div>

        <SegmentedControl
          ariaLabel="Icon style"
          value={p.style}
          onValue={p.onStyle}
          items={STYLES.map((s) => ({ value: s, label: STYLE_LABELS[s], title: `${STYLE_LABELS[s]} (← → to switch)` }))}
        />

        <SegmentedControl
          ariaLabel="Icon size"
          value={String(p.size)}
          onValue={(v) => p.onSize(Number(v))}
          items={SIZE_PRESETS.map((n, i) => ({ value: String(n), label: n, title: `${n}px (press ${i + 1})` }))}
          itemClassName="px-2.5 tabular-nums"
        />

        <div className="ml-auto flex items-center gap-2">
          {p.categoriesButton}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={p.motion ? "default" : "outline"}
                size="icon"
                className="size-10 rounded-xl"
                aria-pressed={p.motion}
                aria-label="Animation on hover"
                onClick={() => p.onMotion(!p.motion)}
              >
                <UiIcon name={p.motion ? "motion-fill" : "motion"} className="size-[18px]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{p.motion ? "Animation on hover: on" : "Animation on hover: off"}</TooltipContent>
          </Tooltip>
          <Button
            variant={p.selecting ? "default" : "outline"}
            className="h-10 rounded-xl px-4"
            aria-pressed={p.selecting}
            onClick={() => p.onSelecting(!p.selecting)}
          >
            {p.selecting ? "Done" : "Select"}
          </Button>
        </div>
      </div>
    </div>
  );
});
