"use client";
// The web app (/app): a full-screen workspace for using icons. Sidebar (library, styles,
// categories), a zoomable grid, and a floating editor that bakes size, padding, rotation,
// flips and colors into the exported SVG, JSX, PNG or data URI.

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { rankIcons } from "@/lib/search";
import { categoryLabel, titleCase } from "@/lib/labels";
import { searchable, useIconData, type IconRow } from "@/lib/useIconData";
import { addRecent, clearCollection, toggleCollected, toggleFavorite, useSavedIcons } from "@/lib/saved-icons";
import { customizeSvg, hasStroke, isDuo, svgDataUri, svgToJsx, svgToPng, transformSvg } from "@/lib/svg-tools";
import { createZip } from "@/lib/zip";
import { homePath, type Lang } from "@/lib/i18n";
import { useT } from "@/components/I18nProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CheckIcon, CloseIcon, CopyIcon, DownloadIcon, SearchIcon, Segmented, StarIcon, copyText, toast } from "@/components/ui";

const PAGE = 240;
const ZOOMS = [0.75, 1, 1.25, 1.5, 2];
const FORMATS = ["svg", "jsx", "png", "data-uri"] as const;
type Format = (typeof FORMATS)[number];
const FORMAT_LABEL: Record<Format, string> = { svg: "SVG", jsx: "JSX", png: "PNG", "data-uri": "Data URI" };
const STROKES = [1, 1.25, 1.5, 1.75, 2];
const ZOOM_KEY = "hi:app-zoom";
const SETTINGS_KEY = "hi:app-settings";
/** Sizes shown next to the editor preview. */
const ACTUAL_SIZES = [16, 20, 24, 32];
/** Virtual sources next to the categories. */
const SAVED = [":favorites", ":recent", ":collection"] as const;

type Settings = {
  size: number;
  padding: number;
  rotate: number;
  flipX: boolean;
  flipY: boolean;
  /** Empty: keep currentColor. */
  color: string;
  secondaryColor: string;
  strokeWidth: number | null;
  /** Empty: transparent. */
  bg: string;
  format: Format;
};

const DEFAULTS: Settings = {
  size: 24,
  padding: 0,
  rotate: 0,
  flipX: false,
  flipY: false,
  color: "",
  secondaryColor: "",
  strokeWidth: null,
  bg: "",
  format: "svg",
};

/** Settings saved by an earlier visit, keeping only fields of the right type. */
function storedSettings(raw: string | null): Settings {
  const out = { ...DEFAULTS };
  if (!raw) return out;
  try {
    const saved = JSON.parse(raw) as Record<string, unknown>;
    for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) {
      const v = saved[k];
      if (k === "strokeWidth") out.strokeWidth = typeof v === "number" && STROKES.includes(v) ? v : null;
      else if (k === "format") out.format = FORMATS.includes(v as Format) ? (v as Format) : DEFAULTS.format;
      else if (typeof v === typeof DEFAULTS[k]) Object.assign(out, { [k]: v });
    }
  } catch {
    /* ignore a broken entry */
  }
  return out;
}

const isDefault = (s: Settings) =>
  (Object.keys(DEFAULTS) as (keyof Settings)[]).every((k) => k === "format" || s[k] === DEFAULTS[k]);

/** The icon as it will be exported with these settings. */
function render(svg: string, s: Settings) {
  const colored = customizeSvg(svg, {
    color: s.color || undefined,
    secondaryColor: isDuo(svg) ? s.secondaryColor || undefined : undefined,
    strokeWidth: s.strokeWidth ?? undefined,
  });
  const out = transformSvg(colored, s);
  if (!s.bg) return out;
  const box = out.match(/viewBox="([^"]+)"/)?.[1].split(/[\s,]+/);
  if (!box || box.length !== 4) return out;
  const [x, y, w, h] = box;
  return out.replace(/^(<svg\b[^>]*>)/, `$1<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${s.bg}"/>`);
}

function saveBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const modKey = () => (typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform) ? "⌘" : "Ctrl");

const isTyping = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]");

type Props = {
  lang: Lang;
  total: number;
  styles: string[];
  categories: { name: string; count: number }[];
};

