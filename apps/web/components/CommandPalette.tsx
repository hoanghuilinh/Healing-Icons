"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "@/components/ui";
import { rankIcons } from "@/lib/search";
import type { IconRow } from "@/lib/useIconData";
import { useT } from "@/components/I18nProvider";

export type Command = { id: string; label: string; hint?: string; run: () => void };

type Item = { kind: "icon"; row: IconRow } | { kind: "command"; command: Command };

const MAX_ICONS = 8;

/** ⌘K / Ctrl+K: jump to an icon or run a command. */
export function CommandPalette({
  rows,
  commands,
  onOpenIcon,
}: {
  rows: IconRow[] | null;
  commands: Command[];
  onOpenIcon: (name: string) => void;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  // Where focus was before opening (the page, or the icon dialog underneath); it goes back there on dismiss.
  const opener = useRef<HTMLElement | null>(null);
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = open;
  });

  const close = () => setOpen(false);
  const dismiss = () => {
    close();
    opener.current?.focus({ preventScroll: true });
  };
  const dismissRef = useRef(dismiss);
  useEffect(() => {
    dismissRef.current = dismiss;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen.current) return dismissRef.current();
        opener.current = document.activeElement as HTMLElement | null;
        setOpen(true);
        setQuery("");
        setActive(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const cmds = commands
      .filter((c) => !q || c.label.toLowerCase().includes(q))
      .map((command) => ({ kind: "command" as const, command }));
    const icons = q && rows ? rankIcons(rows, q, ([name, category, , tags]) => ({ name, category, tags })).slice(0, MAX_ICONS) : [];
    return [...icons.map((row) => ({ kind: "icon" as const, row })), ...cmds];
  }, [query, rows, commands]);

  const run = (item: Item | undefined) => {
    if (!item) return;
    close();
    if (item.kind === "icon") onOpenIcon(item.row[0]);
    else item.command.run();
  };

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  return (
    <div className="anim-fade-in fixed inset-0 z-30 flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-[2px]" onClick={dismiss}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("paletteLabel")}
        className="anim-dialog-in w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-float)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <SearchIcon className="h-[18px] w-[18px] shrink-0 text-muted" />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                // Stop here so a dialog underneath (the icon details) doesn't close too.
                e.stopPropagation();
                dismiss();
              } else if (e.key === "Tab") {
                // Modal: the input is the only focusable element, so Tab stays on it.
                e.preventDefault();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, items.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                run(items[active]);
              }
            }}
            placeholder={t("palettePlaceholder")}
            aria-label={t("paletteSearchLabel")}
            aria-controls="palette-list"
            aria-activedescendant={items[active] ? `palette-${active}` : undefined}
            role="combobox"
            aria-expanded="true"
            className="h-12 w-full bg-transparent text-base outline-none focus-visible:outline-none"
          />
          <kbd className="rounded-md border border-line bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted">Esc</kbd>
        </div>
        <ul ref={list} id="palette-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{t("noResults")}</li>}
          {items.map((item, i) => (
            <li
              key={item.kind === "icon" ? `i:${item.row[0]}` : `c:${item.command.id}`}
              id={`palette-${i}`}
              data-index={i}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => run(item)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ${i === active ? "bg-accent-soft text-accent" : ""}`}
            >
              {item.kind === "icon" ? (
                <>
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-background"
                    dangerouslySetInnerHTML={{ __html: item.row[2].replace("<svg ", '<svg width="18" height="18" ') }}
                  />
                  <span className="truncate">{item.row[0]}</span>
                  <span className="ml-auto text-xs text-muted">{t("kindIcon")}</span>
                </>
              ) : (
                <>
                  <span className="flex h-7 w-7 items-center justify-center text-muted">›</span>
                  <span className="truncate">{item.command.label}</span>
                  {item.command.hint && <span className="ml-auto text-xs text-muted">{item.command.hint}</span>}
                </>
              )}
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-muted">
          <span>{t("toMove")}</span>
          <span>{t("toOpen")}</span>
          <span className="ml-auto">⌘K / Ctrl K</span>
        </div>
      </div>
    </div>
  );
}
