"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckIcon, CopyIcon, DownloadIcon, Segmented, StarIcon, copyText, toast } from "@/components/ui";
import { componentName, importPath, PACKAGES } from "@/lib/packages";
import { cssMask, customizeSvg, hasStroke, isDuo, svgDataUri, svgToPng } from "@/lib/svg-tools";
import { titleCase } from "@/lib/labels";
import { useT } from "@/components/I18nProvider";
import { addRecent, toggleFavorite, useSavedIcons } from "@/lib/saved-icons";

const PREVIEW_SIZES = [16, 24, 32, 48];
const EXPORT_SIZES = [16, 24, 32, 48, 64, 128, 256, 512];

type Framework = "react" | "vue" | "svg";

export type IconDetailsProps = {
  name: string;
  category: string;
  tags: string[];
  style: string;
  styles: string[];
  /** SVG markup of this icon in a style, or undefined if the icon doesn't exist in that style (yet loaded). */
  getSvg: (style: string) => string | undefined;
  onStyle: (style: string) => void;
  /** Initial color (from the library's color picker). */
  initialColor?: string;
  /** Tag click: run a search (dialog) … */
  onTag?: (tag: string) => void;
  /** … or link to a search (icon page). */
  tagHref?: (tag: string) => string;
};

function saveBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function useCopied() {
  const { t } = useT();
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return {
    copied,
    copy: async (key: string, text: string, message: string) => {
      if (!(await copyText(text, t("clipboardBlocked")))) return;
      setCopied(key);
      toast(message);
    },
  };
}

