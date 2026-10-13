import Link from "next/link";
import type { ReactNode } from "react";

/** Minimal inline markdown: **bold**, `code` and [links](/path). */
export function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {inline(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("`")) {
      return (
        <code key={i} className="rounded bg-background px-1 py-0.5 font-mono text-[0.85em] text-foreground">
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const className = "font-medium text-accent underline-offset-2 hover:underline";
      return href.startsWith("/") || href.startsWith("#") ? (
        <Link key={i} href={href} className={className}>
          {inline(label)}
        </Link>
      ) : (
        <a key={i} href={href} className={className}>
          {inline(label)}
        </a>
      );
    }
    return part;
  });
}
