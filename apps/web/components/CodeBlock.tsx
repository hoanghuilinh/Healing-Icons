"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { CheckIcon, CopyIcon, copyText, toast } from "@/components/ui";

/** Code sample with a title bar and a copy button. */
export function CodeBlock({ title, code }: { title: string; code: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center gap-2 border-b border-line py-1.5 pr-1.5 pl-4">
        <span className="font-mono text-xs text-muted">{title}</span>
        <button
          onClick={async () => {
            if (!(await copyText(code, t("clipboardBlocked")))) return;
            setCopied(true);
            toast(t("codeCopied"));
            setTimeout(() => setCopied(false), 1500);
          }}
          className={`press ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors ${
            copied ? "text-accent" : "text-muted hover:bg-background hover:text-foreground"
          }`}
        >
          {copied ? <CheckIcon className="anim-check h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
          {copied ? t("copied") : t("copy")}
        </button>
      </div>
      {/* Focusable so the horizontally scrollable code can be scrolled with the keyboard. */}
      <pre tabIndex={0} aria-label={title} className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        {code}
      </pre>
    </div>
  );
}
