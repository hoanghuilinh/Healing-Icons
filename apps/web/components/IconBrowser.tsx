"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { rankIcons } from "@/lib/search";
import { loadStyle, titleCase, useIconData, type IconRow } from "@/lib/useIconData";
import { createZip } from "@/lib/zip";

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
    copy: async (key: string, text: string) => {
      await navigator.clipboard.writeText(text);
      setCopied(key);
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
      if (files.length) saveBlob(single ? `${PKG}-${zipped[0]}.zip` : `${PKG}.zip`, createZip(files));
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
      if (e.key === "Escape") setSelected(null);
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

  return (
    <div className="lg:grid lg:grid-cols-[200px_1fr] lg:gap-8">
      <aside className="hidden lg:block">
        <nav className="sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto pb-4 text-sm">
          <CategoryButton active={!category} onClick={() => setCategory("")} label="All icons" count={total} />
          {categories.map((c) => (
            <CategoryButton
              key={c.name}
              active={category === c.name}
              onClick={() => setCategory(c.name)}
              label={titleCase(c.name)}
              count={c.count}
            />
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <div className="flex flex-col gap-3">
            <input
              ref={searchInput}
              type="search"
              aria-keyshortcuts="/"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${total.toLocaleString("en")} icons by name or tag…`}
              className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="flex rounded-lg border border-line bg-surface p-0.5 text-sm" role="radiogroup" aria-label="Style">
                {styles.map((s) => (
                  <button
                    key={s}
                    role="radio"
                    aria-checked={style === s}
                    onClick={() => setStyle(s)}
                    className={`rounded-md px-2.5 py-1 ${style === s ? "bg-accent text-white" : "text-muted hover:text-foreground"}`}
                  >
                    {titleCase(s)}
                  </button>
                ))}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 rounded-lg border border-line bg-surface px-2 text-sm lg:hidden"
                aria-label="Category"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {titleCase(c.name)} ({c.count})
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm text-muted">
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
                <span className="w-6 tabular-nums">{size}</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-muted">
                Color
                <input
                  type="color"
                  value={color || "#1a1a1a"}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded border border-line bg-transparent"
                />
                {color && (
                  <button onClick={() => setColor("")} className="text-xs underline">
                    reset
                  </button>
                )}
              </label>
              <button
                onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
                aria-pressed={selecting}
                className={`h-9 rounded-lg border px-3 text-sm font-medium sm:ml-auto ${
                  selecting ? "border-accent bg-accent text-white" : "border-line bg-surface text-muted hover:text-foreground"
                }`}
              >
                {selecting ? "Done" : "Select"}
              </button>
            </div>
          </div>
        </div>

        {!rows ? (
          <p className="py-24 text-center text-muted">Loading icons…</p>
        ) : filtered.length === 0 ? (
          <p className="py-24 text-center text-muted">No icons match &ldquo;{query}&rdquo;.</p>
        ) : (
          <>
            <p className="pt-4 text-sm text-muted">{filtered.length.toLocaleString("en")} icons</p>
            <ul
              className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 py-4"
              style={color ? { color } : undefined}
            >
              {visible.map(([name, , svg]) => (
                <li key={name}>
                  <button
                    onClick={() => (selecting ? togglePick(name) : setSelected(name))}
                    aria-pressed={selecting ? picked.has(name) : undefined}
                    className={`group relative flex aspect-square w-full flex-col items-center justify-center gap-2.5 rounded-xl border bg-surface p-2 transition hover:border-accent focus-visible:border-accent focus-visible:outline-none ${
                      picked.has(name) ? "border-accent ring-2 ring-accent/30" : "border-transparent"
                    }`}
                    title={name}
                  >
                    {selecting && (
                      <span
                        aria-hidden
                        className={`absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded border text-[10px] leading-none ${
                          picked.has(name) ? "border-accent bg-accent text-white" : "border-line bg-background"
                        }`}
                      >
                        {picked.has(name) && "✓"}
                      </span>
                    )}
                    <span
                      className="flex flex-1 items-center justify-center"
                      dangerouslySetInnerHTML={{ __html: withSize(svg, size) }}
                    />
                    <span className="w-full truncate text-center text-[11px] text-muted group-hover:text-foreground">
                      {name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {visibleCount < filtered.length && <div ref={sentinel} className="h-10" />}
          </>
        )}
        {selecting && <div className="h-32" />}
      </div>

      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex justify-center px-4 pb-4">
          <div className="flex w-full max-w-xl flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-surface px-4 py-3 shadow-xl">
            <span className="text-sm font-medium tabular-nums">{picked.size.toLocaleString("en")} selected</span>
            <button
              onClick={toggleAllFiltered}
              disabled={filtered.length === 0}
              className="text-sm text-muted underline hover:text-foreground disabled:opacity-40"
            >
              {allFilteredPicked ? "Deselect results" : `Select all ${filtered.length.toLocaleString("en")}`}
            </button>
            {picked.size > 0 && (
              <button onClick={() => setPicked(new Set())} className="text-sm text-muted underline hover:text-foreground">
                Clear
              </button>
            )}
            <button
              onClick={downloadZip}
              disabled={picked.size === 0 || chosenStyles.length === 0 || zipState === "busy"}
              className="ml-auto h-9 rounded-lg bg-accent px-4 text-sm font-medium text-white disabled:opacity-40"
            >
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
                    className={`rounded-md border px-2 py-0.5 ${on ? "border-accent bg-accent/10 text-accent" : "border-line text-muted hover:text-foreground"}`}
                  >
                    {on && "✓ "}
                    {titleCase(s)}
                  </button>
                );
              })}
              {chosenStyles.length < styles.length && (
                <button onClick={() => setZipStyles([...styles])} className="ml-1 text-muted underline hover:text-foreground">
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
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function CategoryButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left ${
        active ? "bg-surface font-medium text-foreground" : "text-muted hover:text-foreground"
      }`}
    >
      <span className="truncate">{label}</span>
      <span className="text-xs tabular-nums text-muted">{count}</span>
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
  onClose,
}: {
  row: IconRow;
  style: string;
  styles: string[];
  color: string;
  onStyle: (s: string) => void;
  onTag: (tag: string) => void;
  onClose: () => void;
}) {
  const [name, category, svg, tags] = row;
  const component = componentName(name);
  const [framework, setFramework] = useState<"react" | "vue">("react");
  const vue = framework === "vue";
  const entry = vue ? `${PKG}/vue/${style}` : `${PKG}/${style}`;
  const usage = vue ? `<${component} :size="24" />` : `<${component} size={24} />`;
  const { copied, copy } = useCopy();

  // Move focus into the dialog, keep Tab inside it, and give focus back on close.
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => opener?.focus?.();
  }, []);
  const trapTab = (e: ReactKeyboardEvent) => {
    if (e.key !== "Tab" || !dialog.current) return;
    const items = dialog.current.querySelectorAll<HTMLElement>("button, [href], input, [tabindex]:not([tabindex='-1'])");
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

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        ref={dialog}
        tabIndex={-1}
        onKeyDown={trapTab}
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className="w-full max-w-lg rounded-t-2xl bg-surface p-6 shadow-xl outline-none sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{name}</h2>
            <p className="text-sm text-muted">
              {titleCase(category)} · <span className="font-mono">{component}</span>
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-muted hover:bg-background" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {styles.map((s) => (
            <button
              key={s}
              onClick={() => onStyle(s)}
              className={`rounded-md border px-2 py-0.5 text-xs ${s === style ? "border-accent text-accent" : "border-line text-muted"}`}
            >
              {titleCase(s)}
            </button>
          ))}
        </div>

        <div
          className="my-4 flex h-40 items-center justify-center rounded-xl border border-line bg-background"
          style={color ? { color } : undefined}
          dangerouslySetInnerHTML={{ __html: withSize(svg, 96) }}
        />
        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5" aria-label="Tags">
            {tags.map((t) => (
              <button
                key={t}
                onClick={() => onTag(t)}
                className="rounded-full bg-background px-2.5 py-0.5 text-xs text-muted hover:text-accent"
                title={`Search "${t}"`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <div className="mb-2 flex gap-3 text-xs" role="radiogroup" aria-label="Framework">
          {(["react", "vue"] as const).map((f) => (
            <button
              key={f}
              role="radio"
              aria-checked={framework === f}
              onClick={() => setFramework(f)}
              className={framework === f ? "font-medium text-accent" : "text-muted hover:text-foreground"}
            >
              {f === "react" ? "React" : "Vue"}
            </button>
          ))}
        </div>
        <pre className="overflow-x-auto rounded-lg bg-background p-3 font-mono text-xs">
          {`import { ${component} } from "${entry}";\n\n${usage}`}
        </pre>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { key: "svg", label: "Copy SVG", run: () => copy("svg", svg) },
            { key: "jsx", label: vue ? "Copy tag" : "Copy JSX", run: () => copy("jsx", `<${component} />`) },
            { key: "import", label: "Copy import", run: () => copy("import", `import { ${component} } from "${entry}";`) },
            { key: "dl", label: "Download", run: () => download(name, svg) },
          ].map((a) => (
            <button
              key={a.key}
              onClick={a.run}
              className="rounded-lg border border-line px-3 py-2 text-sm font-medium hover:border-accent hover:text-accent"
            >
              {copied === a.key ? "Copied!" : a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