export function WebApp({ lang, total, styles, categories }: Props) {
  const { t } = useT();
  const [style, setStyle] = useState(styles[0]);
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [zoom, setZoom] = useState(1);
  const [sidebarHidden, setSidebarHidden] = useState(false); // desktop
  const [drawerOpen, setDrawerOpen] = useState(false); // mobile
  const [helpOpen, setHelpOpen] = useState(false);
  const [mod, setMod] = useState("Ctrl");
  // Height of the floating editor: the grid keeps the selected icon above it.
  const [panelH, setPanelH] = useState(0);
  const deferredQuery = useDeferredValue(query);
  const rows = useIconData(style);

  const favorites = useSavedIcons("favorites");
  const recent = useSavedIcons("recent");
  const collection = useSavedIcons("collection");
  const savedList = source === ":favorites" ? favorites : source === ":recent" ? recent : source === ":collection" ? collection : null;

  const rowsByName = useMemo(() => new Map((rows ?? []).map((r) => [r[0], r])), [rows]);
  const filtered = useMemo(() => {
    if (!rows) return [];
    const inSource = savedList
      ? savedList.map((n) => rowsByName.get(n)).filter((r): r is IconRow => !!r)
      : source
        ? rows.filter((r) => r[1] === source)
        : rows;
    return rankIcons(inSource, deferredQuery, searchable);
  }, [rows, rowsByName, savedList, source, deferredQuery]);

  // Render in pages inside the scrolling grid; back to the first page when the filters change.
  const filterKey = `${style}|${source}|${deferredQuery}|${savedList?.length ?? ""}`;
  const [page, setPage] = useState({ key: filterKey, count: PAGE });
  const visibleCount = page.key === filterKey ? page.count : PAGE;
  const visible = filtered.slice(0, visibleCount);
  const scroller = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = !!rows && visibleCount < filtered.length;
  useEffect(() => {
    const el = sentinel.current;
    // Only while there is more to show: during loading the sentinel sits right below the skeleton
    // and would keep raising the count, then render every icon at once.
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setPage({ key: filterKey, count: visibleCount + PAGE }),
      { root: scroller.current, rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filterKey, visibleCount, hasMore]);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [filterKey]);

  const selectedRow = selected ? rowsByName.get(selected) : undefined;
  // Only icons the user opens or uses go to "Recently viewed", not every icon arrow keys pass.
  const select = (name: string | null, remember = true) => {
    setSelected(name);
    if (name && remember) addRecent(name);
  };
  useEffect(() => {
    if (!selected) return;
    const id = requestAnimationFrame(() =>
      grid.current?.querySelector<HTMLElement>(`[data-name="${selected}"]`)?.scrollIntoView({ block: "nearest" }),
    );
    return () => cancelAnimationFrame(id);
  }, [selected, panelH]);

  // URL (?q=&style=&category=&icon=) and zoom are read after mount: the page is prerendered.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const s = p.get("style");
    const c = p.get("category");
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the URL and storage */
    if (s && styles.includes(s)) setStyle(s);
    if (c && ((SAVED as readonly string[]).includes(c) || categories.some((x) => x.name === c))) setSource(c);
    setQuery(p.get("q") ?? "");
    setSelected(p.get("icon"));
    try {
      const z = Number(localStorage.getItem(ZOOM_KEY));
      if (ZOOMS.includes(z)) setZoom(z);
      setSettings(storedSettings(localStorage.getItem(SETTINGS_KEY)));
    } catch {
      /* storage unavailable */
    }
    setMod(modKey());
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [styles, categories]);

  useEffect(() => {
    if (!loaded) return;
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (style !== styles[0]) p.set("style", style);
    if (source) p.set("category", source);
    if (selected) p.set("icon", selected);
    const search = p.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(window.history.state, "", url);
  }, [loaded, query, style, source, selected, styles]);

  // Edits stay for the next visit, like the zoom.
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage unavailable */
    }
  }, [loaded, settings]);

  const changeZoom = (z: number) => {
    setZoom(z);
    try {
      localStorage.setItem(ZOOM_KEY, String(z));
    } catch {
      /* storage unavailable */
    }
  };

  const output = selectedRow ? render(selectedRow[2], settings) : "";
  const fileBase = selected ?? "icon";

  const pngBlob = (svg: string) =>
    // PNG has no currentColor: use the page's text color.
    svgToPng(settings.color ? svg : svg.replace(/currentColor/g, getComputedStyle(document.body).color), settings.size);

  const copyOutput = async () => {
    if (!output || !selected) return;
    addRecent(selected);
    if (settings.format === "png") {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob(output) })]);
        toast(t("copied"));
      } catch {
        toast(t("clipboardBlocked"), { error: true });
      }
      return;
    }
    const text = settings.format === "jsx" ? svgToJsx(output) : settings.format === "data-uri" ? svgDataUri(output) : output;
    if (await copyText(text, t("clipboardBlocked"))) toast(t("copied"));
  };

  const downloadOutput = async () => {
    if (!output || !selected) return;
    addRecent(selected);
    const { format } = settings;
    if (format === "png") {
      try {
        saveBlob(`${fileBase}.png`, await pngBlob(output));
      } catch {
        return toast(t("zipError"), { error: true });
      }
    } else if (format === "jsx") {
      saveBlob(`${fileBase}.jsx`, new Blob([svgToJsx(output)], { type: "text/javascript" }));
    } else if (format === "data-uri") {
      saveBlob(`${fileBase}.txt`, new Blob([svgDataUri(output)], { type: "text/plain" }));
    } else {
      saveBlob(`${fileBase}.svg`, new Blob([output], { type: "image/svg+xml" }));
    }
    toast(t("fileDownloaded", { file: `${fileBase}.${format === "data-uri" ? "txt" : format}` }));
  };

  const collect = (name: string) =>
    toast(t(toggleCollected(name) ? "appAddedCollection" : "appRemovedCollection", { name }));
  const favorite = (name: string) => toast(t(toggleFavorite(name) ? "addedFav" : "removedFav", { name }));

  const downloadCollection = () => {
    const files = collection
      .map((n) => rowsByName.get(n))
      .filter((r): r is IconRow => !!r)
      .map((r) => ({ path: `healing-icons/${style}/${r[0]}.svg`, content: render(r[2], settings) }));
    if (!files.length) return;
    saveBlob("healing-icons.zip", createZip(files));
    toast(t("downloadedSvgs", { n: files.length }));
  };

  // Keyboard: "/" or Ctrl+F search, arrows move the selection, C collects, F favorites,
  // Ctrl+C copies the export, Esc closes the editor, +/- zoom, ? lists the shortcuts.
  const searchInput = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const zoomBy = (dir: 1 | -1) => {
    const z = ZOOMS[ZOOMS.indexOf(zoom) + dir];
    if (z) changeZoom(z);
  };
  const keys = useRef({ visible, selected, copyOutput, collect, favorite, select, zoomBy, helpOpen });
  useEffect(() => {
    keys.current = { visible, selected, copyOutput, collect, favorite, select, zoomBy, helpOpen };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (k.helpOpen) return; // the shortcuts dialog handles its own keys
      if ((e.key === "f" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !isTyping(e.target))) {
        e.preventDefault();
        searchInput.current?.focus();
        searchInput.current?.select();
        return;
      }
      if (e.key === "Escape" && k.selected && !(e.target as HTMLElement).closest?.("[role=dialog]")) {
        if (isTyping(e.target)) (e.target as HTMLElement).blur();
        else k.select(null);
        return;
      }
      if (isTyping(e.target) || e.altKey) return;
      if (e.key === "?") return setHelpOpen(true);
      if (!e.ctrlKey && !e.metaKey && (e.key === "+" || e.key === "=" || e.key === "-")) return k.zoomBy(e.key === "-" ? -1 : 1);
      if (!k.selected) return;
      if (e.key === "c" && (e.ctrlKey || e.metaKey)) {
        if (window.getSelection()?.toString()) return;
        e.preventDefault();
        void k.copyOutput();
        return;
      }
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === "c") return k.collect(k.selected);
      if (e.key === "f") return k.favorite(k.selected);
      const from = k.visible.findIndex((r) => r[0] === k.selected);
      if (from < 0 || !grid.current) return;
      const columns = getComputedStyle(grid.current).gridTemplateColumns.split(" ").length;
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];
      if (!step) return;
      e.preventDefault();
      const to = k.visible[Math.max(0, Math.min(k.visible.length - 1, from + step))][0];
      k.select(to, false);
      const el = grid.current.querySelector<HTMLElement>(`[data-name="${to}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleSidebar = () => {
    if (window.matchMedia("(min-width: 768px)").matches) setSidebarHidden((h) => !h);
    else setDrawerOpen((o) => !o);
  };
  const pickSource = (s: string) => {
    setSource(s);
    setDrawerOpen(false);
  };

  const sourceLabel =
    source === ":favorites" ? t("favorites") : source === ":recent" ? t("recent") : source === ":collection" ? t("appCollection") : source ? categoryLabel(source) : t("allIcons");
  const cell = Math.round(96 * zoom);
  const edited = !isDefault(settings);
  // The grid previews colors and stroke width, so it matches what double-click copies.
  const gridSvg = (svg: string) =>
    settings.color || settings.secondaryColor || settings.strokeWidth != null
      ? customizeSvg(svg, {
          color: settings.color || undefined,
          secondaryColor: isDuo(svg) ? settings.secondaryColor || undefined : undefined,
          strokeWidth: settings.strokeWidth ?? undefined,
        })
      : svg;
  const resetSettings = () => setSettings((s) => ({ ...DEFAULTS, format: s.format }));

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {/* Mobile drawer backdrop */}
      {drawerOpen && <div aria-hidden className="anim-fade-in fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setDrawerOpen(false)} />}

      <aside
        className={`flex w-64 shrink-0 flex-col border-r border-line bg-surface max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:shadow-[var(--shadow-float)] max-md:transition-transform max-md:duration-300 max-md:ease-out ${
          drawerOpen ? "" : "max-md:-translate-x-full"
        } ${sidebarHidden ? "md:hidden" : ""}`}
        aria-label={t("appSets")}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
          <Link href={homePath(lang)} className="flex items-center gap-2 font-semibold tracking-tight" title={t("appOpenSite")}>
            <Image src="/logo.png" alt="" width={28} height={28} unoptimized />
            Healing Icons
          </Link>
          <IconButton label={t("appToggleSidebar")} onClick={toggleSidebar}>
            <SidebarIcon />
          </IconButton>
        </div>

        {/* Collection pill, like a shopping bag for icons */}
        <div className="px-3">
          <div className="flex items-center gap-1 rounded-xl border border-line bg-background p-1">
            <button
              onClick={() => pickSource(":collection")}
              className="press flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface"
            >
              <span key={collection.length} className={`anim-bump h-2 w-2 shrink-0 rounded-full ${collection.length ? "bg-brand" : "bg-line"}`} />
              <span className="truncate">{t("appCollectionCount", { n: collection.length })}</span>
            </button>
            <IconButton label={t("downloadZip")} onClick={downloadCollection} disabled={!collection.length}>
              <DownloadIcon className="h-4 w-4" />
            </IconButton>
          </div>
        </div>

        <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-4 text-sm">
          <SectionTitle>{t("appSets")}</SectionTitle>
          <SourceButton active={!source} onClick={() => pickSource("")} label={t("allIcons")} count={rows?.length ?? total} />
          <SourceButton active={source === ":favorites"} onClick={() => pickSource(":favorites")} label={t("favorites")} count={favorites.length} />
          <SourceButton active={source === ":recent"} onClick={() => pickSource(":recent")} label={t("recent")} count={recent.length} />
          <SourceButton active={source === ":collection"} onClick={() => pickSource(":collection")} label={t("appCollection")} count={collection.length} />

          <SectionTitle>{t("appStyles")}</SectionTitle>
          <div className="rounded-xl border border-line bg-background p-1" role="radiogroup" aria-label={t("style")}>
            {styles.map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={s === style}
                onClick={() => setStyle(s)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors ${
                  s === style ? "bg-surface font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                <CheckIcon className={`h-3.5 w-3.5 ${s === style ? "" : "invisible"}`} />
                <span className="flex-1">{titleCase(s)}</span>
                <StyleSwatch style={s} />
              </button>
            ))}
          </div>

          <SectionTitle>{t("categories")}</SectionTitle>
          {categories.map((c) => (
            <SourceButton key={c.name} active={source === c.name} onClick={() => pickSource(c.name)} label={categoryLabel(c.name)} count={c.count} />
          ))}
        </nav>
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line px-3 py-2.5 sm:px-4">
          <span className={sidebarHidden ? "" : "md:hidden"}>
            <IconButton label={t("appToggleSidebar")} onClick={toggleSidebar}>
              <SidebarIcon />
            </IconButton>
          </span>
          <div className="group relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted group-focus-within:text-accent" />
            <input
              ref={searchInput}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchPlaceholder", { n: total })}
              aria-label={t("searchLabel")}
              className="h-9 w-full rounded-lg border border-line bg-surface pr-16 pl-9 text-sm outline-none focus:border-accent"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[11px] text-muted sm:block">
              {mod} F
            </kbd>
          </div>
          <label className="relative">
            <span className="sr-only">{t("appZoom")}</span>
            <select
              value={zoom}
              onChange={(e) => changeZoom(Number(e.target.value))}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-sm outline-none focus:border-accent"
            >
              {ZOOMS.map((z) => (
                <option key={z} value={z}>
                  {z * 100}%
                </option>
              ))}
            </select>
          </label>
          <span className="max-sm:hidden">
            <IconButton label={t("appShortcuts")} onClick={() => setHelpOpen(true)} bordered tall>
              <KeyboardIcon />
            </IconButton>
          </span>
          <Link
            href={lang === "vi" ? "/app" : "/vi/app"}
            hrefLang={lang === "vi" ? "en" : "vi"}
            className="hidden h-9 items-center rounded-lg border border-line bg-surface px-3 text-sm text-muted hover:text-foreground sm:flex"
            title={t("switchLangLabel")}
          >
            {lang === "vi" ? "EN" : "VI"}
          </Link>
          <ThemeToggle />
        </header>

        <div
          ref={scroller}
          className="flex-1 overflow-y-auto px-3 pt-3 sm:px-4"
          style={{ paddingBottom: panelH ? panelH + 32 : 96, scrollPaddingBottom: panelH + 24, scrollPaddingTop: 12 }}
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <p className="text-muted">
              <span>{t("gridLabel")}</span> <span aria-hidden>/</span> <span className="text-foreground">{sourceLabel}</span>
              {rows && <span aria-live="polite"> · {t("count", { n: filtered.length })}</span>}
            </p>
            {edited ? (
              <p className="anim-fade-in flex items-center gap-2 text-xs text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                {t("appEditsApplied")}
                <button onClick={resetSettings} className="font-medium text-accent underline-offset-2 hover:underline">
                  {t("resetCap")}
                </button>
              </p>
            ) : (
              <p className="hidden text-xs text-muted lg:block">{t("appHint")}</p>
            )}
          </div>

          {!rows ? (
            <ul className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${cell}px, 1fr))` }} aria-label={t("loadingIcons")}>
              {Array.from({ length: 48 }, (_, i) => (
                <li key={i} className="skeleton aspect-square rounded-xl" />
              ))}
            </ul>
          ) : filtered.length === 0 ? (
            <Empty
              title={
                source === ":collection" && !query ? t("appEmptyCollection") : source === ":favorites" && !query ? t("noFavTitle") : t("noMatch", { q: query })
              }
              body={
                source === ":collection" && !query
                  ? t("appEmptyCollectionBody")
                  : source === ":favorites" && !query
                    ? t("noFavBody")
                    : source
                      ? t("tryAnotherIn", { where: sourceLabel })
                      : t("tryAnother")
              }
              action={query && source ? { label: t("searchAllCategories"), onClick: () => setSource("") } : undefined}
            />
          ) : (
            <ul
              ref={grid}
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${cell}px, 1fr))` }}
              aria-label={t("gridLabel")}
            >
              {visible.map(([name, , svg]) => {
                const active = name === selected;
                const collected = collection.includes(name);
                return (
                  <li key={name} className="group relative [contain-intrinsic-size:auto_96px] [content-visibility:auto]">
                    <button
                      data-name={name}
                      aria-pressed={active}
                      title={name}
                      onClick={() => select(active ? null : name, source !== ":recent")}
                      onDoubleClick={async () => {
                        if (await copyText(render(svg, settings), t("clipboardBlocked"))) toast(t("svgCopied"));
                      }}
                      className={`icon-card flex aspect-square w-full flex-col items-center justify-center rounded-xl border bg-surface outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        active ? "border-foreground ring-1 ring-foreground" : "border-line"
                      }`}
                    >
                      <span
                        className="icon-glyph"
                        style={{ width: 24 * zoom, height: 24 * zoom }}
                        dangerouslySetInnerHTML={{ __html: gridSvg(svg).replace("<svg ", '<svg width="100%" height="100%" ') }}
                      />
                      <span
                        className={`absolute inset-x-1 bottom-1.5 truncate px-1 text-center text-[11px] text-muted ${
                          active ? "" : "opacity-0 transition-opacity group-hover:opacity-100"
                        }`}
                      >
                        {name}
                      </span>
                    </button>
                    <button
                      onClick={() => collect(name)}
                      aria-label={`${t(collected ? "appRemoveCollection" : "appAddCollection")}: ${name}`}
                      className={`press absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-md transition-opacity ${
                        collected
                          ? "bg-accent text-on-accent"
                          : "bg-background text-muted opacity-0 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
                      }`}
                    >
                      {collected ? <CheckIcon className="anim-check h-3.5 w-3.5" /> : <PlusIcon />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div ref={sentinel} />
        </div>

        {selectedRow && (
          <Editor
            key={style}
            name={selectedRow[0]}
            svg={selectedRow[2]}
            output={output}
            settings={settings}
            onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))}
            onReset={resetSettings}
            category={selectedRow[1]}
            onPickCategory={() => pickSource(selectedRow[1])}
            onHeight={setPanelH}
            onClose={() => select(null)}
            onCopy={copyOutput}
            onDownload={downloadOutput}
            favorite={favorites.includes(selectedRow[0])}
            onFavorite={() => favorite(selectedRow[0])}
            collected={collection.includes(selectedRow[0])}
            onCollect={() => collect(selectedRow[0])}
          />
        )}
        {helpOpen && <ShortcutsDialog mod={mod} onClose={() => setHelpOpen(false)} />}
        {source === ":collection" && collection.length > 0 && !selectedRow && (
          <div className="anim-bar-in absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-float)]">
            <button onClick={downloadCollection} className="press flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-on-accent">
              <DownloadIcon className="h-4 w-4" />
              {t("downloadZip")}
            </button>
            <button onClick={() => clearCollection()} className="press rounded-lg px-3 py-1.5 text-sm text-muted hover:text-foreground">
              {t("appClearCollection")}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

/* ---------- Editor (floating panel) ---------- */

function Editor({
  name,
  svg,
  output,
  settings: s,
  onChange,
  onReset,
  onClose,
  onCopy,
  onDownload,
  favorite,
  onFavorite,
  collected,
  onCollect,
  category,
  onPickCategory,
  onHeight,
}: {
  name: string;
  svg: string;
  output: string;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onReset: () => void;
  onClose: () => void;
  onCopy: () => void;
  onDownload: () => void;
  favorite: boolean;
  onFavorite: () => void;
  collected: boolean;
  onCollect: () => void;
  category: string;
  onPickCategory: () => void;
  onHeight: (h: number) => void;
}) {
  const { t } = useT();
  const stroke = hasStroke(svg);
  const duo = isDuo(svg);
  const panel = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const ro = new ResizeObserver(() => onHeight(el.offsetHeight));
    ro.observe(el);
    return () => {
      ro.disconnect();
      onHeight(0);
    };
  }, [onHeight]);
  // Preview: the export, scaled up to fill the box.
  const preview = output.replace(/^<svg width="[^"]*" height="[^"]*"/, '<svg width="100%" height="100%"');
  const atSize = (px: number) => output.replace(/^<svg width="[^"]*" height="[^"]*"/, `<svg width="${px}" height="${px}"`);
  const copyName = async () => {
    if (await copyText(name, t("clipboardBlocked"))) toast(t("appNameCopied", { name }));
  };
  return (
    <section
      ref={panel}
      aria-label={name}
      className="anim-bar-in absolute inset-x-2 bottom-2 z-20 mx-auto flex max-h-[min(60dvh,560px)] max-w-3xl flex-col rounded-2xl border border-line bg-surface shadow-[var(--shadow-float)] sm:inset-x-4 sm:bottom-4 sm:max-h-[calc(100dvh-8rem)]"
    >
      <div className="flex items-center gap-1 border-b border-line py-2 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <h2 className="flex min-w-0 items-center gap-1 font-medium">
            <span key={name} className="anim-fade-in truncate">
              {name}
            </span>
            <button
              onClick={copyName}
              aria-label={t("appCopyName")}
              title={t("appCopyName")}
              className="press flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
            >
              <CopyIcon className="h-3.5 w-3.5" />
            </button>
          </h2>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <button onClick={onPickCategory} className="truncate underline-offset-2 hover:text-foreground hover:underline">
              {categoryLabel(category)}
            </button>
            <span aria-hidden>·</span>
            <Link href={`/icons/${name}`} className="shrink-0 underline-offset-2 hover:text-foreground hover:underline">
              {t("openPage")} ↗
            </Link>
          </p>
        </div>
        <IconButton label={t(favorite ? "removeFav" : "addFav")} onClick={onFavorite}>
          <StarIcon key={String(favorite)} className={`h-4 w-4 ${favorite ? "anim-check text-accent" : ""}`} filled={favorite} />
        </IconButton>
        <IconButton label={t(collected ? "appRemoveCollection" : "appAddCollection")} onClick={onCollect}>
          {collected ? <CheckIcon className="anim-check h-4 w-4 text-accent" /> : <PlusIcon />}
        </IconButton>
        <IconButton label={t("resetCap")} onClick={onReset} disabled={isDefault(s)}>
          <ResetIcon />
        </IconButton>
        <IconButton label={t("close")} onClick={onClose}>
          <CloseIcon className="h-4 w-4" />
        </IconButton>
      </div>

      <div className="flex flex-col gap-4 overflow-y-auto p-4 sm:flex-row">
        <div className="flex shrink-0 items-center gap-4 sm:w-36 sm:flex-col sm:items-stretch sm:gap-3">
          <div
            className="checker flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-line p-3 sm:h-36 sm:w-36 sm:p-4"
            style={{ color: s.color || undefined }}
          >
            <div key={name} className="anim-pop-in h-full w-full" dangerouslySetInnerHTML={{ __html: preview }} />
          </div>
          {/* The export at real sizes, to judge padding and stroke. */}
          <div className="min-w-0" style={{ color: s.color || undefined }}>
            <div className="mb-1 text-xs text-muted sm:sr-only">{t("appActualSize")}</div>
            <div className="flex items-end gap-3 sm:justify-between sm:gap-0" title={t("appActualSize")}>
              {ACTUAL_SIZES.map((px) => (
                <div key={px} className="flex flex-col items-center gap-1">
                  <span className="flex h-8 items-end" dangerouslySetInnerHTML={{ __html: atSize(px) }} />
                  <span className="text-[10px] text-muted tabular-nums">{px}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid min-w-0 flex-1 grid-cols-2 content-start gap-x-3 gap-y-3 text-sm sm:grid-cols-4">
          <NumberField label={t("size")} unit="px" value={s.size} min={8} max={1024} onChange={(size) => onChange({ size })} />
          <NumberField label={t("appPadding")} unit="px" value={s.padding} min={0} max={Math.floor(s.size / 2) - 1} onChange={(padding) => onChange({ padding })} />
          <NumberField label={t("appRotate")} unit="°" value={s.rotate} min={-360} max={360} step={15} onChange={(rotate) => onChange({ rotate })} />
          <Field label={t("appFlip")}>
            <div className="flex gap-1">
              <Toggle label={t("appFlipX")} on={s.flipX} onClick={() => onChange({ flipX: !s.flipX })}>
                <FlipIcon />
              </Toggle>
              <Toggle label={t("appFlipY")} on={s.flipY} onClick={() => onChange({ flipY: !s.flipY })}>
                <FlipIcon vertical />
              </Toggle>
            </div>
          </Field>

          <Field label={t("appColors")}>
            <div className="flex items-center gap-1.5">
              <ColorInput label={t("iconColor")} value={s.color} fallback="#14201b" onChange={(color) => onChange({ color })} />
              {duo && <ColorInput label={t("secondary")} value={s.secondaryColor} fallback="#10b981" onChange={(secondaryColor) => onChange({ secondaryColor })} />}
              {(s.color || s.secondaryColor) && (
                <button className="text-xs text-muted underline-offset-2 hover:underline" onClick={() => onChange({ color: "", secondaryColor: "" })}>
                  {t("reset")}
                </button>
              )}
            </div>
          </Field>
          <Field label={t("appBg")}>
            <div className="flex items-center gap-1.5">
              <ColorInput label={t("appBg")} value={s.bg} fallback="#ffffff" onChange={(bg) => onChange({ bg })} />
              {s.bg ? (
                <button className="text-xs text-muted underline-offset-2 hover:underline" onClick={() => onChange({ bg: "" })}>
                  {t("reset")}
                </button>
              ) : (
                <span className="text-xs text-muted">{t("appTransparent")}</span>
              )}
            </div>
          </Field>
          {stroke ? (
            <Field label={t("stroke")} wide>
              <Segmented
                size="sm"
                label={t("stroke")}
                value={String(s.strokeWidth ?? 1.5)}
                options={STROKES.map((w) => ({ value: String(w), label: w }))}
                onChange={(v) => onChange({ strokeWidth: Number(v) === 1.5 ? null : Number(v) })}
              />
            </Field>
          ) : null}

        </div>
      </div>

      {/* Export stays visible while the controls above scroll on small screens. */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2.5">
        <Segmented
          size="sm"
          label={t("appFormat")}
          value={s.format}
          options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABEL[f] }))}
          onChange={(format) => onChange({ format })}
        />
        <div className="flex min-w-40 flex-1 items-center gap-1.5">
          <button onClick={onCopy} className="press flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent px-3 font-medium text-on-accent">
            <CopyIcon className="h-4 w-4" />
            {t("copy")} {FORMAT_LABEL[s.format]}
          </button>
          <IconButton label={t("appDownload")} onClick={onDownload} bordered>
            <DownloadIcon className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
    </section>
  );
}

/* ---------- Shortcuts dialog ---------- */

function ShortcutsDialog({ mod, onClose }: { mod: string; onClose: () => void }) {
  const { t } = useT();
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    return () => prev?.focus?.();
  }, []);
  const rows: [string[], string][] = [
    [[`${mod} F`, "/"], t("appKeySearch")],
    [["←", "→", "↑", "↓"], t("appKeyMove")],
    [[`${mod} C`], t("appKeyCopy")],
    [["C"], t("appKeyCollect")],
    [["F"], t("appKeyFavorite")],
    [["+", "−"], t("appKeyZoom")],
    [["Esc"], t("appKeyClose")],
    [["?"], t("appKeyHelp")],
  ];
  return (
    <div className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-shortcuts-title"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "?") {
            e.preventDefault();
            onClose();
          } else if (e.key === "Tab") {
            e.preventDefault(); // the close button is the only control: keep focus on it
          }
        }}
        className="anim-pop-in w-full max-w-sm rounded-2xl border border-line bg-surface shadow-[var(--shadow-float)]"
      >
        <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-4">
          <h2 id="app-shortcuts-title" className="font-medium">
            {t("appShortcuts")}
          </h2>
          <button
            ref={closeBtn}
            onClick={onClose}
            aria-label={t("close")}
            className="press flex h-8 w-8 items-center justify-center rounded-lg text-muted outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <dl className="space-y-2 p-4 text-sm">
          {rows.map(([combo, label]) => (
            <div key={label} className="flex items-center justify-between gap-4">
              <dt className="text-muted">{label}</dt>
              <dd className="flex shrink-0 gap-1">
                {combo.map((k) => (
                  <kbd key={k} className="min-w-6 rounded-md border border-line bg-background px-1.5 py-0.5 text-center font-mono text-xs">
                    {k}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-line px-4 py-3 text-xs text-muted">{t("appKeyDouble")}</p>
      </div>
    </div>
  );
}

/* ---------- Small pieces ---------- */

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mt-4 mb-1.5 px-2 text-xs font-medium tracking-wide text-muted uppercase">{children}</h2>;
}

function SourceButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors ${
        active ? "bg-foreground text-background" : "text-muted hover:bg-background hover:text-foreground"
      }`}
    >
      <span className="truncate">{label}</span>
      <span className={`text-xs tabular-nums ${active ? "opacity-70" : ""}`}>{count}</span>
    </button>
  );
}

