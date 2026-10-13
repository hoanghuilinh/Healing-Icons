"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { rankIcons } from "@/lib/search";
import { categoryLabel, loadStyle, titleCase, useIconData, type IconRow } from "@/lib/useIconData";
import { createZip } from "@/lib/zip";
import {
  CheckIcon,
  ChevronIcon,
  CloseIcon,
  CopyIcon,
  copyText,
  DownloadIcon,
  SearchIcon,
  Segmented,
  Spinner,
  toast,
} from "@/components/ui";

const PKG = "healing-icons";
const PAGE = 240;

type Props = {
  total: number;
  styles: string[];
  categories: { name: string; count: number }[];
};

const componentName = (name: string) => {
  const pascal = name
    .split("-")
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join("");
  return /^\d/.test(pascal) ? `Icon${pascal}` : `${pascal}Icon`;
};

const withSize = (svg: string, size: number) => svg.replace("<svg ", `<svg width="${size}" height="${size}" `);

function saveBlob(fileName: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const download = (name: string, svg: string) => saveBlob(`${name}.svg`, new Blob([svg], { type: "image/svg+xml" }));

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return {
    copied,
    copy: async (key: string, text: string, message: string) => {
      if (!(await copyText(text))) return;
      setCopied(key);
      toast(message);
    },
  };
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

  const filtered = useMemo(() => {
    if (!rows) return [];
    const inCategory = category ? rows.filter((r) => r[1] === category) : rows;
    return rankIcons(inCategory, deferredQuery, ([name, cat, , tags]) => ({ name, category: cat, tags }));
  }, [rows, category, deferredQuery]);

  // Render in pages; reset to the first page whenever the filters change.
  const filterKey = `${style}|${category}|${deferredQuery}`;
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

  const selectedRow = selected && rows ? rows.find((r) => r[0] === selected) : undefined;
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
        toast(`Downloaded ${files.length.toLocaleString("en")} SVG files`);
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
    if (c && categories.some((x) => x.name === c)) setCategory(c);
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
    if (category) p.set("category", category);
    if (selected) p.set("icon", selected);
    const search = p.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [urlLoaded, query, style, category, selected, styles]);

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

  const clearFilters = () => {
    setQuery("");
    setCategory("");
    searchInput.current?.focus();
  };

  return (
    <div className="lg:grid lg:grid-cols-[208px_1fr] lg:gap-8">
      <aside className="hidden lg:block">
        <nav className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto pr-1 pb-4 text-sm" aria-label="Categories">
          <CategoryButton active={!category} onClick={() => setCategory("")} label="All icons" count={total} />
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
                aria-label="Search icons"
                aria-keyshortcuts="/"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${total.toLocaleString("en")} icons by name or tag…`}
                className="h-11 w-full rounded-xl border border-line bg-surface pr-11 pl-10 text-base shadow-sm transition-[border-color,box-shadow] duration-200 outline-none focus:border-accent focus:ring-4 focus:ring-accent/15"
              />
              {query ? (
                <button
                  onClick={() => {
                    setQuery("");
                    searchInput.current?.focus();
                  }}
                  aria-label="Clear search"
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
                label="Style"
                value={style}
                onChange={setStyle}
                options={styles.map((s) => ({ value: s, label: titleCase(s) }))}
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 min-w-40 flex-1 rounded-lg border border-line bg-surface px-2 text-sm sm:flex-none lg:hidden"
                aria-label="Category"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {categoryLabel(c.name)} ({c.count})
                  </option>
                ))}
              </select>
              <label className="hidden items-center gap-2 text-sm text-muted sm:flex">
                Size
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
                Color
                <span
                  className="relative h-7 w-7 overflow-hidden rounded-full border border-line shadow-sm transition-transform hover:scale-110"
                  style={{
                    background:
                      color || "conic-gradient(from 90deg, #f43f5e, #f59e0b, #22c55e, #06b6d4, #6366f1, #d946ef, #f43f5e)",
                  }}
                >
                  <input
                    type="color"
                    aria-label="Icon color"
                    value={color || "#10b981"}
                    onChange={(e) => setColor(e.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </span>
                {color && (
                  <button onClick={() => setColor("")} className="press anim-fade-in text-xs underline hover:text-foreground">
                    reset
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
                {selecting ? "Done" : "Select"}
              </button>
            </div>
          </div>
        </div>

        {!rows ? (
          <SkeletonGrid />
        ) : filtered.length === 0 ? (
          <div className="anim-rise-in flex flex-col items-center py-24 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-muted">
              <SearchIcon className="h-6 w-6" />
            </span>
            <p className="mt-4 font-medium">No icons match &ldquo;{query}&rdquo;</p>
            <p className="mt-1 text-sm text-muted">
              Try another word{category ? `, or search all categories instead of ${categoryLabel(category)}` : ""}.
            </p>
            <button
              onClick={clearFilters}
              className="press mt-5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <p className="pt-4 text-sm text-muted">
              <span className="font-medium text-foreground tabular-nums">{filtered.length.toLocaleString("en")}</span> icons
              {category && <> in {categoryLabel(category)}</>}
              {deferredQuery && <> for &ldquo;{deferredQuery}&rdquo;</>}
            </p>
            <ul
              key={filterKey}
              className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 py-4"
              style={color ? { color } : undefined}
            >
              {visible.map(([name, , svg], i) => {
                const isPicked = picked.has(name);
                return (
                  <li key={name} className="icon-cell" style={{ animationDelay: `${Math.min(i % PAGE, 28) * 12}ms` }}>
                    <button
                      onClick={() => (selecting ? togglePick(name) : setSelected(name))}
                      aria-pressed={selecting ? isPicked : undefined}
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
                    </button>
                  </li>
                );
              })}
            </ul>
            {visibleCount < filtered.length && <div ref={sentinel} className="h-10" />}
          </>
        )}
        {selecting && <div className="h-36" />}
      </div>

      {selecting && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-4">
          <div className="anim-bar-in pointer-events-auto flex w-full max-w-xl flex-wrap items-center gap-x-3 gap-y-2.5 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur-md">
            <span className="text-sm font-medium">
              <span key={picked.size} className="anim-bump inline-block tabular-nums">
                {picked.size.toLocaleString("en")}
              </span>{" "}
              selected
            </span>
            <button
              onClick={toggleAllFiltered}
              disabled={filtered.length === 0}
              className="press text-sm text-muted underline-offset-2 hover:text-foreground hover:underline disabled:opacity-40"
            >
              {allFilteredPicked ? "Deselect results" : `Select all ${filtered.length.toLocaleString("en")}`}
            </button>
            {picked.size > 0 && (
              <button
                onClick={() => setPicked(new Set())}
                className="press anim-fade-in text-sm text-muted underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear
              </button>
            )}
            <button
              onClick={downloadZip}
              disabled={picked.size === 0 || chosenStyles.length === 0 || zipState === "busy"}
              className="press ml-auto flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent shadow-sm hover:bg-accent-strong disabled:opacity-40"
            >
              {zipState === "busy" ? <Spinner className="h-4 w-4" /> : <DownloadIcon className="h-4 w-4" />}
              {zipState === "busy" ? "Preparing…" : "Download ZIP"}
            </button>
            <div className="flex w-full flex-wrap items-center gap-1.5 text-xs" role="group" aria-label="Styles in ZIP">
              <span className="mr-1 text-muted">Styles:</span>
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
                  All
                </button>
              )}
              {zipState === "error" && <span className="text-danger">Couldn&apos;t load icon data. Try again.</span>}
            </div>
          </div>
        </div>
      )}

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
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div aria-busy="true" aria-label="Loading icons">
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

const PREVIEW_SIZES = [16, 24, 32, 48];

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
}) {
  const [name, category, svg, tags] = row;
  const component = componentName(name);
  const [framework, setFramework] = useState<"react" | "vue">("react");
  const vue = framework === "vue";
  const entry = vue ? `@healing-icons/vue/${style}` : `@healing-icons/react/${style}`;
  const usage = vue ? `<${component} :size="24" />` : `<${component} size={24} />`;
  const { copied, copy } = useCopy();

  // Play the exit animation before unmounting.
  const [closing, setClosing] = useState(false);
  const requestClose = () => {
    if (closing) return;
    setClosing(true);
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

  const actions = [
    { key: "svg", label: "Copy SVG", icon: CopyIcon, run: () => copy("svg", svg, "SVG copied") },
    {
      key: "jsx",
      label: vue ? "Copy tag" : "Copy JSX",
      icon: CopyIcon,
      run: () => copy("jsx", `<${component} />`, vue ? "Tag copied" : "JSX copied"),
    },
    {
      key: "import",
      label: "Copy import",
      icon: CopyIcon,
      run: () => copy("import", `import { ${component} } from "${entry}";`, "Import copied"),
    },
    {
      key: "dl",
      label: "Download",
      icon: DownloadIcon,
      run: () => {
        download(name, svg);
        toast(`${name}.svg downloaded`);
      },
    },
  ];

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
        <div className="flex items-start justify-between gap-4">
          <div key={name} className="anim-fade-in min-w-0">
            <h2 className="truncate text-lg font-semibold">{name}</h2>
            <p className="text-sm text-muted">
              {categoryLabel(category)} · <span className="font-mono">{component}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button onClick={onPrev} disabled={!onPrev} className={navButton} aria-label="Previous icon" title="Previous (←)">
              <ChevronIcon dir="left" className="h-4 w-4" />
            </button>
            <button onClick={onNext} disabled={!onNext} className={navButton} aria-label="Next icon" title="Next (→)">
              <ChevronIcon dir="right" className="h-4 w-4" />
            </button>
            <button onClick={requestClose} className={navButton} aria-label="Close" title="Close (Esc)">
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div className="inline-flex">
            <Segmented
              size="sm"
              label="Style"
              value={style}
              onChange={onStyle}
              options={styles.map((s) => ({ value: s, label: titleCase(s) }))}
            />
          </div>
        </div>

        <div className="my-4 overflow-hidden rounded-xl border border-line bg-background" style={color ? { color } : undefined}>
          <div
            className="flex h-40 items-center justify-center"
            style={{ backgroundImage: "radial-gradient(circle, var(--line) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
          >
            <span key={`${name}-${style}`} className="anim-check" dangerouslySetInnerHTML={{ __html: withSize(svg, 96) }} />
          </div>
          <div className="flex items-end justify-center gap-6 border-t border-line bg-surface/60 px-4 py-2.5">
            {PREVIEW_SIZES.map((s) => (
              <span key={s} className="flex flex-col items-center gap-1" title={`${s}px`}>
                <span key={`${name}-${style}`} className="anim-fade-in" dangerouslySetInnerHTML={{ __html: withSize(svg, s) }} />
                <span className="text-[10px] text-muted tabular-nums">{s}px</span>
              </span>
            ))}
          </div>
        </div>
        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5" aria-label="Tags">
            {tags.map((t) => (
              <button
                key={t}
                onClick={() => onTag(t)}
                className="press rounded-full border border-transparent bg-background px-2.5 py-0.5 text-xs text-muted hover:border-accent/40 hover:text-accent"
                title={`Search "${t}"`}
              >
                #{t}
              </button>
            ))}
          </div>
        )}
        <div className="mb-2 flex items-center justify-between">
          <Segmented
            size="sm"
            label="Framework"
            value={framework}
            onChange={setFramework}
            options={[
              { value: "react", label: "React" },
              { value: "vue", label: "Vue" },
            ]}
          />
        </div>
        <pre key={framework} className="anim-fade-in overflow-x-auto rounded-lg bg-background p-3 font-mono text-xs leading-relaxed">
          {`import { ${component} } from "${entry}";\n\n${usage}`}
        </pre>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {actions.map((a) => {
            const done = copied === a.key;
            const Icon = done ? CheckIcon : a.icon;
            return (
              <button
                key={a.key}
                onClick={a.run}
                className={`press flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[13px] font-medium whitespace-nowrap ${
                  done ? "border-accent bg-accent text-on-accent" : "border-line hover:border-accent hover:text-accent"
                }`}
              >
                <Icon className={`h-4 w-4 ${done ? "anim-check" : ""}`} />
                {done ? "Copied" : a.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
