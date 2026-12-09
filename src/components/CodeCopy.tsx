"use client";

import { toast } from "sonner";
import { copyText } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/UiIcon";

// Khối code có nút copy ở góc phải (trang Docs).
export function CodeCopy({ code }: { code: string }) {
  return (
    <div className="relative rounded-xl border border-border bg-muted/40">
      <pre tabIndex={0} aria-label="Code" className="overflow-x-auto rounded-[inherit] p-4 pr-12 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <code>{code}</code>
      </pre>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy code"
        className="absolute top-2 right-2 bg-muted/90 backdrop-blur-sm"
        onClick={async () => {
          await copyText(code);
          toast.success("Copied");
        }}
      >
        <UiIcon name="copy" />
      </Button>
    </div>
  );
}