/** A tiny circle showing how each style looks. */
function StyleSwatch({ style }: { style: string }) {
  const fill = style === "fill" ? "currentColor" : style === "outline-duo" ? "color-mix(in oklab, currentColor 30%, transparent)" : "none";
  return (
    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" aria-hidden>
      {style === "glyph-duo" ? (
        <>
          <circle cx="7" cy="7" r="6" fill="currentColor" opacity="0.35" />
          <path d="M7 1a6 6 0 0 1 0 12z" fill="currentColor" />
        </>
      ) : (
        <circle cx="7" cy="7" r="5.5" fill={fill} stroke="currentColor" strokeWidth="1.2" />
      )}
    </svg>
  );
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <div className="mb-1 text-xs text-muted">{label}</div>
      {children}
    </div>
  );
}

function NumberField({
  label,
  unit,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label}>
      <label className="flex h-8 items-center rounded-lg border border-line bg-background pr-2 focus-within:border-accent">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          aria-label={label}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v)));
          }}
          className="h-full w-full min-w-0 bg-transparent px-2 tabular-nums outline-none"
        />
        <span className="text-xs text-muted">{unit}</span>
      </label>
    </Field>
  );
}

function ColorInput({ label, value, fallback, onChange }: { label: string; value: string; fallback: string; onChange: (v: string) => void }) {
  return (
    <label className={`relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-line ${value ? "" : "checker"}`} title={label}>
      <span className="sr-only">{label}</span>
      {value && <span className="absolute inset-0" style={{ background: value }} />}
      <input type="color" value={value || fallback} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
    </label>
  );
}

