// Content of /docs and /vi/docs. Prose is inline markdown (**bold**, `code`, [link](/path));
// {n} is replaced by the icon count. Code is shared by both languages.
import type { Framework } from "./packages.ts";

export type Text = { en: string; vi: string };

export type Block =
  | { kind: "p"; text: Text }
  | { kind: "note"; text: Text }
  | { kind: "code"; title: string; code: string }
  | { kind: "install"; framework: Framework }
  | { kind: "packages" }
  | { kind: "styles" }
  | { kind: "props" };

export type Section = { id: string; title: Text; blocks: Block[] };

const p = (en: string, vi: string): Block => ({ kind: "p", text: { en, vi } });
const note = (en: string, vi: string): Block => ({ kind: "note", text: { en, vi } });
const code = (title: string, source: string): Block => ({ kind: "code", title, code: source.trim() });
const install = (framework: Framework): Block => ({ kind: "install", framework });

const CDN = "https://cdn.jsdelivr.net/npm";

export const DOCS: Section[] = [
  {
    id: "getting-started",
    title: { en: "Getting started", vi: "Bắt đầu" },
    blocks: [
      p(
        "Healing Icons has {n} icons in 4 styles. Pick the package for your stack: every package has the same icons, names and options.",
        "Healing Icons có {n} icon, 4 kiểu. Chọn gói hợp với dự án của bạn: gói nào cũng có cùng bộ icon, cùng tên và cùng tùy chọn.",
      ),
      { kind: "packages" },
      p(
        "Icon names are English kebab-case, like `arrow-left`. Components use PascalCase with an `Icon` suffix: `ArrowLeftIcon` (names that start with a digit get a prefix instead: `Icon2fa`). Find names with the search on the [icon library](/), or press `Ctrl` `K` there.",
        "Tên icon là tiếng Anh dạng kebab-case, ví dụ `arrow-left`. Tên component là PascalCase thêm hậu tố `Icon`: `ArrowLeftIcon` (tên bắt đầu bằng số thì thêm tiền tố: `Icon2fa`). Tìm tên icon bằng ô tìm kiếm ở [thư viện icon](/vi), hoặc bấm `Ctrl` `K`.",
      ),
    ],
  },
  {
    id: "styles",
    title: { en: "Styles", vi: "Các kiểu" },
    blocks: [
      { kind: "styles" },
      p(
        "Every package exposes the styles as entry points: `…/outline` (the default), `…/outline-duo`, `…/fill` and `…/glyph-duo`. Icons are drawn on an 18 × 18 grid; outline icons use a 1.5 stroke.",
        "Mỗi gói chia theo kiểu: `…/outline` (mặc định), `…/outline-duo`, `…/fill` và `…/glyph-duo`. Icon được vẽ trên lưới 18 × 18; icon outline có nét 1.5.",
      ),
      p(
        "Single-color icons use `currentColor`, so they follow the text color unless you set `color`. **Duo** styles have a second layer you can recolor with `secondaryColor`.",
        "Icon một màu dùng `currentColor`, nên tự theo màu chữ nếu bạn không đặt `color`. Kiểu **duo** có thêm một lớp phụ, đổi màu riêng bằng `secondaryColor`.",
      ),
    ],
  },
  {
    id: "react",
    title: { en: "React", vi: "React" },
    blocks: [
      install("react"),
      code(
        "Like.jsx",
        `
import { HeartIcon } from "@healing-icons/react";              // outline (default)
import { HeartIcon as HeartFill } from "@healing-icons/react/fill";

export function Like({ liked }) {
  return liked ? <HeartFill color="tomato" title="Liked" /> : <HeartIcon size={20} />;
}`,
      ),
      p(
        "Each icon is its own module, so bundlers only ship the icons you import. You can also import a single file: `import HeartIcon from \"@healing-icons/react/outline/HeartIcon\"`. Components forward `ref` and pass other props (`className`, `onClick`, `aria-*`) to the `<svg>`. They work in Server Components.",
        "Mỗi icon là một module riêng nên bundler chỉ đóng gói icon bạn import. Có thể import từng file: `import HeartIcon from \"@healing-icons/react/outline/HeartIcon\"`. Component chuyển tiếp `ref` và truyền các prop khác (`className`, `onClick`, `aria-*`) xuống `<svg>`. Dùng được trong Server Components.",
      ),
    ],
  },
  {
    id: "vue",
    title: { en: "Vue", vi: "Vue" },
    blocks: [
      install("vue"),
      code(
        "Like.vue",
        `
<script setup>
import { HeartIcon } from "@healing-icons/vue";
import { HeartIcon as HeartFill } from "@healing-icons/vue/fill";
defineProps(["liked"]);
</script>

<template>
  <HeartFill v-if="liked" color="tomato" title="Liked" />
  <HeartIcon v-else :size="20" :stroke-width="2" />
</template>`,
      ),
      p(
        "Vue 3.3 or newer. Props can be written in kebab-case (`secondary-color`, `stroke-width`). `class`, `style` and listeners such as `@click` fall through to the `<svg>`.",
        "Cần Vue 3.3 trở lên. Prop viết được dạng kebab-case (`secondary-color`, `stroke-width`). `class`, `style` và sự kiện như `@click` được chuyển xuống `<svg>`.",
      ),
    ],
  },
  {
    id: "svelte",
    title: { en: "Svelte", vi: "Svelte" },
    blocks: [
      install("svelte"),
      code(
        "Like.svelte",
        `
<script>
  import HeartIcon from "@healing-icons/svelte/outline/HeartIcon";
  import HeartFill from "@healing-icons/svelte/fill/HeartIcon";

  let { liked } = $props();
</script>

{#if liked}
  <HeartFill color="tomato" title="Liked" />
{:else}
  <HeartIcon size={20} />
{/if}`,
      ),
      p(
        "Svelte 5. Single-icon imports (`…/<style>/<Component>`) are the fastest, in dev and in builds. Named imports such as `import { HeartIcon } from \"@healing-icons/svelte/fill\"` also work and are tree-shaken, but make the Vite dev server process the whole style once.",
        "Cần Svelte 5. Import từng icon (`…/<style>/<Component>`) là nhanh nhất, cả lúc dev lẫn lúc build. Import có tên như `import { HeartIcon } from \"@healing-icons/svelte/fill\"` vẫn dùng được và được tree-shake, nhưng dev server của Vite sẽ phải xử lý cả kiểu đó một lần.",
      ),
    ],
  },
  {
    id: "angular",
    title: { en: "Angular", vi: "Angular" },
    blocks: [
      install("angular"),
      code(
        "like.component.ts",
        `
import { Component, input } from "@angular/core";
import { HealingIcon, HeartIcon } from "@healing-icons/angular";
import { HeartIcon as HeartFill } from "@healing-icons/angular/fill";

@Component({
  selector: "app-like",
  imports: [HealingIcon],
  template: \`
    @if (liked()) {
      <healing-icon [icon]="HeartFill" color="tomato" title="Liked" />
    } @else {
      <healing-icon [icon]="HeartIcon" [size]="20" />
    }
  \`,
})
export class LikeComponent {
  readonly liked = input(false);
  protected readonly HeartIcon = HeartIcon;
  protected readonly HeartFill = HeartFill;
}`,
      ),
      p(
        "Angular 17 or newer. `<healing-icon>` is a standalone component; icons are plain data, so only the ones you import end up in the build. It supports server rendering (hydration skips the icon and re-creates it on the client).",
        "Cần Angular 17 trở lên. `<healing-icon>` là standalone component; icon chỉ là dữ liệu nên bản build chỉ chứa icon bạn import. Hỗ trợ server rendering (hydration bỏ qua icon và vẽ lại ở client).",
      ),
    ],
  },
  {
    id: "react-native",
    title: { en: "React Native", vi: "React Native" },
    blocks: [
      install("react-native"),
      note(
        "With Expo, install the renderer with `npx expo install react-native-svg`.",
        "Với Expo, cài renderer bằng `npx expo install react-native-svg`.",
      ),
      code(
        "Like.tsx",
        `
import HeartIcon from "@healing-icons/react-native/outline/HeartIcon";
import HeartFill from "@healing-icons/react-native/fill/HeartIcon";

export function Like({ liked }: { liked: boolean }) {
  return liked ? <HeartFill color="tomato" title="Liked" /> : <HeartIcon size={20} color="#14201b" />;
}`,
      ),
      p(
        "React Native has no inherited text color, so `color` defaults to black. Metro doesn't tree-shake, so prefer single-icon imports as above. `title` becomes the accessibility label; other `react-native-svg` props (`style`, `onPress`, `testID`) go to the `<Svg>`.",
        "React Native không có màu chữ kế thừa nên `color` mặc định là đen. Metro không tree-shake, nên hãy import từng icon như trên. `title` trở thành nhãn trợ năng; các prop khác của `react-native-svg` (`style`, `onPress`, `testID`) được truyền xuống `<Svg>`.",
      ),
    ],
  },
  {
    id: "web-components",
    title: { en: "Web Components", vi: "Web Components" },
    blocks: [
      p(
        "`<healing-icon>` works in plain HTML and in any framework. The quickest start is a CDN: the lazy build loads each icon the first time it's used.",
        "`<healing-icon>` dùng được trong HTML thuần và mọi framework. Cách nhanh nhất là qua CDN: bản lazy tự tải từng icon khi được dùng lần đầu.",
      ),
      code(
        "index.html",
        `
<script type="module" src="${CDN}/@healing-icons/elements/dist/lazy.js"></script>

<healing-icon name="heart"></healing-icon>
<healing-icon name="heart" variant="fill" size="32" color="tomato" label="Liked"></healing-icon>`,
      ),
      p("With a bundler, install the package and import the icons you use:", "Khi dùng bundler, cài gói rồi import các icon bạn cần:"),
      install("elements"),
      code(
        "main.js",
        `
import "@healing-icons/elements";
import "@healing-icons/elements/outline/heart";   // registers <healing-icon name="heart">
import "@healing-icons/elements/fill/star";       // registers <healing-icon name="star" variant="fill">`,
      ),
      p(
        "Attributes mirror the component props in kebab-case (`secondary-color`, `stroke-width`, `absolute-stroke-width`); use `label` for an accessible name. The icon renders in a shadow root; style it with `healing-icon::part(svg)`. In Vue, mark it as a custom element (`compilerOptions.isCustomElement`); in Angular, add `CUSTOM_ELEMENTS_SCHEMA`.",
        "Thuộc tính giống prop của component nhưng viết kebab-case (`secondary-color`, `stroke-width`, `absolute-stroke-width`); dùng `label` để đặt tên cho trình đọc màn hình. Icon nằm trong shadow root; chỉnh style bằng `healing-icon::part(svg)`. Với Vue, khai báo là custom element (`compilerOptions.isCustomElement`); với Angular, thêm `CUSTOM_ELEMENTS_SCHEMA`.",
      ),
    ],
  },
  {
    id: "svg",
    title: { en: "SVG files, CDN and sprites", vi: "File SVG, CDN và sprite" },
    blocks: [
      p(
        "The `healing-icons` package has the optimized SVG files, at `healing-icons/svg/<style>/<name>.svg`.",
        "Gói `healing-icons` chứa các file SVG đã tối ưu, ở `healing-icons/svg/<style>/<name>.svg`.",
      ),
      install("svg"),
      code(
        "any bundler",
        `
import heartUrl from "healing-icons/svg/outline/heart.svg";

<img src={heartUrl} width="24" height="24" alt="" />`,
      ),
      p(
        "Every file is also on jsDelivr and unpkg. Pin a version in production. An `<img>` can't follow the text color; use the icon as a CSS mask for that:",
        "Mọi file đều có trên jsDelivr và unpkg. Khi chạy thật nên ghim phiên bản. `<img>` không theo được màu chữ; muốn vậy thì dùng icon làm CSS mask:",
      ),
      code(
        "CDN",
        `
<img src="${CDN}/healing-icons@0.7/svg/outline/heart.svg" width="24" height="24" alt="">

<style>
  .icon-heart {
    width: 24px; height: 24px;
    background: currentColor;
    mask: url(${CDN}/healing-icons@0.7/svg/outline/heart.svg) center / contain no-repeat;
  }
</style>`,
      ),
      p(
        "**Sprites** put many icons in one file. Build one with just the icons you need, then reference them with `<use>`:",
        "**Sprite** gom nhiều icon vào một file. Tạo sprite chỉ với các icon bạn cần, rồi dùng bằng `<use>`:",
      ),
      code(
        "terminal",
        `
npx healing-icons sprite heart star arrow-left --style outline --out public/icons.svg`,
      ),
      code(
        "index.html",
        `
<svg width="24" height="24"><use href="/icons.svg#heart"/></svg>`,
      ),
      p(
        "On the [icon library](/), **Select** icons to download them as a ZIP of SVG files or as a sprite.",
        "Trên [thư viện icon](/vi), bấm **Chọn** để tải các icon đã chọn dưới dạng ZIP file SVG hoặc sprite.",
      ),
    ],
  },
  {
    id: "tools",
    title: { en: "Editor tools", vi: "Công cụ cho editor" },
    blocks: [
      p(
        "**VS Code**: the [Healing Icons extension](https://marketplace.visualstudio.com/items?itemName=hoanghuilinh.healing-icons-vscode) searches icons with previews and inserts them as code for the file you're in (`Ctrl` `Alt` `I`), with the import added. Hover an icon name to see it.",
        "**VS Code**: [extension Healing Icons](https://marketplace.visualstudio.com/items?itemName=hoanghuilinh.healing-icons-vscode) tìm icon có ảnh xem trước và chèn code đúng với file đang mở (`Ctrl` `Alt` `I`), tự thêm dòng import. Rê chuột lên tên icon để xem icon.",
      ),
      code("terminal", "code --install-extension hoanghuilinh.healing-icons-vscode"),
    ],
  },
  {
    id: "props",
    title: { en: "Props", vi: "Thuộc tính" },
    blocks: [
      p(
        "The same options in every package. React Native accepts numbers only for `size`; the web component takes them as kebab-case attributes.",
        "Gói nào cũng có cùng các tùy chọn. React Native chỉ nhận số cho `size`; web component nhận chúng dưới dạng thuộc tính kebab-case.",
      ),
      { kind: "props" },
    ],
  },
  {
    id: "dynamic",
    title: { en: "Icon names from data", vi: "Tên icon từ dữ liệu" },
    blocks: [
      p(
        "Every package exports an `IconName` type (a union of all names) and `IconStyle`. When the icon is only known at runtime (CMS, config), `DynamicIcon` loads it on demand:",
        "Gói nào cũng export kiểu `IconName` (hợp của mọi tên icon) và `IconStyle`. Khi chỉ biết icon lúc chạy (CMS, cấu hình), `DynamicIcon` sẽ tải icon khi cần:",
      ),
      code(
        "React",
        `
import { DynamicIcon, type IconName } from "@healing-icons/react/dynamic";

function MenuItem({ icon, label }: { icon: IconName; label: string }) {
  return (
    <li>
      <DynamicIcon name={icon} variant="fill" fallback={<span className="size-6" />} />
      {label}
    </li>
  );
}`,
      ),
      p(
        "Vue and Svelte: `DynamicIcon` from `…/dynamic` (with a `fallback` slot / snippet). Angular: `<healing-dynamic-icon [name]=\"…\">` from `@healing-icons/angular/dynamic`. Web component: the lazy build always loads by name.",
        "Vue và Svelte: `DynamicIcon` từ `…/dynamic` (có slot / snippet `fallback`). Angular: `<healing-dynamic-icon [name]=\"…\">` từ `@healing-icons/angular/dynamic`. Web component: bản lazy luôn tải theo tên.",
      ),
      note(
        "Prefer static imports when you can. With `DynamicIcon`, every icon becomes a lazy chunk of your build (React Native's Metro bundles all of them), and showing one costs an extra request.",
        "Nên import tĩnh khi có thể. Với `DynamicIcon`, mỗi icon trở thành một chunk tải lười trong bản build (Metro của React Native thì gói tất cả vào), và hiện icon tốn thêm một request.",
      ),
    ],
  },
  {
    id: "accessibility",
    title: { en: "Accessibility", vi: "Trợ năng" },
    blocks: [
      p(
        "Icons are decorative by default: they're hidden from screen readers (`aria-hidden`). When an icon carries meaning on its own, give it a `title` (`label` on the web component) and it becomes an image with that name.",
        "Mặc định icon chỉ để trang trí: trình đọc màn hình bỏ qua (`aria-hidden`). Khi icon tự mang ý nghĩa, hãy đặt `title` (`label` với web component), icon sẽ thành hình ảnh có tên đó.",
      ),
      code(
        "React",
        `
// Icon-only button: name the button, keep the icon decorative.
<button aria-label="Delete"><TrashIcon /></button>

// Icon that stands alone
<WarningIcon title="Warning" color="#b45309" />`,
      ),
    ],
  },
];

