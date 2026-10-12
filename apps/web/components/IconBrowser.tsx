"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { rankIcons } from "@/lib/search";
import { titleCase, useIconData, type IconRow } from "@/lib/useIconData";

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

function download(name: string, svg: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.svg` });
  a.click();
  URL.revokeObjectURL(url);
}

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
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
              type="search"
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
                    onClick={() => setSelected(name)}
                    className="group flex aspect-square w-full flex-col items-center justify-center gap-2.5 rounded-xl border border-transparent bg-surface p-2 transition hover:border-accent focus-visible:border-accent focus-visible:outline-none"
                    title={name}
                  >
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
      </div>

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
  const entry = `${PKG}/${style}`;
  const { copied, copy } = useCopy();

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={name}
        className="w-full max-w-lg rounded-t-2xl bg-surface p-6 shadow-xl sm:rounded-2xl"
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
        <pre className="overflow-x-auto rounded-lg bg-background p-3 font-mono text-xs">
          {`import { ${component} } from "${entry}";\n\n<${component} size={24} />`}
        </pre>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { key: "svg", label: "Copy SVG", run: () => copy("svg", svg) },
            { key: "jsx", label: "Copy JSX", run: () => copy("jsx", `<${component} />`) },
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
