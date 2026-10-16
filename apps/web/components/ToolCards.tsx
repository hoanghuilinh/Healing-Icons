import { inline } from "@/components/InlineMarkdown";
import { getIcon } from "@/lib/icon-data";
import { docsPath, type Lang } from "@/lib/i18n";
import { liveTools } from "@/lib/integrations";

/** Cards for the editor/design tools that are live (lib/integrations.ts). */
export function ToolCards({ lang, columns = 3 }: { lang: Lang; columns?: 2 | 3 }) {
  return (
    <ul className={`grid gap-4 md:grid-cols-2 ${columns === 3 ? "xl:grid-cols-3" : ""}`}>
      {liveTools().map((tool) => {
        const svg = getIcon(tool.icon)?.svgs.outline;
        return (
          <li
            key={tool.id}
            className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-surface p-5 transition-shadow duration-300 hover:shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-3">
              {svg && (
                <span
                  aria-hidden
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"
                  dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg width="22" height="22" ') }}
                />
              )}
              <h3 className="font-semibold">{tool.name}</h3>
            </div>
            <p className="text-sm leading-relaxed text-muted">{inline(tool.text[lang])}</p>
            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1.5">
              {tool.links.map((link) => (
                <a key={link.url} href={link.url.replace(/^\/docs(?=#)/, docsPath(lang))} className="text-sm font-medium text-accent underline-offset-2 hover:underline">
                  {link.label[lang]} →
                </a>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
