"use client";

import { toast } from "sonner";
import { copyText } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { UiIcon } from "@/components/UiIcon";

// Khối code một đoạn, có nút copy (trang /skill/).
export function CopyBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center justify-between border-b border-border py-1.5 pr-2 pl-4">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={async () => {
            await copyText(code);
            toast.success("Copied");
          }}
        >
          <UiIcon name="copy" />
        </Button>
      </div>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <code>{code}</code>
      </pre>
    </div>
  );
}