/** Preview, customization, code and export actions for one icon. Used by the dialog and the icon page. */
export function IconDetails({ name, tags, style, styles, getSvg, onStyle, initialColor = "", onTag, tagHref }: IconDetailsProps) {
  const svg = getSvg(style) ?? "";
  const component = componentName(name);
  const [framework, setFramework] = useState<Framework>("react");
  const [color, setColor] = useState(initialColor);
  const [secondaryColor, setSecondaryColor] = useState("");
  const [strokeWidth, setStrokeWidth] = useState<number | null>(null);
  const [exportSize, setExportSize] = useState(24);
  const { copied, copy } = useCopied();
  const { t } = useT();
  const favorite = useSavedIcons("favorites").includes(name);
  useEffect(() => addRecent(name), [name]);

  const stroked = hasStroke(svg);
  const baseStroke = Number(svg.match(/stroke-width="([d.]+)"/)?.[1] ?? 1.5);
  const duo = isDuo(svg);
  const custom = useMemo(
    () =>
      customizeSvg(svg, {
        color: color || undefined,
        secondaryColor: duo ? secondaryColor || undefined : undefined,
        strokeWidth: stroked && strokeWidth != null ? strokeWidth : undefined,
      }),
    [svg, color, secondaryColor, strokeWidth, duo, stroked],
  );
  const customized = !!(color || (duo && secondaryColor) || (stroked && strokeWidth != null));
  const withSize = (s: number) => custom.replace("<svg ", `<svg width="${s}" height="${s}" `);

  // Code snippet reflects the customization.
  const props: string[] = [];
  const vue = framework === "vue";
  if (color) props.push(`color="${color}"`);
  if (duo && secondaryColor) props.push(vue ? `secondary-color="${secondaryColor}"` : `secondaryColor="${secondaryColor}"`);
  if (stroked && strokeWidth != null) props.push(vue ? `:stroke-width="${strokeWidth}"` : `strokeWidth={${strokeWidth}}`);
  const tag = `<${component}${props.length ? " " + props.join(" ") : ""} />`;
  const importLine = framework === "svg" ? "" : `import { ${component} } from "${importPath(framework, style)}";`;
  const snippet =
    framework === "svg"
      ? `// any bundler\nimport url from "${PACKAGES.svg}/svg/${style}/${name}.svg";\n\n<img src={url} alt="" />`
      : `${importLine}\n\n${tag}`;

  const fileBase = `${name}${style === styles[0] ? "" : `-${style}`}`;
  const actions = [
    { key: "svg", label: t("copySvg"), icon: CopyIcon, run: () => copy("svg", custom, t("svgCopied")) },
    framework === "svg"
      ? { key: "uri", label: t("copyDataUri"), icon: CopyIcon, run: () => copy("uri", svgDataUri(custom), t("dataUriCopied")) }
      : { key: "code", label: vue ? t("copyTag") : t("copyJsx"), icon: CopyIcon, run: () => copy("code", tag, vue ? t("tagCopied") : t("jsxCopied")) },
    {
      key: "dl",
      label: "SVG",
      icon: DownloadIcon,
      run: () => {
        saveBlob(`${fileBase}.svg`, new Blob([withSize(exportSize)], { type: "image/svg+xml" }));
        toast(t("fileDownloaded", { file: `${fileBase}.svg` }));
      },
    },
    {
      key: "png",
      label: "PNG",
      icon: DownloadIcon,
      run: async () => {
        // currentColor has no CSS context inside a canvas: default to near-black.
        const png = await svgToPng(customizeSvg(custom, { color: "#14201b" }), exportSize * 2);
        saveBlob(`${fileBase}@2x.png`, png);
        toast(t("pngDownloaded", { file: `${fileBase}@2x.png`, px: exportSize * 2 }));
      },
    },
  ];

  const tagClass =
    "press rounded-full border border-transparent bg-background px-2.5 py-0.5 text-xs text-muted hover:border-accent/40 hover:text-accent";

  return (
    <div>
      {/* Style picker that doubles as a side-by-side comparison of the styles. */}
      <div className="flex items-stretch gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1.5" role="radiogroup" aria-label={t("style")}>
          {styles.map((s) => {
            const markup = getSvg(s);
            const active = s === style;
            return (
              <button
                key={s}
                role="radio"
                aria-checked={active}
                onClick={() => onStyle(s)}
                disabled={!markup && !active}
                title={markup ? titleCase(s) : t("notAvailableIn", { style: titleCase(s) })}
                className={`press flex flex-col items-center gap-1 rounded-lg border px-1 py-2 transition-colors disabled:opacity-35 ${
                  active ? "border-accent bg-accent-soft text-accent" : "border-line hover:border-accent/50"
                }`}
              >
                <span className="flex h-6 items-center justify-center">
                  {markup ? (
                    <span dangerouslySetInnerHTML={{ __html: markup.replace("<svg ", '<svg width="22" height="22" ') }} />
                  ) : (
                    <span className="skeleton h-5 w-5 rounded" />
                  )}
                </span>
                <span className="text-[10px] leading-none whitespace-nowrap">{titleCase(s)}</span>
              </button>
            );
          })}
        </div>
        <button
          onClick={() => toast(toggleFavorite(name) ? t("addedFav", { name }) : t("removedFav", { name }))}
          aria-pressed={favorite}
          title={favorite ? t("removeFav") : t("addFav")}
          className={`press flex w-12 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border text-[10px] ${
            favorite ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-foreground"
          }`}
        >
          <StarIcon filled={favorite} className={`h-5 w-5 ${favorite ? "anim-check" : ""}`} />
          {favorite ? t("saved") : t("save")}
        </button>
      </div>

      <div className="my-4 overflow-hidden rounded-xl border border-line bg-background">
        <div
          className="flex h-40 items-center justify-center"
          style={{ backgroundImage: "radial-gradient(circle, var(--line) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
        >
          {svg ? (
            <span key={`${name}-${style}`} className="anim-check" dangerouslySetInnerHTML={{ __html: withSize(96) }} />
          ) : (
            <span className="text-sm text-muted">{t("notAvailable", { style: titleCase(style) })}</span>
          )}
        </div>
        {svg && (
          <div className="flex items-end justify-center gap-6 border-t border-line bg-surface/60 px-4 py-2.5">
            {PREVIEW_SIZES.map((s) => (
              <span key={s} className="flex flex-col items-center gap-1" title={`${s}px`}>
                <span dangerouslySetInnerHTML={{ __html: withSize(s) }} />
                <span className="text-[10px] text-muted tabular-nums">{s}px</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Customize */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl border border-line px-3 py-2.5 text-sm">
        <ColorField label={t("color")} value={color} onChange={setColor} />
        {duo && <ColorField label={t("secondary")} value={secondaryColor} onChange={setSecondaryColor} />}
        {stroked && (
          <label className="flex items-center gap-2 text-muted">
            {t("stroke")}
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.25}
              value={strokeWidth ?? baseStroke}
              onChange={(e) => setStrokeWidth(+e.target.value)}
              className="w-20 accent-accent"
            />
            <span className="w-8 tabular-nums text-foreground">{strokeWidth ?? baseStroke}</span>
          </label>
        )}
        <label className="flex items-center gap-2 text-muted">
          {t("export")}
          <select
            value={exportSize}
            onChange={(e) => setExportSize(+e.target.value)}
            className="h-7 rounded-md border border-line bg-surface px-1.5 text-xs text-foreground"
          >
            {EXPORT_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}px
              </option>
            ))}
          </select>
        </label>
        {customized && (
          <button
            onClick={() => {
              setColor("");
              setSecondaryColor("");
              setStrokeWidth(null);
            }}
            className="press anim-fade-in ml-auto text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"
          >
            {t("resetCap")}
          </button>
        )}
      </div>

      {tags.length > 0 && (
        <div role="group" className="mb-4 flex flex-wrap gap-1.5" aria-label={t("tags")}>
          {tags.map((tag) =>
            tagHref ? (
              <Link key={tag} href={tagHref(tag)} className={tagClass} title={t("searchTag", { tag })}>
                #{tag}
              </Link>
            ) : (
              <button key={tag} onClick={() => onTag?.(tag)} className={tagClass} title={t("searchTag", { tag })}>
                #{tag}
              </button>
            ),
          )}
        </div>
      )}

      <div className="mb-2 flex items-center justify-between gap-3">
        <Segmented
          size="sm"
          label={t("framework")}
          value={framework}
          onChange={setFramework}
          options={[
            { value: "react", label: "React" },
            { value: "vue", label: "Vue" },
            { value: "svg", label: "SVG" },
          ]}
        />
        {framework !== "svg" && (
          <button
            onClick={() => copy("import", importLine, t("importCopied"))}
            className="press text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"
          >
            {copied === "import" ? t("copied") : t("copyImport")}
          </button>
        )}
      </div>
      <pre key={framework} tabIndex={0} aria-label={t("framework")} className="anim-fade-in overflow-x-auto rounded-lg bg-background p-3 font-mono text-xs leading-relaxed">
        {snippet}
      </pre>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {actions.map((a) => {
          const done = copied === a.key;
          const Icon = done ? CheckIcon : a.icon;
          return (
            <button
              key={a.key}
              onClick={a.run}
              disabled={!svg}
              className={`press flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[13px] font-medium whitespace-nowrap disabled:opacity-40 ${
                done ? "border-accent bg-accent text-on-accent" : "border-line hover:border-accent hover:text-accent"
              }`}
            >
              <Icon className={`h-4 w-4 ${done ? "anim-check" : ""}`} />
              {done ? t("copied") : a.label}
            </button>
          );
        })}
      </div>
      {framework === "svg" && svg && (
        <button
          onClick={() => copy("css", cssMask(custom), t("cssCopied"))}
          className="press mt-2 text-xs text-muted underline-offset-2 hover:text-foreground hover:underline"
        >
          {copied === "css" ? t("copied") : t("cssMask")}
        </button>
      )}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-muted">
      {label}
      <span
        className="relative h-6 w-6 overflow-hidden rounded-full border border-line shadow-sm transition-transform hover:scale-110"
        style={{ background: value || "conic-gradient(from 90deg, #f43f5e, #f59e0b, #22c55e, #06b6d4, #6366f1, #d946ef, #f43f5e)" }}
      >
        <input
          type="color"
          aria-label={`${label} color`}
          value={value || "#10b981"}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </span>
    </label>
  );
}
