"use client";

import { useState } from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UiIcon } from "@/components/UiIcon";

const START = "#5393FF";

/** Nút "+" mở bảng chọn màu tự do. Khi đang dùng màu tự chọn, nút hiện chính màu đó. */
export function CustomColorButton({ value, onChange }: { value: `#${string}` | null; onChange: (hex: `#${string}`) => void }) {
  const [last, setLast] = useState<string>(value ?? START);
  const current = value ?? last;
  const pick = (hex: string) => {
    const h = (hex.startsWith("#") ? hex : `#${hex}`).toUpperCase() as `#${string}`;
    setLast(h);
    onChange(h);
  };

  return (
    <Popover onOpenChange={(open) => open && !value && pick(current)}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="radio"
              aria-checked={!!value}
              aria-label="Custom color"
              data-swatch={value ? "custom" : "add"}
              style={value ? ({ "--icon-custom": value } as React.CSSProperties) : undefined}
              className={cn(
                "swatch flex size-7 items-center justify-center rounded-full text-muted-foreground ring-offset-2 ring-offset-card transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "aria-checked:ring-2 aria-checked:ring-foreground/70",
              )}
            >
              {!value && <UiIcon name="plus" className="size-3.5" />}
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Custom color</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" sideOffset={8} className="custom-color-picker w-56 gap-3 p-3">
        <HexColorPicker color={current} onChange={pick} />
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="swatch size-9 shrink-0 rounded-xl" data-swatch="custom" style={{ "--icon-custom": current } as React.CSSProperties} />
          <HexColorInput
            color={current}
            onChange={pick}
            prefixed
            aria-label="Hex color"
            className="h-9 w-full min-w-0 rounded-xl border border-border bg-background px-3 font-mono text-sm uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
