"use client";

import { cn } from "@/lib/utils";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Item<T extends string> = { value: T; label: React.ReactNode; title?: string };

/** Nhóm nút chọn một (style, cỡ icon): các nút rộng bằng nhau, nút đang chọn nổi trên nền muted. */
export function SegmentedControl<T extends string>({
  value,
  onValue,
  items,
  ariaLabel,
  className,
  itemClassName,
}: {
  value: T;
  onValue: (v: T) => void;
  items: Item<T>[];
  ariaLabel: string;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onValue(v as T)}
      aria-label={ariaLabel}
      spacing={1}
      className={cn("grid auto-cols-fr grid-flow-col rounded-xl bg-muted p-1", className)}
    >
      {items.map((it) => (
        <ToggleGroupItem
          key={it.value}
          value={it.value}
          title={it.title}
          className={cn(
            "h-8 w-full min-w-0 rounded-lg px-3 text-[13px] font-medium text-muted-foreground hover:bg-background/60 hover:text-foreground",
            "data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm",
            itemClassName,
          )}
        >
          {it.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
