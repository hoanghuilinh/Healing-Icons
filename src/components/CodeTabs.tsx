"use client";

import { useState } from "react";
import { toast } from "sonner";
import { copyText } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UiIcon } from "@/components/UiIcon";

export function CodeTabs({ snippets }: { snippets: { id: string; label: string; code: string }[] }) {
  const [tab, setTab] = useState(snippets[0].id);
  const code = snippets.find((s) => s.id === tab)?.code ?? "";
  return (
    <Tabs value={tab} onValueChange={setTab} className="max-w-xl gap-0 overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center justify-between border-b border-border px-2 py-1.5">
        <TabsList variant="line">
          {snippets.map((s) => (
            <TabsTrigger key={s.id} value={s.id}>
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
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
      {snippets.map((s) => (
        <TabsContent key={s.id} value={s.id} forceMount className="data-[state=inactive]:hidden">
          <pre tabIndex={0} aria-label="Code" className="rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring max-h-40 overflow-auto bg-muted/40 p-4 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">
            <code>{s.code}</code>
          </pre>
        </TabsContent>
      ))}
    </Tabs>
  );
}
