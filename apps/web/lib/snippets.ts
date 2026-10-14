// Code snippets for one icon in each framework, reflecting the customization in the icon dialog.
import { componentName, PACKAGES, type Framework } from "./packages.ts";

export type SnippetOptions = {
  name: string;
  style: string;
  color?: string;
  secondaryColor?: string;
  strokeWidth?: number;
  /** Package version ("0.7"): Web Component and SVG snippets load from the CDN instead of npm. */
  cdn?: string;
};

export type Snippet = {
  /** Import statement(s) to copy on their own ("" for plain SVG). */
  importLine: string;
  /** The element to copy: JSX, template tag or HTML. */
  tag: string;
  /** Full example shown in the dialog. */
  code: string;
  /** Whether `tag` is JSX (React, React Native) rather than a template / HTML tag. */
  jsx: boolean;
};

const DEFAULT_STYLE = "outline";
const CDN = "https://cdn.jsdelivr.net/npm";

/** Frameworks that also work without a build step (plain HTML + CDN). */
export const CDN_FRAMEWORKS: readonly Framework[] = ["elements", "svg"];

export function iconSnippet(framework: Framework, { name, style, color, secondaryColor, strokeWidth, cdn }: SnippetOptions): Snippet {
  const component = componentName(name);
  const pkg = PACKAGES[framework];
  const attrs = (pairs: [string, string | undefined][]) =>
    pairs.filter(([, v]) => v !== undefined).map(([k, v]) => ` ${k}=${v}`).join("");
  const q = (v: string | undefined) => (v === undefined ? undefined : `"${v}"`);
  const sw = strokeWidth === undefined ? undefined : String(strokeWidth);

  switch (framework) {
    case "react":
    case "react-native": {
      const importLine = `import { ${component} } from "${pkg}/${style}";`;
      const tag = `<${component}${attrs([
        ["color", q(color)],
        ["secondaryColor", q(secondaryColor)],
        ["strokeWidth", sw && `{${sw}}`],
      ])} />`;
      return { importLine, tag, code: `${importLine}\n\n${tag}`, jsx: true };
    }
    case "vue": {
      const importLine = `import { ${component} } from "${pkg}/${style}";`;
      const tag = `<${component}${attrs([
        ["color", q(color)],
        ["secondary-color", q(secondaryColor)],
        [":stroke-width", q(sw)],
      ])} />`;
      return { importLine, tag, code: `<script setup>\n${importLine}\n</script>\n\n<template>\n  ${tag}\n</template>`, jsx: false };
    }
    case "svelte": {
      const importLine = `import ${component} from "${pkg}/${style}/${component}";`;
      const tag = `<${component}${attrs([
        ["color", q(color)],
        ["secondaryColor", q(secondaryColor)],
        ["strokeWidth", sw && `{${sw}}`],
      ])} />`;
      return { importLine, tag, code: `<script>\n  ${importLine}\n</script>\n\n${tag}`, jsx: false };
    }
    case "angular": {
      const importLine = `import { HealingIcon } from "${pkg}";\nimport { ${component} } from "${pkg}/${style}";`;
      const tag = `<healing-icon [icon]="${component}"${attrs([
        ["color", q(color)],
        ["secondaryColor", q(secondaryColor)],
        ["[strokeWidth]", q(sw)],
      ])} />`;
      return {
        importLine,
        tag,
        code: `${importLine}\n\n// @Component({ imports: [HealingIcon], … })\n// protected readonly ${component} = ${component};\n\n${tag}`,
        jsx: false,
      };
    }
    case "elements": {
      const importLine = cdn
        ? `<script type="module" src="${CDN}/${pkg}@${cdn}/dist/lazy.js"></script>`
        : `import "${pkg}";\nimport "${pkg}/${style}/${name}";`;
      const tag = `<healing-icon name="${name}"${attrs([
        ["variant", style === DEFAULT_STYLE ? undefined : q(style)],
        ["color", q(color)],
        ["secondary-color", q(secondaryColor)],
        ["stroke-width", q(sw)],
      ])}></healing-icon>`;
      return { importLine, tag, code: `${importLine}\n\n${tag}`, jsx: false };
    }
    case "svg":
      if (cdn)
        return {
          importLine: "",
          tag: "",
          code: `<img src="${CDN}/${pkg}@${cdn}/svg/${style}/${name}.svg" width="24" height="24" alt="">`,
          jsx: false,
        };
      return {
        importLine: "",
        tag: "",
        code: `// any bundler\nimport url from "${pkg}/svg/${style}/${name}.svg";\n\n<img src={url} alt="" />`,
        jsx: false,
      };
  }
}
