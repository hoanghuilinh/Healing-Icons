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
  /** Animation class from animations.css ("spin" -> class "hi-spin"). Ignored for React Native (no CSS). */
  animation?: string;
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

/** Animation classes in animations.css (shipped in every package). */
export const ANIMATIONS = ["spin", "pulse", "beat", "fade", "bounce", "shake", "wiggle", "float"] as const;

export function iconSnippet(
  framework: Framework,
  { name, style, color, secondaryColor, strokeWidth, cdn, animation }: SnippetOptions,
): Snippet {
  const component = componentName(name);
  const pkg = PACKAGES[framework];
  const attrs = (pairs: [string, string | undefined][]) =>
    pairs.filter(([, v]) => v !== undefined).map(([k, v]) => ` ${k}=${v}`).join("");
  const q = (v: string | undefined) => (v === undefined ? undefined : `"${v}"`);
  const sw = strokeWidth === undefined ? undefined : String(strokeWidth);
  const cls = animation && framework !== "react-native" ? `hi-${animation}` : undefined;
  // The stylesheet the animation class needs, as an import or (CDN) a <link>.
  const css = !cls
    ? ""
    : cdn
      ? `<link rel="stylesheet" href="${CDN}/${pkg}@${cdn}/dist/animations.css">\n`
      : `import "${pkg}/animations.css";\n`;

  switch (framework) {
    case "react":
    case "react-native": {
      const importLine = `${css}import { ${component} } from "${pkg}/${style}";`;
      const tag = `<${component}${attrs([
        ["className", q(cls)],
        ["color", q(color)],
        ["secondaryColor", q(secondaryColor)],
        ["strokeWidth", sw && `{${sw}}`],
      ])} />`;
      return { importLine, tag, code: `${importLine}\n\n${tag}`, jsx: true };
    }
    case "vue": {
      const importLine = `${css}import { ${component} } from "${pkg}/${style}";`;
      const tag = `<${component}${attrs([
        ["class", q(cls)],
        ["color", q(color)],
        ["secondary-color", q(secondaryColor)],
        [":stroke-width", q(sw)],
      ])} />`;
      return { importLine, tag, code: `<script setup>\n${importLine}\n</script>\n\n<template>\n  ${tag}\n</template>`, jsx: false };
    }
    case "svelte": {
      const importLine = `${css}import ${component} from "${pkg}/${style}/${component}";`;
      const tag = `<${component}${attrs([
        ["class", q(cls)],
        ["color", q(color)],
        ["secondaryColor", q(secondaryColor)],
        ["strokeWidth", sw && `{${sw}}`],
      ])} />`;
      return { importLine, tag, code: `<script>\n  ${importLine.replace(/\n/g, "\n  ")}\n</script>\n\n${tag}`, jsx: false };
    }
    case "angular": {
      const importLine = `${css}import { HealingIcon } from "${pkg}";\nimport { ${component} } from "${pkg}/${style}";`;
      const tag = `<healing-icon [icon]="${component}"${attrs([
        ["class", q(cls)],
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
        ? `${css}<script type="module" src="${CDN}/${pkg}@${cdn}/dist/lazy.js"></script>`
        : `${css}import "${pkg}";\nimport "${pkg}/${style}/${name}";`;
      const tag = `<healing-icon name="${name}"${attrs([
        ["variant", style === DEFAULT_STYLE ? undefined : q(style)],
        ["class", q(cls)],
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
          code: `${css}<img src="${CDN}/${pkg}@${cdn}/svg/${style}/${name}.svg"${cls ? ` class="${cls}"` : ""} width="24" height="24" alt="">`,
          jsx: false,
        };
      return {
        importLine: "",
        tag: "",
        code: `// any bundler\n${css}import url from "${pkg}/svg/${style}/${name}.svg";\n\n<img src={url}${cls ? ` className="${cls}"` : ""} alt="" />`,
        jsx: false,
      };
  }
}

/** npm package of the icon fonts (same version as the other packages). */
export const FONT_PACKAGE = "@healing-icons/font";

/** Font family of a style's icon font: "outline-duo" -> "Healing Icons Outline Duo". */
export const fontFamily = (style: string) =>
  `Healing Icons ${style.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ")}`;

export type FontSnippet = {
  /** Stylesheet import, or a <link> with `cdn`. */
  importLine: string;
  /** `<i>` with the icon name as text (ligature). */
  ligature: string;
  /** `<i>` with a class per icon. */
  classTag: string;
  /** Full example shown in the dialog. */
  code: string;
  /** "U+E631" */
  unicode: string;
  /** "&#xE631;" (HTML, XAML) */
  entity: string;
  /** WinUI 3 <FontIcon> with the .ttf in Assets/. */
  xaml: string;
};

/** Icon font snippets for one icon; `codepoint` is its hex code point ("e631"). */
export function fontSnippet({
  name,
  style,
  codepoint,
  cdn,
  color,
  animation,
}: Pick<SnippetOptions, "name" | "style" | "cdn" | "color" | "animation"> & { codepoint: string }): FontSnippet {
  const hex = codepoint.toUpperCase();
  const entity = `&#x${hex};`;
  const anim = animation ? ` hi-${animation}` : "";
  const colorAttr = color ? ` style="color: ${color}"` : "";
  const sheet = (pkg: string, file: string) => `<link rel="stylesheet" href="${CDN}/${pkg}@${cdn}/dist/${file}">`;
  const importLine = cdn
    ? [sheet(FONT_PACKAGE, "healing-icons.css"), animation && sheet(PACKAGES.svg, "animations.css")].filter(Boolean).join("\n")
    : [`import "${FONT_PACKAGE}";`, animation && `import "${PACKAGES.svg}/animations.css";`].filter(Boolean).join("\n");
  const ligature = `<i class="hi-font-${style}${anim}"${colorAttr} aria-hidden="true">${name}</i>`;
  const classTag = `<i class="hi-font-${style} hi-${name}${anim}"${colorAttr} aria-hidden="true"></i>`;
  return {
    importLine,
    ligature,
    classTag,
    code: `${importLine}\n\n<!-- type the name (ligature) -->\n${ligature}\n\n<!-- or a class per icon -->\n${classTag}`,
    unicode: `U+${hex}`,
    entity,
    xaml: `<FontIcon FontFamily="/Assets/healing-icons-${style}.ttf#${fontFamily(style)}" Glyph="${entity}" />`,
  };
}
