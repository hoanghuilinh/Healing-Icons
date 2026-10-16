import { CodeBlock } from "@/components/CodeBlock";
import { CopyCommand } from "@/components/CopyCommand";
import { inline } from "@/components/InlineMarkdown";
import { PageShell } from "@/components/SiteChrome";
import { ToolCards } from "@/components/ToolCards";
import { DOCS, FONT_DIST, PROPS, fontFileUrl, type Block } from "@/lib/docs";
import { getIcon } from "@/lib/icon-data";
import { docsPath, getT, type Lang } from "@/lib/i18n";
import { icons, styles } from "@/lib/icons";
import { FRAMEWORKS, installCommand } from "@/lib/packages";
import { FONT_PACKAGE, fontFamily } from "@/lib/snippets";

const STYLE_SAMPLES = ["heart", "airplay", "star"];

/** The documentation page, in English ("/docs") or Vietnamese ("/vi/docs"). */
export function DocsPage({ lang }: { lang: Lang }) {
  const t = getT(lang);
  const n = new Intl.NumberFormat(lang === "vi" ? "vi-VN" : "en").format(icons.length);
  const text = (value: { en: string; vi: string }) => inline(value[lang].replaceAll("{n}", n));

  const block = (b: Block, i: number) => {
    switch (b.kind) {
      case "p":
        return (
          <p key={i} className="leading-relaxed text-muted">
            {text(b.text)}
          </p>
        );
      case "note":
        return (
          <p key={i} className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm leading-relaxed text-muted">
            {text(b.text)}
          </p>
        );
      case "code":
        return <CodeBlock key={i} title={b.title} code={b.code} />;
      case "install":
        return (
          <div key={i}>
            <CopyCommand command={installCommand(b.framework)} />
          </div>
        );
      case "packages":
        return (
          <div key={i} className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{t("framework")}</th>
                  <th className="px-4 py-2.5 font-medium">{t("installPackage")}</th>
                </tr>
              </thead>
              <tbody>
                {FRAMEWORKS.map((f) => (
                  <tr key={f.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5">
                      <a href={`#${f.id === "elements" ? "web-components" : f.id}`} className="font-medium hover:text-accent">
                        {f.id === "svg" ? t("plainSvg") : f.label}
                      </a>
                    </td>
                    <td className="px-4 py-2.5">
                      <a href={`https://www.npmjs.com/package/${f.pkg}`} className="font-mono text-[13px] text-accent hover:underline">
                        {f.pkg}
                      </a>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="px-4 py-2.5">
                    <a href="#font" className="font-medium hover:text-accent">
                      {t("iconFont")}
                    </a>
                  </td>
                  <td className="px-4 py-2.5">
                    <a href={`https://www.npmjs.com/package/${FONT_PACKAGE}`} className="font-mono text-[13px] text-accent hover:underline">
                      {FONT_PACKAGE}
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      case "fonts":
        return (
          <div key={i} className="space-y-2">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {styles.map((s) => (
                <li key={s}>
                  <a
                    href={fontFileUrl(s)}
                    download
                    className="press flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm transition-colors hover:border-accent hover:text-accent"
                  >
                    <span className="font-medium">{fontFamily(s)}</span>
                    <span className="shrink-0 text-xs text-accent">{t("downloadTtf")}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-sm">
              <a href={FONT_DIST} className="text-accent underline-offset-2 hover:underline">
                {t("fontAllFiles")} →
              </a>
            </p>
          </div>
        );
      case "styles":
        return (
          <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {styles.map((s) => (
              <figure key={s} className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-4">
                <div className="flex gap-3">
                  {STYLE_SAMPLES.map((name) => {
                    const svg = getIcon(name)?.svgs[s];
                    return svg ? (
                      <span key={name} dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg width="28" height="28" ') }} />
                    ) : null;
                  })}
                </div>
                <figcaption className="font-mono text-xs text-muted">{s}</figcaption>
              </figure>
            ))}
          </div>
        );
      case "tools":
        return (
          <ToolCards key={i} lang={lang} columns={2} />
        );
      case "props":
        return (
          <div key={i} className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{t("docsProp")}</th>
                  <th className="px-4 py-2.5 font-medium">{t("docsDefault")}</th>
                  <th className="px-4 py-2.5 font-medium">{t("docsDescription")}</th>
                </tr>
              </thead>
              <tbody>
                {PROPS.map((prop) => (
                  <tr key={prop.name} className="border-b border-line align-top last:border-0">
                    <td className="px-4 py-2.5 font-mono text-[13px] whitespace-nowrap text-foreground">{prop.name}</td>
                    <td className="px-4 py-2.5 font-mono text-[13px] whitespace-nowrap text-muted">{prop.def}</td>
                    <td className="px-4 py-2.5 text-muted">{prop.text[lang]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
    }
  };

  return (
    <PageShell lang={lang} alternate={docsPath(lang === "vi" ? "en" : "vi")}>
      <div className="py-10">
        <h1 className="anim-rise-in text-3xl font-semibold tracking-tight sm:text-4xl">{t("docsTitle")}</h1>
        <p className="anim-rise-in mt-3 max-w-2xl text-lg text-muted" style={{ animationDelay: "60ms" }}>
          {t("docsSub", { n: icons.length, styles: styles.length })}
        </p>

        <div className="mt-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
          <nav aria-label={t("onThisPage")} className="mb-8 lg:mb-0">
            <div className="lg:sticky lg:top-6">
              <p className="mb-2 hidden text-xs font-medium tracking-wide text-muted uppercase lg:block">{t("onThisPage")}</p>
              {/* A row of chips on small screens, a column on large ones. */}
              <ul className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
                {DOCS.map((s) => (
                  <li key={s.id} className="shrink-0">
                    <a
                      href={`#${s.id}`}
                      className="block rounded-full border border-line px-3 py-1 text-sm whitespace-nowrap text-muted transition-colors hover:border-accent hover:text-accent lg:rounded-md lg:border-0 lg:px-2 lg:py-1 lg:hover:bg-surface"
                    >
                      {s.title[lang]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="max-w-3xl min-w-0 space-y-14">
            {DOCS.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-6 space-y-4">
                <h2 id={`${s.id}-title`} className="text-2xl font-semibold tracking-tight">
                  <a href={`#${s.id}`} className="group">
                    {s.title[lang]}
                    <span aria-hidden className="ml-2 text-accent opacity-0 transition-opacity group-hover:opacity-100">
                      #
                    </span>
                  </a>
                </h2>
                {s.blocks.map(block)}
              </section>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}

