"use client";

import { useEffect, useRef, useState } from "react";
import type { AnimationItem } from "lottie-web";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UiIcon } from "@/components/UiIcon";

/** Màu chữ hiện tại dưới dạng hex (màu token có thể là oklch: vẽ 1 điểm ảnh để đổi sang sRGB). */
function textHex(el: HTMLElement) {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  c.fillStyle = getComputedStyle(el).color;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

/**
 * Nút Lottie: mở khung phát thử (lottie-web bản light, chỉ tải khi mở) và nút tải JSON.
 * make(color): tạo Lottie JSON; color null là màu đang chọn của người dùng (dùng cho file tải về).
 * trigger: phát thử đúng kiểu đang chọn: loop lặp, once chạy một lượt khi mở, hover chạy khi rê chuột; once / hover có nút Replay.
 */
export function LottiePreview({ disabled, make, trigger, onDownload }: {
  disabled?: boolean;
  trigger: "loop" | "once" | "hover";
  make: (previewColor: string | null) => Promise<object>;
  onDownload: (json: object) => void;
}) {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  // Khung nằm trong Portal nên gắn sau effect của lần mở: dùng callback ref.
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const anim = useRef<AnimationItem | null>(null);
  const replay = () => anim.current?.goToAndPlay(0, true);
  // Giữ hàm make mới nhất mà không chạy lại player mỗi lần component cha render.
  const makeRef = useRef(make);
  useEffect(() => {
    makeRef.current = make;
  });

  useEffect(() => {
    if (!open || !el) return;
    let live = true;
    (async () => {
      const [json, file, { default: lottie }] = await Promise.all([makeRef.current(textHex(el)), makeRef.current(null), import("lottie-web/build/player/lottie_light")]);
      if (!live) return;
      setSize(new Blob([JSON.stringify(file)]).size);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      anim.current = lottie.loadAnimation({ container: el, renderer: "svg", loop: trigger === "loop", autoplay: !still && trigger !== "hover", animationData: json });
      if (still || trigger === "hover") anim.current.goToAndStop(0, true);
    })();
    return () => {
      live = false;
      anim.current?.destroy();
      anim.current = null;
    };
  }, [open, el, trigger]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <UiIcon name="play" data-icon="inline-start" />
          Lottie
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64" aria-label="Lottie preview">
        <div
          ref={setEl}
          role="img"
          aria-label="Animation preview"
          onMouseEnter={trigger === "hover" ? replay : undefined}
          className="mx-auto size-36 rounded-2xl bg-muted/60 p-6 text-foreground"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs whitespace-nowrap text-muted-foreground">JSON{size !== null && ` · ${(size / 1024).toFixed(1)} KB`}</span>
          {trigger !== "loop" && (
            <Button variant="ghost" size="icon-sm" aria-label="Replay animation" className="ml-auto" onClick={replay}>
              <UiIcon name="play" />
            </Button>
          )}
          <Button
            size="sm"
            onClick={async () => {
              onDownload(await make(null));
              setOpen(false);
            }}
          >
            <UiIcon name="download" data-icon="inline-start" />
            Download
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
