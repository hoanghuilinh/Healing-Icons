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

test("install commands", () => {
  assert.equal(installCommand("svelte"), "npm install @healing-icons/svelte");
  assert.equal(installCommand("react-native"), "npm install @healing-icons/react-native react-native-svg");
  assert.equal(installCommand("svg"), "npm install healing-icons");
});
