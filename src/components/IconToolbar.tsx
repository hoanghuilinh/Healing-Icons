"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { STYLES, STYLE_LABELS, type StyleId } from "@/lib/icon-types";
import { ICON_COLORS } from "@/lib/svg-tools";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UiIcon } from "@/components/UiIcon";

export type ColorId = (typeof ICON_COLORS)[number]["id"];
export const SIZE_PRESETS = [16, 24, 32, 48];
export const SIZE_MIN = 16;
export const SIZE_MAX = 64;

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
  categoriesButton?: React.ReactNode;
};

/** Thanh công cụ của lưới: tìm kiếm, màu, style, cỡ, chế độ chọn nhiều. */
export const IconToolbar = forwardRef<HTMLInputElement, Props>(function IconToolbar(p, searchRef) {
  return (
    <div className="space-y-4 rounded-3xl border border-border bg-card p-3 sm:p-4">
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
                  aria-label={c.label}
                  onClick={() => p.onColor(c.id)}
                  data-swatch={c.id}
                  className={cn(
                    "swatch size-7 rounded-full ring-offset-2 ring-offset-card transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "aria-checked:ring-2 aria-checked:ring-foreground/70",
                  )}
                />
              </TooltipTrigger>
              <TooltipContent>{c.label}</TooltipContent>
            </Tooltip>
          ))}
        </div>

        <ToggleGroup
          type="single"
          value={p.style}
          onValueChange={(v) => v && p.onStyle(v as StyleId)}
          aria-label="Icon style"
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

        <div className="ml-auto flex items-center gap-2">
          {p.categoriesButton}
          <Button variant={p.selecting ? "default" : "outline"} size="sm" aria-pressed={p.selecting} onClick={() => p.onSelecting(!p.selecting)}>
            {p.selecting ? "Done" : "Select"}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-0.5" role="group" aria-label="Size presets">
          {SIZE_PRESETS.map((n) => (
            <Button
              key={n}
              variant="ghost"
              size="xs"
              aria-pressed={p.size === n}
              onClick={() => p.onSize(n)}
              className="w-9 text-muted-foreground tabular-nums aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {n}
            </Button>
          ))}
        </div>
        <Slider
          min={SIZE_MIN}
          max={SIZE_MAX}
          step={1}
          value={[p.size]}
          onValueChange={([v]) => p.onSize(v)}
          aria-label="Icon size"
          className="flex-1"
        />
        <span className="w-12 rounded-lg border border-border py-1 text-center text-sm tabular-nums">{p.size}</span>
      </div>
    </div>
  );
});
