"use client";

import { toast } from "sonner";
import { copyText } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/UiIcon";

// Khối code có nút copy ở góc phải (trang Docs).
const T = {
  en: { label: "Code", copy: "Copy code", done: "Copied" },
  vi: { label: "Code", copy: "Sao chép code", done: "Đã sao chép" },
};

export function CodeCopy({ code, lang = "en" }: { code: string; lang?: "en" | "vi" }) {
  const t = T[lang];
  return (
    <div className="relative rounded-xl border border-border bg-muted/40">
      <pre tabIndex={0} aria-label={t.label} className="overflow-x-auto rounded-[inherit] p-4 pr-12 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <code>{code}</code>
      </pre>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t.copy}
        className="absolute top-2 right-2 bg-muted/90 backdrop-blur-sm"
        onClick={async () => {
          await copyText(code);
          toast.success(t.done);
        }}
      >
        <UiIcon name="copy" />
      </Button>
    </div>
  );
}
