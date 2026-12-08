import type { Metadata } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { CONTAINER, TOTAL_ICONS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Docs",
  description: "How to use Healing Icons: copy SVG or React code, size and recolor icons, and license.",
};

const SECTIONS = [
  { id: "start", title: "Getting started" },
  { id: "styles", title: "Styles" },
  { id: "size", title: "Size and stroke" },
  { id: "color", title: "Color" },
  { id: "react", title: "React" },
  { id: "sprite", title: "SVG sprite" },
  { id: "license", title: "License" },
];

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
      <code>{children}</code>
    </pre>
  );
}

export default function DocsPage() {
  return (
    <main className={cn(CONTAINER, "grid gap-10 py-10 lg:grid-cols-[14rem_minmax(0,1fr)]")}>
      <nav aria-label="On this page" className="hidden lg:block">
        <ul className="sticky top-20 space-y-1 text-sm">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="block rounded-lg px-2.5 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <article className="max-w-2xl space-y-12 [&_h2]:scroll-mt-20 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_p]:leading-7 [&_p]:text-muted-foreground [&_section]:space-y-4">
        <header className="space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight">Docs</h1>
          <p className="text-lg">Everything you need to use Healing Icons in your product.</p>
        </header>

        <section>
          <h2 id="start">Getting started</h2>
          <p>
            Open <Link href="/icons/" className="text-foreground underline underline-offset-4">the icon library</Link>, search
            by name or meaning, then click an icon. You can copy it as SVG or as a React component, or download SVG and PNG
            files. To take several icons at once, press <strong className="text-foreground">Select</strong>, pick the icons and
            download them as a ZIP file.
          </p>
          <p>Press <kbd className="rounded bg-muted px-1.5 font-sans text-xs">/</kbd> anywhere in the library to jump to search.</p>
        </section>

        <section>
          <h2 id="styles">Styles</h2>
          <p>
            Every one of the {TOTAL_ICONS.toLocaleString("en-US")} icons is drawn in up to four styles with the same name:
            Outline for everyday interface, Fill for selected or active states, and Outline Duo and Fill Duo for larger,
            more expressive spots such as empty states and feature cards.
          </p>
        </section>

        <section>
          <h2 id="size">Size and stroke</h2>
          <p>
            Icons are drawn on an 18 × 18 grid with a 1.5px stroke, rounded caps and rounded joins. They look sharpest at
            18px and its multiples, and work well from 16px to 48px. Change the size with the width and height attributes;
            the viewBox stays <code className="font-mono text-sm text-foreground">0 0 18 18</code>.
          </p>
        </section>

        <section>
          <h2 id="color">Color</h2>
          <p>
            Icons use <code className="font-mono text-sm text-foreground">currentColor</code>, so they follow the text color
            of their parent. In Duo styles the second layer reads the <code className="font-mono text-sm text-foreground">--hi-c2</code>{" "}
            variable and falls back to the main color.
          </p>
          <Code>{`.icon {\n  color: #059669;      /* main color */\n  --hi-c2: #34D399;    /* second tone in Duo styles */\n}`}</Code>
        </section>

        <section>
          <h2 id="react">React</h2>
          <p>
            The React tab in the icon dialog gives you a ready component. Paste it into your project and pass any SVG
            props, for example a class name or an aria label.
          </p>
          <Code>{`<StarIcon className="size-5 text-amber-500" aria-label="Favorite" />`}</Code>
        </section>

        <section>
          <h2 id="sprite">SVG sprite</h2>
          <p>
            On the icons page, press Select, pick the icons you need and choose Copy sprite. You get one SVG with a{" "}
            <code className="font-mono text-sm text-foreground">&lt;symbol&gt;</code> for each icon. Paste it once near the
            top of your page, then reuse any icon by its id, which is the icon name with a{" "}
            <code className="font-mono text-sm text-foreground">hi-</code> prefix.
          </p>
          <Code>{`<!-- once, right after <body> -->\n<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n  <symbol id="hi-star" viewBox="0 0 18 18">...</symbol>\n  <symbol id="hi-heart" viewBox="0 0 18 18">...</symbol>\n</svg>\n\n<!-- anywhere -->\n<svg width="24" height="24" class="icon"><use href="#hi-star" /></svg>`}</Code>
          <p>
            Sprite icons keep <code className="font-mono text-sm text-foreground">currentColor</code> and{" "}
            <code className="font-mono text-sm text-foreground">--hi-c2</code>, so the color rules above still apply. Pick
            the Black color before copying if you want to recolor them with CSS.
          </p>
        </section>

        <section>
          <h2 id="license">License</h2>
          <p>
            Healing Icons is released under the MIT License, for both the icon files and the code. You can use, copy,
            modify and distribute the icons in personal and commercial projects. Attribution is welcome but not required.
          </p>
        </section>
      </article>
    </main>
  );
}
