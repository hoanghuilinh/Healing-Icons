// The docs as plain markdown for AI assistants and other tools: /docs.md, /llms.txt and
// /llms-full.txt (see https://llmstxt.org). Same content as /docs (English).
import { DOCS, FONT_DIST, PROPS, fontFileUrl, type Block } from "./docs.ts";
import { liveTools } from "./integrations.ts";
import { FRAMEWORKS, installCommand } from "./packages.ts";
import { FONT_PACKAGE, fontFamily } from "./snippets.ts";

export const SITE = "https://healing-icons.vercel.app";

// Site-relative links ("/whats-new", "#svg") become absolute, so the markdown works anywhere.
const absolute = (text: string) =>
  text.replace(/\]\((\/[^)]*|#[^)]*)\)/g, (_, href: string) => `](${href.startsWith("#") ? `${SITE}/docs${href}` : `${SITE}${href}`})`);

// Code block titles are file names ("Like.vue") or labels ("React", "terminal").
const LANGS: Record<string, string> = { terminal: "sh", react: "jsx", "react / react native": "jsx", vue: "js", angular: "ts" };
const codeLang = (title: string) => LANGS[title.toLowerCase()] ?? title.match(/\.(\w+)$/)?.[1] ?? "";

function block(b: Block, n: string, styles: readonly string[]): string {
  switch (b.kind) {
    case "p":
      return absolute(b.text.en.replaceAll("{n}", n));
    case "note":
      return `> ${absolute(b.text.en.replaceAll("{n}", n))}`;
    case "code":
      return `${b.title}:\n\n\`\`\`${codeLang(b.title)}\n${b.code}\n\`\`\``;
    case "install":
      return `\`\`\`sh\n${installCommand(b.framework)}\n\`\`\``;
    case "packages":
      return [
        "| Framework | Package |",
        "| --- | --- |",
        ...FRAMEWORKS.map((f) => `| ${f.id === "svg" ? "Plain SVG / sprite" : f.label} | \`${f.pkg}\` |`),
        `| Icon font | \`${FONT_PACKAGE}\` |`,
      ].join("\n");
    case "fonts":
      return [...styles.map((s) => `- [${fontFamily(s)} (.ttf)](${fontFileUrl(s)})`), `- [All font files (TTF, WOFF2, CSS)](${FONT_DIST})`].join("\n");
    case "styles":
      return styles.map((s) => `- \`${s}\``).join("\n");
    case "props":
      return ["| Prop | Default | Description |", "| --- | --- | --- |", ...PROPS.map((p) => `| \`${p.name}\` | ${p.def ? `\`${p.def}\`` : ""} | ${p.text.en} |`)].join(
        "\n",
      );
    case "tools":
      return liveTools()
        .map((tool) => absolute(`- **${tool.name}**: ${tool.text.en} ${tool.links.map((l) => `[${l.label.en}](${l.url})`).join(", ")}`))
        .join("\n");
  }
}

/** The whole documentation page as markdown. */
export function docsMarkdown(iconCount: number, styles: readonly string[]) {
  const n = iconCount.toLocaleString("en");
  const sections = DOCS.map((s) => [`## ${s.title.en}`, ...s.blocks.map((b) => block(b, n, styles))].join("\n\n"));
  return `# Healing Icons documentation\n\nSource: ${SITE}/docs\n\n${sections.join("\n\n")}\n`;
}

/** The llms.txt index: what the project is, the rules an assistant needs, and where to read more. */
export function llmsTxt(iconCount: number, styles: readonly string[], version: string) {
  const n = iconCount.toLocaleString("en");
  return `# Healing Icons

> ${n} open-source (MIT) SVG icons in ${styles.length} styles (${styles.join(", ")}), with packages for React, Vue, Svelte, Angular, React Native, Web Components and plain SVG. Current version: ${version}.

- Icon names are English kebab-case (\`arrow-left\`). Components are PascalCase + \`Icon\` (\`ArrowLeftIcon\`; names starting with a digit become \`Icon2fa\`).
- Packages: ${FRAMEWORKS.map((f) => `\`${f.pkg}\``).join(", ")}. All share one version and the same icons.
- Import a style entry: \`import { HeartIcon } from "@healing-icons/react/fill"\` (\`outline\` is the default entry).
- Props everywhere: \`size\`, \`color\`, \`secondaryColor\` (duo styles), \`strokeWidth\`, \`absoluteStrokeWidth\`, \`title\` (without it the icon is aria-hidden).
- Find a name: \`npx healing-icons search <words> --json\`, or read \`healing-icons/icons.json\` (link below).
- Icon font: \`${FONT_PACKAGE}\` (TTF/WOFF2 per style, ligatures: \`<i class="hi-font-outline">heart</i>\` or \`<i class="hi-font-outline hi-heart"></i>\`; fixed code points in \`codepoint\` of icons.json). See [Icon font](${SITE}/docs#font).
- Never invent icon names; search first. Old names of renamed icons still work but are deprecated.

## Docs

- [Full documentation](${SITE}/docs.md): install, every framework, props, CDN, sprites, animations, accessibility
${DOCS.map((s) => `- [${s.title.en}](${SITE}/docs#${s.id})`).join("\n")}

## Icons

- [Icon library](${SITE}/): search and preview every icon
- [Icon page](${SITE}/icons/heart): one page per icon at /icons/<name>, with code for every framework
- [icons.json](https://cdn.jsdelivr.net/npm/healing-icons@${version}/icons.json): name, component, category, styles, tags, aliases and icon font code point of every icon

## Optional

- [What's new](${SITE}/whats-new): icons added and removed per release
- [Everything in one file](${SITE}/llms-full.txt)
`;
}
