// Unit tests for lib/snippets.ts: the code shown in the icon dialog for each framework.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FRAMEWORKS, installCommand } from "../lib/packages.ts";
import { iconSnippet } from "../lib/snippets.ts";

const plain = { name: "arrow-left", style: "fill" };
const custom = { ...plain, color: "#ff0000", secondaryColor: "#00ff00", strokeWidth: 2 };

test("every framework produces a snippet that names the icon", () => {
  for (const { id } of FRAMEWORKS) {
    const s = iconSnippet(id, plain);
    assert.match(s.code, /arrow-left|ArrowLeftIcon/, id);
  }
});

test("React and React Native: named import from the style entry, JSX props", () => {
  assert.equal(iconSnippet("react", plain).code, `import { ArrowLeftIcon } from "@healing-icons/react/fill";\n\n<ArrowLeftIcon />`);
  const s = iconSnippet("react-native", custom);
  assert.equal(s.importLine, `import { ArrowLeftIcon } from "@healing-icons/react-native/fill";`);
  assert.equal(s.tag, `<ArrowLeftIcon color="#ff0000" secondaryColor="#00ff00" strokeWidth={2} />`);
  assert.equal(s.jsx, true);
});

test("Vue uses kebab-case and a bound stroke width", () => {
  assert.equal(iconSnippet("vue", custom).tag, `<ArrowLeftIcon color="#ff0000" secondary-color="#00ff00" :stroke-width="2" />`);
});

test("Svelte imports the single-icon file", () => {
  const s = iconSnippet("svelte", custom);
  assert.equal(s.importLine, `import ArrowLeftIcon from "@healing-icons/svelte/fill/ArrowLeftIcon";`);
  assert.equal(s.tag, `<ArrowLeftIcon color="#ff0000" secondaryColor="#00ff00" strokeWidth={2} />`);
});

test("Angular binds the icon data to <healing-icon>", () => {
  const s = iconSnippet("angular", custom);
  assert.match(s.importLine, /import \{ HealingIcon \} from "@healing-icons\/angular";/);
  assert.equal(s.tag, `<healing-icon [icon]="ArrowLeftIcon" color="#ff0000" secondaryColor="#00ff00" [strokeWidth]="2" />`);
});

test("Web component: kebab attributes, variant omitted for the default style", () => {
  assert.equal(iconSnippet("elements", { name: "heart", style: "outline" }).tag, `<healing-icon name="heart"></healing-icon>`);
  const s = iconSnippet("elements", custom);
  assert.equal(s.importLine, `import "@healing-icons/elements";\nimport "@healing-icons/elements/fill/arrow-left";`);
  assert.equal(s.tag, `<healing-icon name="arrow-left" variant="fill" color="#ff0000" secondary-color="#00ff00" stroke-width="2"></healing-icon>`);
});

test("CDN: Web Component loads the lazy build, SVG becomes a versioned <img>", () => {
  const s = iconSnippet("elements", { ...custom, cdn: "0.7" });
  assert.equal(s.importLine, `<script type="module" src="https://cdn.jsdelivr.net/npm/@healing-icons/elements@0.7/dist/lazy.js"></script>`);
  assert.equal(s.tag, iconSnippet("elements", custom).tag);
  assert.equal(
    iconSnippet("svg", { ...plain, cdn: "0.7" }).code,
    `<img src="https://cdn.jsdelivr.net/npm/healing-icons@0.7/svg/fill/arrow-left.svg" width="24" height="24" alt="">`,
  );
  // Frameworks that need a build ignore the option.
  assert.equal(iconSnippet("react", { ...plain, cdn: "0.7" }).code, iconSnippet("react", plain).code);
});

test("install commands", () => {
  assert.equal(installCommand("svelte"), "npm install @healing-icons/svelte");
  assert.equal(installCommand("react-native"), "npm install @healing-icons/react-native react-native-svg");
  assert.equal(installCommand("svg"), "npm install healing-icons");
});

test("animation: class + stylesheet import, a <link> on the CDN, nothing for React Native", () => {
  const r = iconSnippet("react", { ...plain, animation: "spin" });
  assert.equal(r.code, `import "@healing-icons/react/animations.css";\nimport { ArrowLeftIcon } from "@healing-icons/react/fill";\n\n<ArrowLeftIcon className="hi-spin" />`);
  assert.equal(iconSnippet("vue", { ...plain, animation: "beat" }).tag, `<ArrowLeftIcon class="hi-beat" />`);
  const cdn = iconSnippet("elements", { ...plain, animation: "beat", cdn: "0.7" });
  assert.match(cdn.importLine, /^<link rel="stylesheet" href="https:\/\/cdn.jsdelivr.net\/npm\/@healing-icons\/elements@0.7\/dist\/animations.css">\n<script/);
  assert.match(cdn.tag, /class="hi-beat"/);
  assert.equal(iconSnippet("react-native", { ...plain, animation: "spin" }).code, iconSnippet("react-native", plain).code);
  assert.match(iconSnippet("svg", { ...plain, animation: "fade", cdn: "0.7" }).code, /healing-icons@0.7\/dist\/animations.css">\n<img [^>]*class="hi-fade"/);
});
