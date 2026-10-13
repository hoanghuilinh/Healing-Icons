"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, copyText, toast } from "@/components/ui";
import { useT } from "@/components/I18nProvider";

export function CopyCommand({ command }: { command: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        if (!(await copyText(command, t("clipboardBlocked")))) return;
        setCopied(true);
        toast(t("installCopied"));
        setTimeout(() => setCopied(false), 1500);
      }}
      className="press group inline-flex max-w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 font-mono text-sm shadow-sm hover:border-accent"
    >
      <span className="text-accent">$</span>
      <span className="truncate">{command}</span>
      <span className={`flex items-center transition-colors ${copied ? "text-accent" : "text-muted group-hover:text-accent"}`}>
        {copied ? <CheckIcon className="anim-check h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
        <span className="sr-only">{copied ? t("copied") : t("copy")}</span>
      </span>
    </button>
  );
}
