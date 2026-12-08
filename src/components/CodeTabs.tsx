"use client";

import { useState } from "react";
import { toast } from "sonner";
import { copyText } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UiIcon } from "@/components/UiIcon";

export function CodeTabs({ snippets }: { snippets: { id: string; label: string; code: string }[] }) {
  const [tab, setTab] = useState(snippets[0].id);
  const code = snippets.find((s) => s.id === tab)?.code ?? "";
  return (
    <div className="max-w-xl overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center justify-between border-b border-border px-2 py-1.5">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList variant="line">
            {snippets.map((s) => (
              <TabsTrigger key={s.id} value={s.id}>
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Copy code"
          onClick={async () => {
            await copyText(code);
            toast.success("Copied");
          }}
        >
          <UiIcon name="copy" />
        </Button>
      </div>
      <pre className="max-h-40 overflow-auto bg-muted/40 p-4 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">
        <code>{code}</code>
      </pre>
    </div>
  );
}
