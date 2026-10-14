"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { rankIcons, searchTerms } from "@/lib/search";
import { categoryLabel, titleCase } from "@/lib/labels";
import { loadStyle, searchable, useIconData, type IconRow } from "@/lib/useIconData";
import { addFavorites, clearRecent, useSavedIcons } from "@/lib/saved-icons";
import { createZip } from "@/lib/zip";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSprite } from "healing-icons/sprite";
import { IconDetails } from "@/components/IconDetails";
import { CheckIcon, ChevronIcon, CloseIcon, DownloadIcon, SearchIcon, Segmented, Spinner, StarIcon, copyText, toast } from "@/components/ui";
import { componentName, PACKAGES } from "@/lib/packages";
import { CommandPalette, type Command } from "@/components/CommandPalette";
import { useT } from "@/components/I18nProvider";
import { docsPath } from "@/lib/i18n";

const PKG = "healing-icons";
const PAGE = 240;
/** Offered when a search finds nothing. */
const POPULAR = ["arrow", "user", "home", "settings", "heart", "search", "calendar", "chart"];
const SAVED_LABEL_KEYS ={ ":favorites": "inFavorites", ":recent": "inRecent", ":set": "inShared" } as const;

type Props = {
  total: number;
  styles: string[];
  categories: { name: string; count: number }[];
};

const withSize = (svg: string, size: number) => svg.replace("<svg ", `<svg width="${size}" height="${size}" `);

function saveBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function IconBrowser({ total, styles, categories }: Props) {
  const [style, setStyle] = useState(styles[0]);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [size, setSize] = useState(24);
  const [color, setColor] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const deferredQuery = useDeferredValue(query);
  const rows = useIconData(style);
  const { t, lang } = useT();
  const router = useRouter();
  const whereLabel = (c: string) => (c in SAVED_LABEL_KEYS ? t(SAVED_LABEL_KEYS[c as keyof typeof SAVED_LABEL_KEYS]) : categoryLabel(c));

  // Saved lists (this browser) and a shared collection from ?set=a,b,c.
  // They are "virtual categories": ":favorites", ":recent", ":set".
  const favorites = useSavedIcons("favorites");
  const recent = useSavedIcons("recent");
  const [sharedSet, setSharedSet] = useState<string[]>([]);
  const savedList = category === ":favorites" ? favorites : category === ":recent" ? recent : category === ":set" ? sharedSet : null;

  const rowsByName = useMemo(() => new Map((rows ?? []).map((r) => [r[0], r])), [rows]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const inCategory = savedList
      ? savedList.map((n) => rowsByName.get(n)).filter((r): r is IconRow => !!r)
      : category
        ? rows.filter((r) => r[1] === category)
        : rows;
    return rankIcons(inCategory, deferredQuery, searchable);
  }, [rows, rowsByName, savedList, category, deferredQuery]);

  // Matches the category filter hides, so a search never dead-ends inside one category.
  const elsewhere = useMemo(() => {
    if (!rows || !category || savedList || !searchTerms(deferredQuery).length) return [];
    const shown = new Set(filtered.map((r) => r[0]));
    return rankIcons(rows, deferredQuery, searchable).filter((r) => !shown.has(r[0]));
  }, [rows, category, savedList, deferredQuery, filtered]);

  // Nothing at all: suggest each word of a multi-word search on its own, with its count.
  const wordHints = useMemo(() => {
    const terms = searchTerms(deferredQuery);
    if (!rows || filtered.length || elsewhere.length || terms.length < 2) return [];
    return terms.map((term) => ({ term, n: rankIcons(rows, term, searchable).length })).filter((h) => h.n > 0);
  }, [rows, filtered.length, elsewhere.length, deferredQuery]);

  // Render in pages; reset to the first page whenever the filters change.
  const filterKey = `${style}|${category}|${deferredQuery}|${savedList?.length ?? ""}`;
  const [page, setPage] = useState({ key: filterKey, count: PAGE });
  const visibleCount = page.key === filterKey ? page.count : PAGE;
  const visible = filtered.slice(0, visibleCount);

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setPage({ key: filterKey, count: visibleCount + PAGE }),
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filterKey, visibleCount]);

  const selectedRow = selected ? rowsByName.get(selected) : undefined;

  // The dialog compares all styles: load the other styles' data once it opens.
  const [otherStyles, setOtherStyles] = useState<Record<string, Map<string, string>>>({});
  useEffect(() => {
    if (!selected) return;
    for (const s of styles) {
      if (s === style || otherStyles[s]) continue;
      loadStyle(s)
        .then((data) => setOtherStyles((prev) => ({ ...prev, [s]: new Map(data.map((r) => [r[0], r[2]])) })))
        .catch(() => {});
    }
  }, [selected, style, styles, otherStyles]);
  const selectedIndex = selected ? filtered.findIndex((r) => r[0] === selected) : -1;
  const neighbour = (step: number) => {
    const row = selectedIndex >= 0 ? filtered[selectedIndex + step] : undefined;
    return row ? () => setSelected(row[0]) : undefined;
  };

  const togglePick = (name: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  // Styles to put in the ZIP; null = just the style being viewed.
  const [zipStyles, setZipStyles] = useState<string[] | null>(null);
  const chosenStyles = zipStyles ?? [style];
  const toggleZipStyle = (s: string) =>
    setZipStyles(chosenStyles.includes(s) ? chosenStyles.filter((x) => x !== s) : [...chosenStyles, s]);
  const [zipState, setZipState] = useState<"idle" | "busy" | "error">("idle");

  const stopSelecting = () => {
    setSelecting(false);
    setPicked(new Set());
    setZipStyles(null);
    setZipState("idle");
  };

  const allFilteredPicked = filtered.length > 0 && filtered.every(([name]) => picked.has(name));

  const toggleAllFiltered = () =>
    setPicked((prev) => {
      const next = new Set(prev);
      for (const [name] of filtered) {
        if (allFilteredPicked) next.delete(name);
        else next.add(name);
      }
      return next;
    });

  // Zips the picked icons in the chosen styles (icons missing from a style are skipped).
  // One style: healing-icons-<style>/<name>.svg; several: healing-icons/<style>/<name>.svg.
  const downloadZip = async () => {
    const zipped = styles.filter((s) => chosenStyles.includes(s));
    if (!zipped.length) return;
    setZipState("busy");
    try {
      const data = await Promise.all(zipped.map(loadStyle));
      const single = zipped.length === 1;
      const files = zipped.flatMap((s, i) => {
        const folder = single ? `${PKG}-${s}` : `${PKG}/${s}`;
        return data[i]
          .filter(([name]) => picked.has(name))
          .map(([name, , svg]) => ({ path: `${folder}/${name}.svg`, content: svg }));
      });
      if (files.length) {
        saveBlob(single ? `${PKG}-${zipped[0]}.zip` : `${PKG}.zip`, createZip(files));
        toast(t("downloadedSvgs", { n: files.length }));
      }
      setZipState("idle");
    } catch {
      setZipState("error");
    }
  };

  // SVG sprite of the picked icons: <symbol id="<name>"> for one style, id="<style>-<name>" for several.
  const downloadSprite = async () => {
    const chosen = styles.filter((s) => chosenStyles.includes(s));
    if (!chosen.length) return;
    setZipState("busy");
    try {
      const data = await Promise.all(chosen.map(loadStyle));
      const single = chosen.length === 1;
      const entries = chosen.flatMap((s, i) =>
        data[i].filter(([name]) => picked.has(name)).map(([name, , svg]): [string, string] => [single ? name : `${s}-${name}`, svg]),
      );
      if (entries.length) {
        saveBlob(single ? `${PKG}-${chosen[0]}-sprite.svg` : `${PKG}-sprite.svg`, new Blob([createSprite(entries)], { type: "image/svg+xml" }));
        toast(t("downloadedSprite", { n: entries.length }));
      }
      setZipState("idle");
    } catch {
      setZipState("error");
    }
  };

  // Shareable URLs: ?q=&style=&category=&icon=. The page is prerendered, so the URL is read after mount.
  const [urlLoaded, setUrlLoaded] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const s = p.get("style");
    const c = p.get("category");
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the URL */
    if (s && styles.includes(s)) setStyle(s);
    if (c && (c === ":favorites" || c === ":recent" || categories.some((x) => x.name === c))) setCategory(c);
    const set = p.get("set");
    if (set) {
      setSharedSet(set.split(",").filter((n) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)).slice(0, 500));
      setCategory(":set");
    }
    setQuery(p.get("q") ?? "");
    setSelected(p.get("icon"));
    setUrlLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [styles, categories]);

  useEffect(() => {
    if (!urlLoaded) return;
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (style !== styles[0]) p.set("style", style);
    if (category === ":set") p.set("set", sharedSet.join(","));
    else if (category && !category.startsWith(":")) p.set("category", category);
    if (selected) p.set("icon", selected);
    const search = p.toString().replace(/%2C/g, ","); // keep ?set=a,b,c readable
    const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [urlLoaded, query, style, category, selected, styles, sharedSet]);

  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // "/" focuses search unless the user is typing somewhere already.
      const t = e.target as HTMLElement;
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !t.closest("input, textarea, select, [contenteditable]")) {
        e.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Arrow keys move between grid items (one tab stop for the whole grid).
  const [gridFocusState, setGridFocusState] = useState({ key: "", index: 0 });
  const gridFocus = gridFocusState.key === filterKey ? gridFocusState.index : 0;
  const setGridFocus = (index: number) => setGridFocusState({ key: filterKey, index });
  const onGridKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const from = Number((e.target as HTMLElement).closest("[data-index]")?.getAttribute("data-index"));
    if (Number.isNaN(from)) return;
    const columns = getComputedStyle(e.currentTarget).gridTemplateColumns.split(" ").length;
    const last = visible.length - 1;
    const to =
      e.key === "ArrowRight" ? from + 1
      : e.key === "ArrowLeft" ? from - 1
      : e.key === "ArrowDown" ? from + columns
      : e.key === "ArrowUp" ? from - columns
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (to === null) return;
    e.preventDefault();
    const target = Math.max(0, Math.min(last, to));
    e.currentTarget.querySelector<HTMLElement>(`[data-index="${target}"]`)?.focus();
  };

  const commands = useMemo<Command[]>(
    () => [
      { id: "all", label: t("cmdShowAll"), run: () => (setCategory(""), setQuery("")) },
      { id: "fav", label: t("cmdFavorites"), hint: `${favorites.length}`, run: () => setCategory(":favorites") },
      { id: "recent", label: t("cmdRecent"), hint: `${recent.length}`, run: () => setCategory(":recent") },
      ...styles.map((s) => ({ id: `style:${s}`, label: t("cmdStyle", { style: titleCase(s) }), run: () => setStyle(s) })),
      { id: "select", label: t("cmdSelect"), run: () => setSelecting(true) },
      { id: "search", label: t("cmdFocusSearch"), hint: "/", run: () => searchInput.current?.focus() },
      {
        id: "install",
        label: t("cmdCopyInstall"),
        run: async () => {
          if (await copyText(`npm install ${PACKAGES.react}`)) toast(t("installCopied"));
        },
      },
      { id: "usage", label: t("cmdUsage"), run: () => document.getElementById("usage")?.scrollIntoView({ behavior: "smooth" }) },
      { id: "docs", label: t("cmdDocs"), run: () => router.push(docsPath(lang)) },
    ],
    [favorites.length, recent.length, styles, t, router, lang],
  );

  const clearFilters = () => {
    setQuery("");
    setCategory("");
    searchInput.current?.focus();
  };

  return (
    <div className="lg:grid lg:grid-cols-[208px_1fr] lg:gap-8">
      <aside className="hidden lg:block">
        <nav className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto pr-1 pb-4 text-sm" aria-label={t("categories")}>
          <CategoryButton active={!category} onClick={() => setCategory("")} label={t("allIcons")} count={total} />
          <CategoryButton active={category === ":favorites"} onClick={() => setCategory(":favorites")} label={t("favorites")} count={favorites.length} />
          <CategoryButton active={category === ":recent"} onClick={() => setCategory(":recent")} label={t("recent")} count={recent.length} />
          {sharedSet.length > 0 && (
            <CategoryButton active={category === ":set"} onClick={() => setCategory(":set")} label={t("shared")} count={sharedSet.length} />
          )}
          <div className="my-2 h-px bg-line" />
          {categories.map((c) => (
            <CategoryButton
              key={c.name}
              active={category === c.name}
              onClick={() => setCategory(c.name)}
              label={categoryLabel(c.name)}
              count={c.count}
            />
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-background/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <div className="flex flex-col gap-3">
            <div className="group relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent" />
              <input
                ref={searchInput}
                type="search"
                aria-label={t("searchLabel")}
                aria-keyshortcuts="/"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder", { n: total })}
                className="h-11 w-full rounded-xl border border-line bg-surface pr-11 pl-10 text-base shadow-sm transition-[border-color,box-shadow] duration-200 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
              {query ? (
                <button
                  onClick={() => {
                    setQuery("");
                    searchInput.current?.focus();
                  }}
                  aria-label={t("clearSearch")}
                  className="press anim-fade-in absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-line bg-background px-1.5 py-0.5 font-mono text-xs text-muted transition-opacity group-focus-within:opacity-0 sm:block">
                  /
                </kbd>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              <Segmented
                label={t("style")}
                value={style}
                onChange={setStyle}
                options={styles.map((s) => ({ value: s, label: titleCase(s) }))}
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 min-w-40 flex-1 rounded-lg border border-line bg-surface px-2 text-sm sm:flex-none lg:hidden"
                aria-label={t("categories")}
              >
                <option value="">{t("allCategories")}</option>
                <option value=":favorites">
                  {t("favorites")} ({favorites.length})
                </option>
                <option value=":recent">
                  {t("recent")} ({recent.length})
                </option>
                {sharedSet.length > 0 && (
                  <option value=":set">
                    {t("shared")} ({sharedSet.length})
                  </option>
                )}
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {categoryLabel(c.name)} ({c.count})
                  </option>
                ))}
              </select>
              <label className="hidden items-center gap-2 text-sm text-muted sm:flex">
                {t("size")}
                <input
                  type="range"
                  min={16}
                  max={48}
                  step={2}
                  value={size}
                  onChange={(e) => setSize(+e.target.value)}
                  className="w-24 accent-accent"
                />
                <span className="w-6 tabular-nums text-foreground">{size}</span>
              </label>
              <label className="hidden items-center gap-2 text-sm text-muted sm:flex">
                {t("color")}
                <span
                  className="relative h-7 w-7 overflow-hidden rounded-full border border-line shadow-sm transition-transform hover:scale-110"
                  style={{
                    background:
                      color || "conic-gradient(from 90deg, #f43f5e, #f59e0b, #22c55e, #06b6d4, #6366f1, #d946ef, #f43f5e)",
                  }}
                >
                  <input
                    type="color"
                    aria-label={t("iconColor")}
                    value={color || "#10b981"}
                    onChange={(e) => setColor(e.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </span>
                {color && (
                  <button onClick={() => setColor("")} className="press anim-fade-in text-xs underline hover:text-foreground">
                    {t("reset")}
                  </button>
                )}
              </label>
              <button
                onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
                aria-pressed={selecting}
                className={`press flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium sm:ml-auto ${
                  selecting ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-muted hover:text-foreground"
                }`}
              >
                {selecting && <CheckIcon className="anim-check h-4 w-4" />}
                {selecting ? t("done") : t("select")}
              </button>
            </div>
          </div>
        </div>

        {!rows ? (
          <SkeletonGrid />
        ) : savedList && savedList.length === 0 ? (
          <div className="anim-rise-in flex flex-col items-center py-24 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-muted">
              <StarIcon className="h-6 w-6" />
            </span>
            <p className="mt-4 font-medium">{category === ":favorites" ? t("noFavTitle") : t("noRecentTitle")}</p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              {category === ":favorites" ? t("noFavBody") : t("noRecentBody")}
            </p>
            <button
              onClick={() => setCategory("")}
              className="press mt-5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
            >
              {t("browseAll")}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="anim-rise-in flex flex-col items-center py-24 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-muted">
              <SearchIcon className="h-6 w-6" />
            </span>
            <p className="mt-4 font-medium">{t("noMatch", { q: query })}</p>
            <p className="mt-1 text-sm text-muted">
              {category ? t("tryAnotherIn", { where: whereLabel(category) }) : t("tryAnother")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {elsewhere.length > 0 && (
                <button
                  onClick={() => setCategory("")}
                  className="press rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:opacity-90"
                >
                  {t("showInAll", { n: elsewhere.length })}
                </button>
              )}
              <button
                onClick={clearFilters}
                className="press rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
              >
                {t("clearFilters")}
              </button>
            </div>
            {!elsewhere.length && (
              <div className="mt-6 flex max-w-md flex-wrap items-center justify-center gap-1.5 text-sm text-muted">
                <span>{wordHints.length ? t("tryOneWord") : t("popularSearches")}</span>
                {(wordHints.length ? wordHints : POPULAR.map((term) => ({ term, n: 0 }))).map(({ term, n }) => (
                  <button
                    key={term}
                    onClick={() => {
                      setQuery(term);
                      setCategory("");
                    }}
                    className="press rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs hover:border-accent/50 hover:text-accent"
                  >
                    {term}
                    {n > 0 && <span className="ml-1 tabular-nums opacity-70">{n}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-sm text-muted">
              <p role="status" aria-live="polite">
                <span className="font-medium text-foreground tabular-nums">{t("count", { n: filtered.length })}</span>
                {category && t("countIn", { where: whereLabel(category) })}
                {deferredQuery && t("countFor", { q: deferredQuery })}
              </p>
              {category === ":favorites" && (
                <button
                  onClick={async () => {
                    const url = `${window.location.origin}${window.location.pathname}?set=${favorites.join(",")}`;
                    if (await copyText(url)) toast(t("shareLinkCopied"));
                  }}
                  className="press ml-auto font-medium text-accent underline-offset-2 hover:underline"
                >
                  {t("copyShareLink")}
                </button>
              )}
              {category === ":set" && (
                <button
                  onClick={() => {
                    const known = sharedSet.filter((n) => rowsByName.has(n));
                    addFavorites(known);
                    toast(t("savedToFav", { n: known.length }));
                  }}
                  className="press ml-auto font-medium text-accent underline-offset-2 hover:underline"
                >
                  {t("saveAllFav")}
                </button>
              )}
              {category === ":recent" && (
                <button onClick={clearRecent} className="press ml-auto underline-offset-2 hover:text-foreground hover:underline">
                  {t("clear")}
                </button>
              )}
            </div>
            <ul
              key={filterKey}
              className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 py-4"
              style={color ? { color } : undefined}
              onKeyDown={onGridKey}
              aria-label={t("gridLabel")}
            >
              {visible.map(([name, , svg], i) => {
                const isPicked = picked.has(name);
                return (
                  <li key={name} className="icon-cell" style={{ animationDelay: `${Math.min(i % PAGE, 28) * 12}ms` }}>
                    {/* A real link (crawlable, opens in a new tab with Ctrl/⌘-click); a plain click opens the dialog. */}
                    <a
                      href={`/icons/${name}`}
                      data-index={i}
                      tabIndex={i === Math.min(gridFocus, visible.length - 1) ? 0 : -1}
                      onFocus={() => setGridFocus(i)}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                        e.preventDefault();
                        if (selecting) togglePick(name);
                        else setSelected(name);
                      }}
                      role={selecting ? "checkbox" : undefined}
                      aria-checked={selecting ? isPicked : undefined}
                      className={`icon-card group relative flex aspect-square w-full flex-col items-center justify-center gap-2.5 rounded-xl border bg-surface p-2 focus-visible:border-accent ${
                        isPicked ? "border-accent bg-accent/5 ring-2 ring-accent/25" : "border-transparent hover:border-line"
                      }`}
                      title={name}
                    >
                      {selecting && (
                        <span
                          aria-hidden
                          className={`anim-fade-in absolute top-1.5 right-1.5 flex h-[18px] w-[18px] items-center justify-center rounded-md border transition-colors ${
                            isPicked ? "border-accent bg-accent text-on-accent" : "border-line bg-background"
                          }`}
                        >
                          {isPicked && <CheckIcon className="anim-check h-3 w-3" />}
                        </span>
                      )}
                      <span
                        className="icon-glyph flex flex-1 items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: withSize(svg, size) }}
                      />
                      <span className="w-full truncate text-center text-[11px] text-muted transition-colors group-hover:text-foreground">
                        {name}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
            {visibleCount < filtered.length && <div ref={sentinel} className="h-10" />}
            {visibleCount >= filtered.length && elsewhere.length > 0 && (
              <section className="anim-rise-in mb-4 rounded-xl border border-dashed border-line p-4" aria-label={t("elsewhereTitle", { n: elsewhere.length })}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-medium">{t("elsewhereTitle", { n: elsewhere.length })}</h2>
                  <button onClick={() => setCategory("")} className="press text-sm font-medium text-accent underline-offset-2 hover:underline">
                    {t("searchAllCategories")}
                  </button>
                </div>
                <ul className="mt-3 flex flex-wrap gap-1.5" style={color ? { color } : undefined}>
                  {elsewhere.slice(0, 12).map(([name, cat, svg]) => (
                    <li key={name}>
                      <button
                        onClick={() => setSelected(name)}
                        title={`${name} · ${categoryLabel(cat)}`}
                        aria-label={`${name} (${categoryLabel(cat)})`}
                        className="icon-card flex h-11 w-11 items-center justify-center rounded-lg border border-transparent bg-surface hover:border-line"
                        dangerouslySetInnerHTML={{ __html: withSize(svg, 22) }}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
        {selecting && <div className="h-36" />}
      </div>

      {selecting && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-4">
          <div className="anim-bar-in pointer-events-auto flex w-full max-w-xl flex-wrap items-center gap-x-3 gap-y-2.5 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur-md">
            <span className="text-sm font-medium">
              <span key={picked.size} className="anim-bump inline-block tabular-nums">
                {picked.size.toLocaleString(lang === "vi" ? "vi-VN" : "en")}
              </span>{" "}
              {t("selected")}
            </span>
            <button
              onClick={toggleAllFiltered}
              disabled={filtered.length === 0}
              className="press text-sm text-muted underline-offset-2 hover:text-foreground hover:underline disabled:opacity-40"
            >
              {allFilteredPicked ? t("deselect") : t("selectAll", { n: filtered.length })}
            </button>
            {picked.size > 0 && (
              <button
                onClick={() => setPicked(new Set())}
                className="press anim-fade-in text-sm text-muted underline-offset-2 hover:text-foreground hover:underline"
              >
                {t("clear")}
              </button>
            )}
            <button
              onClick={downloadSprite}
              disabled={picked.size === 0 || chosenStyles.length === 0 || zipState === "busy"}
              title={t("downloadSpriteLabel")}
              aria-label={t("downloadSpriteLabel")}
              className="press ml-auto flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:border-accent hover:text-accent disabled:opacity-40"
            >
              <DownloadIcon className="h-4 w-4" />
              {t("downloadSprite")}
            </button>
            <button
              onClick={downloadZip}
              disabled={picked.size === 0 || chosenStyles.length === 0 || zipState === "busy"}
              className="press flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent shadow-sm hover:bg-accent-strong disabled:opacity-40"
            >
              {zipState === "busy" ? <Spinner className="h-4 w-4" /> : <DownloadIcon className="h-4 w-4" />}
              {zipState === "busy" ? t("preparing") : t("downloadZip")}
            </button>
            <div className="flex w-full flex-wrap items-center gap-1.5 text-xs" role="group" aria-label={t("zipStyles")}>
              <span className="mr-1 text-muted">{t("zipStyles")}</span>
              {styles.map((s) => {
                const on = chosenStyles.includes(s);
                return (
                  <button
                    key={s}
                    onClick={() => toggleZipStyle(s)}
                    aria-pressed={on}
                    className={`press flex items-center gap-1 rounded-md border px-2 py-0.5 ${
                      on ? "border-accent bg-accent/10 text-accent" : "border-line text-muted hover:text-foreground"
                    }`}
                  >
                    {on && <CheckIcon className="anim-check h-3 w-3" />}
                    {titleCase(s)}
                  </button>
                );
              })}
              {chosenStyles.length < styles.length && (
                <button
                  onClick={() => setZipStyles([...styles])}
                  className="press ml-1 text-muted underline-offset-2 hover:text-foreground hover:underline"
                >
                  {t("all")}
                </button>
              )}
              {zipState === "error" && <span className="text-danger">{t("zipError")}</span>}
            </div>
          </div>
        </div>
      )}

      <CommandPalette rows={rows} commands={commands} onOpenIcon={(n) => setSelected(n)} />

      {selectedRow && (
        <IconDialog
          row={selectedRow}
          style={style}
          styles={styles}
          color={color}
          onStyle={setStyle}
          onTag={(t) => {
            setQuery(t);
            setCategory("");
            setSelected(null);
          }}
          onPrev={neighbour(-1)}
          onNext={neighbour(1)}
          otherStyles={otherStyles}
          // Closing is delayed by the exit animation; if another icon was opened meanwhile (e.g. from Ctrl+K), keep it.
          onClose={() => setSelected((current) => (current === selectedRow[0] ? null : current))}
        />
      )}
    </div>
  );
}

function SkeletonGrid() {
  const { t } = useT();
  return (
    <div role="status" aria-busy="true" aria-label={t("loadingIcons")}>
      <div className="skeleton mt-5 h-4 w-24 rounded" />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 py-4">
        {Array.from({ length: 28 }, (_, i) => (
          <li key={i} className="flex aspect-square flex-col items-center justify-center gap-3 rounded-xl bg-surface p-2">
            <span className="skeleton h-6 w-6 rounded-md" style={{ animationDelay: `${(i % 7) * 80}ms` }} />
            <span className="skeleton h-2 w-14 rounded" style={{ animationDelay: `${(i % 7) * 80}ms` }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={`group relative flex w-full items-center justify-between rounded-lg py-1.5 pr-2.5 pl-3.5 text-left transition-colors duration-200 ${
        active ? "bg-surface font-medium text-foreground shadow-sm" : "text-muted hover:bg-surface/60 hover:text-foreground"
      }`}
    >
      <span
        aria-hidden
        className={`absolute top-1.5 bottom-1.5 left-1 w-[3px] rounded-full bg-accent transition-transform duration-300 ease-[var(--ease-out)] ${
          active ? "scale-y-100" : "scale-y-0"
        }`}
      />
      <span className="truncate">{label}</span>
      <span className={`text-xs tabular-nums ${active ? "text-accent" : "text-muted"}`}>{count}</span>
    </button>
  );
}

function IconDialog({
  row,
  style,
  styles,
  color,
  onStyle,
  onTag,
  onPrev,
  onNext,
  onClose,
  otherStyles,
}: {
  row: IconRow;
  style: string;
  styles: string[];
  color: string;
  onStyle: (s: string) => void;
  onTag: (tag: string) => void;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  /** Other styles' SVGs (style -> name -> svg), loaded while the dialog is open. */
  otherStyles: Record<string, Map<string, string>>;
}) {
  const [name, category, svg, tags] = row;

  const { t } = useT();

  // Play the exit animation before unmounting. Tied to the icon: the dialog stays mounted when another icon opens.
  const [closingName, setClosingName] = useState<string | null>(null);
  const closing = closingName === name;
  const requestClose = () => {
    if (closing) return;
    setClosingName(name);
    setTimeout(onClose, 180);
  };

  // Keyboard: Esc closes, ←/→ move between icons (unless typing).
  const handlers = useRef({ requestClose, onPrev, onNext });
  useEffect(() => {
    handlers.current = { requestClose, onPrev, onNext };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handlers.current.requestClose();
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") handlers.current.onPrev?.();
      if (e.key === "ArrowRight") handlers.current.onNext?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Lock page scroll while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Move focus into the dialog, keep Tab inside it, and give focus back on close.
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  // Another icon opened while the dialog was up (Ctrl+K): focus may be outside it. ←/→ keep focus where it is.
  useEffect(() => {
    if (dialog.current && !dialog.current.contains(document.activeElement)) dialog.current.focus();
  }, [name]);
  const trapTab = (e: ReactKeyboardEvent) => {
    if (e.key !== "Tab" || !dialog.current) return;
    const items = dialog.current.querySelectorAll<HTMLElement>("button:not(:disabled), [href], input, [tabindex]:not([tabindex='-1'])");
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  const navButton = "press flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground disabled:opacity-30";

  return (
    <div
      className={`fixed inset-0 z-20 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-center sm:p-4 ${
        closing ? "anim-fade-out" : "anim-fade-in"
      }`}
      onClick={requestClose}
    >
      <div
        ref={dialog}
        tabIndex={-1}
        onKeyDown={trapTab}
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className={`max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-6 shadow-[var(--shadow-float)] outline-none sm:rounded-2xl ${
          closing ? "anim-dialog-out" : "anim-dialog-in"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
        <div className="mb-4 flex items-start justify-between gap-4">
          <div key={name} className="anim-fade-in min-w-0">
            <h2 className="truncate text-lg font-semibold">{name}</h2>
            <p className="text-sm text-muted">
              {categoryLabel(category)} · <span className="font-mono">{componentName(name)}</span> ·{" "}
              <Link href={`/icons/${name}`} className="text-accent underline underline-offset-2">
                {t("openPage")}
              </Link>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button onClick={onPrev} disabled={!onPrev} className={navButton} aria-label={t("prevIcon")} title={`${t("prevIcon")} (←)`}>
              <ChevronIcon dir="left" className="h-4 w-4" />
            </button>
            <button onClick={onNext} disabled={!onNext} className={navButton} aria-label={t("nextIcon")} title={`${t("nextIcon")} (→)`}>
              <ChevronIcon dir="right" className="h-4 w-4" />
            </button>
            <button onClick={requestClose} className={navButton} aria-label={t("close")} title={`${t("close")} (Esc)`}>
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <IconDetails
          key={name}
          name={name}
          category={category}
          tags={tags}
          style={style}
          styles={styles}
          getSvg={(s: string) => (s === style ? svg : otherStyles[s]?.get(name))}
          onStyle={onStyle}
          initialColor={color}
          onTag={onTag}
        />
      </div>
    </div>
  );
}
