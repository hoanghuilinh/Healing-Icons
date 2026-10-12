"use client";

import { useState } from "react";

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(command);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="group inline-flex max-w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 font-mono text-sm hover:border-accent"
    >
      <span className="text-muted">$</span>
      <span className="truncate">{command}</span>
      <span className="text-xs text-muted group-hover:text-accent">{copied ? "Copied!" : "Copy"}</span>
    </button>
  );
}