/** Rows of the props table: name, default, description. */
export const PROPS: { name: string; def: string; text: Text }[] = [
  { name: "size", def: "24", text: { en: "Width and height (number or CSS length)", vi: "Chiều rộng và cao (số hoặc độ dài CSS)" } },
  {
    name: "color",
    def: "currentColor",
    text: { en: "Icon color; single-color icons follow the text color", vi: "Màu icon; icon một màu tự theo màu chữ" },
  },
  { name: "secondaryColor", def: "color", text: { en: "Color of the second layer of duo icons", vi: "Màu lớp phụ của icon duo" } },
  {
    name: "strokeWidth",
    def: "1.5",
    text: { en: "Stroke width of outline icons, in grid units (18 per icon)", vi: "Độ dày nét của icon outline, theo đơn vị lưới (18 mỗi icon)" },
  },
  {
    name: "absoluteStrokeWidth",
    def: "false",
    text: { en: "Treat strokeWidth as pixels, the same at every size", vi: "Tính strokeWidth theo pixel, giữ nguyên ở mọi cỡ" },
  },
  {
    name: "title",
    def: "",
    text: { en: "Accessible name; without it the icon is hidden from screen readers", vi: "Tên cho trình đọc màn hình; không có thì icon bị ẩn với trình đọc" },
  },
];
