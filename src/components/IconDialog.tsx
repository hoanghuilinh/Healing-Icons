"use client";

import { useEffect } from "react";
import type { IconMeta, StyleId } from "@/lib/icon-types";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { IconDetail } from "@/components/IconDetail";
import type { ColorId } from "@/components/IconToolbar";

/** Hộp thoại chi tiết icon. Phím ← / → chuyển icon trước / sau trong lưới. */
export function IconDialog({
  icon,
  style,
  onStyle,
  color,
  onOpenChange,
  onPrev,
  onNext,
  onPick,
}: {
  icon: IconMeta | null;
  style: StyleId;
  onStyle: (s: StyleId) => void;
  color: ColorId;
  onOpenChange: (open: boolean) => void;
  onPrev?: () => void;
  onNext?: () => void;
  onPick?: (name: string) => void;
}) {
  useEffect(() => {
    if (!icon) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, [role=tablist]")) return;
      if (e.key === "ArrowLeft") onPrev?.();
      if (e.key === "ArrowRight") onNext?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [icon, onPrev, onNext]);

  return (
    <Dialog open={!!icon} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-3xl"
        // Không tự focus nút đầu tiên (sẽ bật tooltip "Copy name"); focus khung hộp thoại.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogTitle className="sr-only">{icon?.n ?? "Icon"}</DialogTitle>
        <DialogDescription className="sr-only">Preview, copy and download this icon.</DialogDescription>
        {icon && <IconDetail icon={icon} style={style} onStyle={onStyle} color={color} onPickRelated={onPick} />}
      </DialogContent>
    </Dialog>
  );
}
