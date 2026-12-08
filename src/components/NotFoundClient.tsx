"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { categoryLabel, useIconMeta } from "@/lib/icon-data";
import { correctQuery, searchIcons, suggestQueries } from "@/lib/search";
import type { IconMeta } from "@/lib/icon-types";
import { mixedColor, tintAttrs } from "@/lib/svg-tools";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconGlyph } from "@/components/IconGlyph";
import { UiIcon } from "@/components/UiIcon";

const noop = () => () => {};

/** Icon gần với từ khoá: sửa chính tả rồi khớp cả cụm, rồi từng phần của tên, rồi từ gần đúng chính tả (hart thành heart). */
function findMatches(meta: IconMeta[] | null, guess: string): IconMeta[] {
  if (!meta || !guess) return [];
  const search = (q: string) => searchIcons(meta, q, categoryLabel);
  // Sửa chính tả trước (hart thành heart), icon trùng tên đúng lên đầu.
  const fixed = correctQuery(meta, guess);
  const exact = search(fixed);
  if (exact.length) {
    const name = fixed.replace(/\s+/g, "-");
    return [...exact.filter((i) => i.n === name), ...exact.filter((i) => i.n !== name)].slice(0, 12);
  }
  const parts = guess.split(/[\s-]+/).filter((w) => w.length >= 3);
  const queries = [...parts, ...suggestQueries(meta, guess, categoryLabel), ...parts.flatMap((w) => suggestQueries(meta, w, categoryLabel))];
  const seen = new Set<string>();
  const out: IconMeta[] = [];
  for (const q of queries)
    for (const i of search(q))
      if (!seen.has(i.n) && out.length < 12) {
        seen.add(i.n);
        out.push(i);
      }
  return out;
}

/** Trang 404: đoán từ khoá từ đường dẫn sai (ví dụ /icons/hart/ thành "hart"), gợi ý icon gần đúng và ô tìm kiếm. */
export function NotFoundClient() {
  const path = useSyncExternalStore(noop, () => window.location.pathname, () => "");
  const guess = useMemo(() => {
    const last = decodeURIComponent(path).split("/").filter(Boolean).pop() ?? "";
    return last.replace(/\.[a-z]+$/i, "").replace(/[^a-z0-9-]+/gi, " ").trim().toLowerCase();
  }, [path]);
  const meta = useIconMeta();
  const matches = findMatches(meta, guess);
  const [q, setQ] = useState("");
  const router = useRouter();

  return (
    <div className="mx-auto max-w-2xl space-y-8 text-center">
      <div className="space-y-3">
        <p className="text-sm font-medium text-muted-foreground tabular-nums">404</p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance">This page could not be found</h1>
        <p className="text-muted-foreground">The link may be old or mistyped. Try searching for the icon instead.</p>
      </div>

      <form
        className="relative mx-auto max-w-md"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/icons/?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <UiIcon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={guess ? `Search, for example "${guess}"` : "Search icons"}
          aria-label="Search icons"
          className="h-11 rounded-xl pl-10 text-base sm:text-sm"
        />
      </form>

      {matches.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Did you mean one of these?
          </p>
          <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6">
            {matches.map((icon, k) => (
              <li key={icon.n}>
                <Link
                  href={`/icons/${icon.n}/`}
                  title={icon.n}
                  {...tintAttrs(mixedColor(k, icon.n))}
                  className="icon-tint flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl bg-muted/60 p-2 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <IconGlyph name={icon.n} category={icon.c} style="outline" size={28} />
                  <span className="w-full truncate text-[11px] text-muted-foreground">{icon.n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/icons/">Browse all icons</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </div>
  );
}
