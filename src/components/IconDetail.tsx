"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { STYLES, STYLE_LABELS, type IconMeta, type StyleId } from "@/lib/icon-types";
import { categoryLabel, useIconBody } from "@/lib/icon-data";
import { ICON_COLORS, PNG_DEFAULT_COLOR, buildSvg, copyText, downloadBlob, svgDataUri, svgToJsx, svgToPng } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UiIcon } from "@/components/UiIcon";
import { IconGlyph } from "@/components/IconGlyph";
import type { ColorId } from "@/components/IconToolbar";

type CodeTab = "svg" | "react" | "data-uri";
const PREVIEW_SIZES = [16, 24, 32, 48];
const EXPORT_SIZE = 24;
const PNG_SIZE = 256;

/** Nội dung chi tiết một icon: dùng trong hộp thoại và trang /icons/<tên>. */
export function IconDetail({
  icon,
  style,
  onStyle,
  color,
  titleAs: Title = "h2",
  showPageLink = true,
}: {
  icon: IconMeta;
  style: StyleId;
  onStyle: (s: StyleId) => void;
  color: ColorId;
  titleAs?: "h1" | "h2";
  showPageLink?: boolean;
}) {
  const activeStyle = icon.s.includes(style) ? style : icon.s[0];
  const body = useIconBody(activeStyle, icon.c, icon.n);
  const [tab, setTab] = useState<CodeTab>("svg");
  const colorValue = ICON_COLORS.find((c) => c.id === color)?.value ?? null;
  const svg = body ? buildSvg(body, { size: EXPORT_SIZE, color: colorValue }) : "";
  const code = !body ? "" : tab === "svg" ? svg : tab === "react" ? svgToJsx(icon.n, body, { size: EXPORT_SIZE, color: colorValue }) : svgDataUri(svg);

  const copy = async (text: string, what: string) => {
    try {
      await copyText(text);
      toast.success(`Copied ${what}`);
    } catch {
      toast.error("Could not copy. Check clipboard permission.");
    }
  };
  const fileBase = `${icon.n}${activeStyle === "outline" ? "" : `-${activeStyle}`}`;

  return (
    <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div data-icon-color={color} className="icon-tint flex flex-col items-center justify-between gap-8 bg-muted/60 p-6 md:p-8">
        <div className="flex flex-1 items-center justify-center py-6">
          <IconGlyph name={icon.n} category={icon.c} style={activeStyle} size={96} />
        </div>
        <div className="flex items-end gap-6">
          {PREVIEW_SIZES.map((n) => (
            <div key={n} className="flex flex-col items-center gap-2">
              <IconGlyph name={icon.n} category={icon.c} style={activeStyle} size={n} />
              <span className="text-xs text-muted-foreground tabular-nums">{n}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-5 p-6 md:p-8">
        <div className="space-y-1">
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Link href={`/icons/category/${icon.c}/`} className="hover:text-foreground">
              {categoryLabel(icon.c)}
            </Link>
            <UiIcon name="chevron-right" className="size-3.5" />
            <span className="text-foreground">{icon.n}</span>
          </p>
          <div className="flex items-center gap-1">
            <Title className="text-xl font-semibold tracking-tight">{icon.n}</Title>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Copy name" onClick={() => copy(icon.n, "name")}>
                  <UiIcon name="copy" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy name</TooltipContent>
            </Tooltip>
          </div>
        </div>

        <div role="radiogroup" aria-label="Style" className="grid grid-cols-4 gap-2">
          {STYLES.map((s) => {
            const available = icon.s.includes(s);
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={activeStyle === s}
                disabled={!available}
                onClick={() => onStyle(s)}
                data-icon-color={color}
                className="icon-tint flex flex-col items-center gap-1.5 rounded-xl border border-border px-1 py-2.5 text-[11px] text-muted-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 aria-checked:border-foreground aria-checked:text-foreground"
              >
                {available ? <IconGlyph name={icon.n} category={icon.c} style={s} size={20} /> : <span className="size-5" />}
                <span className="truncate">{STYLE_LABELS[s]}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <Button size="lg" className="h-11 w-full" disabled={!body} onClick={() => copy(svg, "SVG")}>
            <UiIcon name="copy" data-icon="inline-start" />
            Copy SVG
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="lg"
              className="h-10"
              disabled={!body}
              onClick={() => downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${fileBase}.svg`)}
            >
              <UiIcon name="download" data-icon="inline-start" />
              SVG
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-10"
              disabled={!body}
              onClick={async () => {
                if (!body) return;
                const png = await svgToPng(buildSvg(body, { size: PNG_SIZE, color: colorValue ?? PNG_DEFAULT_COLOR }), PNG_SIZE);
                downloadBlob(png, `${fileBase}.png`);
              }}
            >
              <UiIcon name="download" data-icon="inline-start" />
              PNG
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Tabs value={tab} onValueChange={(v) => setTab(v as CodeTab)}>
            <TabsList>
              <TabsTrigger value="svg">SVG</TabsTrigger>
              <TabsTrigger value="react">React</TabsTrigger>
              <TabsTrigger value="data-uri">Data URI</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative rounded-xl border border-border bg-muted/40">
            <pre className="max-h-44 overflow-auto p-4 pr-12 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">
              <code>{code}</code>
            </pre>
            <Button variant="ghost" size="icon-sm" aria-label="Copy code" className="absolute top-2 right-2" disabled={!code} onClick={() => copy(code, tab === "react" ? "React component" : tab === "svg" ? "SVG" : "data URI")}>
              <UiIcon name="copy" />
            </Button>
          </div>
        </div>

        <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 text-sm", !icon.t.length && "justify-end")}>
          {icon.t.length > 0 && (
            <ul aria-label="Keywords" className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {icon.t.slice(0, 10).map((t) => (
                <li key={t} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {showPageLink && (
            <Link href={`/icons/${icon.n}/`} className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
              Icon page
              <UiIcon name="chevron-right" className="size-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