function Toggle({ label, on, onClick, children }: { label: string; on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      className={`press flex h-8 w-8 items-center justify-center rounded-lg border ${on ? "border-accent bg-accent text-on-accent" : "border-line bg-background text-muted hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

function IconButton({
  label,
  onClick,
  children,
  disabled,
  bordered,
  tall,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  bordered?: boolean;
  /** 36px, to line up with the header controls. */
  tall?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`press flex shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground disabled:opacity-40 ${
        tall ? "h-9 w-9" : "h-8 w-8"
      } ${bordered ? `border border-line ${tall ? "bg-surface" : "bg-background"}` : ""}`}
    >
      {children}
    </button>
  );
}

function Empty({ title, body, action }: { title: string; body: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="anim-rise-in mx-auto flex max-w-sm flex-col items-center py-24 text-center">
      <SearchIcon className="h-6 w-6 text-muted" />
      <p className="mt-3 font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
      {action && (
        <button onClick={action.onClick} className="press mt-4 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm hover:border-accent">
          {action.label}
        </button>
      )}
    </div>
  );
}

const ui = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-4 w-4",
};
const PlusIcon = () => (
  <svg {...ui} className="h-3.5 w-3.5">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const SidebarIcon = () => (
  <svg {...ui}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <path d="M9.5 4.5v15" />
  </svg>
);
const ResetIcon = () => (
  <svg {...ui}>
    <path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5" />
  </svg>
);
const FlipIcon = ({ vertical }: { vertical?: boolean }) => (
  <svg {...ui} style={vertical ? { transform: "rotate(90deg)" } : undefined}>
    <path d="M12 3v18M8.5 7 4 17h4.5zM15.5 7 20 17h-4.5z" />
  </svg>
);
const KeyboardIcon = () => (
  <svg {...ui}>
    <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
    <path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14h8" />
  </svg>
);
