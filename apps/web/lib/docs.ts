// Content of /docs and /vi/docs. Prose is inline markdown (**bold**, `code`, [link](/path));
// {n} is replaced by the icon count. Code is shared by both languages.
import pkg from "healing-icons/package.json" with { type: "json" };
import type { Framework } from "./packages.ts";

export type Text = { en: string; vi: string };

export type Block =
  | { kind: "p"; text: Text }
  | { kind: "note"; text: Text }
  | { kind: "code"; title: string; code: string }
  | { kind: "install"; framework: Framework }
  | { kind: "packages" }
  | { kind: "styles" }
  | { kind: "props" }
  | { kind: "tools" }
  | { kind: "fonts" };

export type Section = { id: string; title: Text; blocks: Block[] };

const p = (en: string, vi: string): Block => ({ kind: "p", text: { en, vi } });
const note = (en: string, vi: string): Block => ({ kind: "note", text: { en, vi } });
const code = (title: string, source: string): Block => ({ kind: "code", title, code: source.trim() });
const install = (framework: Framework): Block => ({ kind: "install", framework });

const CDN = "https://cdn.jsdelivr.net/npm";
// CDN examples pin the current major.minor.
const V = pkg.version.split(".").slice(0, 2).join(".");

/** Icon font files on jsDelivr (@healing-icons/font has the same version as healing-icons). */
export const FONT_DIST = `${CDN}/@healing-icons/font@${V}/dist/`;
export const fontFileUrl = (style: string) => `${FONT_DIST}healing-icons-${style}.ttf`;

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
<img src="${CDN}/healing-icons@${V}/svg/outline/heart.svg" width="24" height="24" alt="">

<style>
  .icon-heart {
    width: 24px; height: 24px;
    background: currentColor;
    mask: url(${CDN}/healing-icons@${V}/svg/outline/heart.svg) center / contain no-repeat;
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
    id: "font",
    title: { en: "Icon font", vi: "Icon font" },
    blocks: [
      p(
        "`@healing-icons/font` has every icon as a font, one per style. Type an icon's name and it turns into the icon: in Figma, Word, PowerPoint and anywhere else that supports ligatures. Each icon also has a fixed code point for Windows apps and plain HTML.",
        "`@healing-icons/font` chứa mọi icon dưới dạng font, mỗi kiểu một font. Gõ tên icon là ra icon: trong Figma, Word, PowerPoint và mọi ứng dụng hỗ trợ ligature. Mỗi icon còn có một mã ký tự cố định để dùng trong ứng dụng Windows và HTML thuần.",
      ),
      { kind: "fonts" },
      p(
        "**Install.** Windows: right-click the `.ttf` files → **Install for all users**. macOS: open each file → **Install Font**. Restart the apps that should see them; Figma in the browser needs the Figma font helper (desktop app: nothing to add).",
        "**Cài đặt.** Windows: chuột phải vào các file `.ttf` → **Install for all users**. macOS: mở từng file → **Install Font**. Mở lại các ứng dụng cần dùng; Figma trên trình duyệt cần cài thêm Figma font helper (bản desktop thì không cần).",
      ),
      p(
        "**Figma, Word, PowerPoint.** Pick a font such as **Healing Icons Outline** and type the icon's name in lowercase: `heart`, `arrow-left`, `user-plus`. Nothing shows until the name is complete; then size and color work like any text. In Word, if the name stays as text, turn on **Font → Advanced → Ligatures: Standard Only**, or type the code point (`e631`) and press `Alt` `X`.",
        "**Figma, Word, PowerPoint.** Chọn font, ví dụ **Healing Icons Outline**, rồi gõ tên icon bằng chữ thường: `heart`, `arrow-left`, `user-plus`. Gõ chưa đủ tên thì chưa hiện gì; khi đủ tên, chỉnh cỡ và màu như chữ bình thường. Trong Word, nếu tên vẫn là chữ, bật **Font → Advanced → Ligatures: Standard Only**, hoặc gõ mã ký tự (`e631`) rồi bấm `Alt` `X`.",
      ),
      p("**Web.** Install the package (or use the CDN), then use a class per icon or type the name:", "**Web.** Cài gói (hoặc dùng CDN), rồi dùng class cho từng icon hoặc gõ tên:"),
      code("terminal", "npm install @healing-icons/font"),
      code(
        "index.html",
        `
<link rel="stylesheet" href="${CDN}/@healing-icons/font@${V}/dist/healing-icons.css">
<!-- or, with a bundler: import "@healing-icons/font"; -->

<i class="hi-font-outline hi-heart" aria-hidden="true"></i>   <!-- class per icon -->
<i class="hi-font-fill" aria-hidden="true">heart</i>          <!-- ligature -->
<button><i class="hi-font-outline hi-trash" aria-hidden="true"></i> Delete</button>`,
      ),
      p(
        "`hi-font-outline`, `hi-font-outline-duo`, `hi-font-fill` and `hi-font-glyph-duo` pick the style; size and color follow `font-size` and `color`, and the [animation classes](#animations) work too. Font icons are text to a screen reader: keep `aria-hidden=\"true\"` and name icon-only buttons with `aria-label`.",
        "`hi-font-outline`, `hi-font-outline-duo`, `hi-font-fill` và `hi-font-glyph-duo` chọn kiểu; cỡ và màu theo `font-size` và `color`, dùng được cả [class hiệu ứng](#animations). Với trình đọc màn hình, icon font là chữ: giữ `aria-hidden=\"true\"` và đặt tên cho nút chỉ có icon bằng `aria-label`.",
      ),
      p(
        "**Windows apps (WinUI, WPF, UWP).** Use the code point shown in each icon's **Font** tab (also `codepoint` in `healing-icons/icons.json`). Code points never change, and the same code point is the same icon in all 4 styles.",
        "**Ứng dụng Windows (WinUI, WPF, UWP).** Dùng mã ký tự ở tab **Font** của từng icon (cũng là `codepoint` trong `healing-icons/icons.json`). Mã ký tự không bao giờ đổi, và cùng một mã là cùng một icon ở cả 4 kiểu.",
      ),
      code(
        "MainWindow.xaml",
        `
<!-- WinUI 3: copy the .ttf to Assets/ -->
<FontIcon FontFamily="/Assets/healing-icons-outline.ttf#Healing Icons Outline" Glyph="&#xE631;" />

<!-- WPF: add the .ttf as a Resource in Fonts/ -->
<TextBlock FontFamily="pack://application:,,,/Fonts/#Healing Icons Outline" Text="&#xE631;" />`,
      ),
      note(
        "**Limits.** Strokes are fixed at 1.5: use the SVGs or components to change them. The duo styles draw their faded layer as a COLRv1 color layer in the text color (Chrome, Edge, Firefox, Windows 11); Safari and apps without color fonts show the single-color version. A font loads every icon of its style (300–480 KB as WOFF2), so on the web prefer the components when you can.",
        "**Giới hạn.** Nét cố định 1.5: muốn đổi thì dùng SVG hoặc component. Kiểu duo vẽ lớp mờ bằng lớp màu COLRv1 theo màu chữ (Chrome, Edge, Firefox, Windows 11); Safari và ứng dụng không hỗ trợ font màu hiện bản một màu. Mỗi font tải toàn bộ icon của kiểu đó (300–480 KB dạng WOFF2), nên trên web hãy ưu tiên component khi có thể.",
      ),
    ],
  },
  {
    id: "tools",
    title: { en: "Editor and design tools", vi: "Công cụ cho editor và thiết kế" },
    blocks: [
      { kind: "tools" },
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
    id: "defaults",
    title: { en: "App-wide defaults", vi: "Mặc định cho cả app" },
    blocks: [
      p(
        "Set `size`, `color`, `secondaryColor`, `strokeWidth` or `absoluteStrokeWidth` once for every icon; props on an icon still win. `variant` picks the default style of `DynamicIcon`, so a whole app can switch from outline to fill in one place.",
        "Đặt `size`, `color`, `secondaryColor`, `strokeWidth` hoặc `absoluteStrokeWidth` một lần cho mọi icon; prop trên từng icon vẫn được ưu tiên. `variant` chọn kiểu mặc định cho `DynamicIcon`, nên cả app có thể đổi từ outline sang fill ở một chỗ.",
      ),
      code(
        "React / React Native",
        `
import { HealingIconsProvider } from "@healing-icons/react";

<HealingIconsProvider size={20} strokeWidth={1.75} variant="fill">
  <App />
</HealingIconsProvider>`,
      ),
      code(
        "Vue",
        `
import { createApp } from "vue";
import { createHealingIcons } from "@healing-icons/vue";

createApp(App).use(createHealingIcons({ size: 20, strokeWidth: 1.75 })).mount("#app");`,
      ),
      note(
        "In Next.js and other React Server Components setups, the provider applies to icons rendered in client components; icons in Server Components use their own props.",
        "Với Next.js và các dự án dùng React Server Components, provider áp dụng cho icon trong client component; icon trong Server Component dùng prop của chính nó.",
      ),
    ],
  },
  {
    id: "animations",
    title: { en: "Animations", vi: "Hiệu ứng chuyển động" },
    blocks: [
      p(
        "Every package ships `animations.css`. Import it once, then add a class: `hi-spin`, `hi-spin-reverse`, `hi-pulse` (spins in 8 steps), `hi-beat`, `hi-fade`, `hi-bounce`, `hi-shake`, `hi-wiggle` or `hi-float`. Try them in the icon dialog on the [library](/).",
        "Gói nào cũng có `animations.css`. Import một lần rồi thêm class: `hi-spin`, `hi-spin-reverse`, `hi-pulse` (xoay 8 nấc), `hi-beat`, `hi-fade`, `hi-bounce`, `hi-shake`, `hi-wiggle` hoặc `hi-float`. Xem thử trong hộp thoại icon ở [thư viện](/vi).",
      ),
      code(
        "React",
        `
import "@healing-icons/react/animations.css";
import { LoaderIcon, BellIcon } from "@healing-icons/react";

<LoaderIcon className="hi-spin" />
<BellIcon className="hi-wiggle" style={{ "--hi-animation-duration": "2s" }} />`,
      ),
      code(
        "index.html",
        `
<link rel="stylesheet" href="${CDN}/@healing-icons/elements@${V}/dist/animations.css">
<healing-icon name="heart" class="hi-beat"></healing-icon>`,
      ),
      p(
        "Tune them with custom properties on the icon or a parent: `--hi-animation-duration`, `--hi-animation-delay`, `--hi-animation-iteration-count`, `--hi-animation-timing`, plus `--hi-beat-scale`, `--hi-fade-opacity` and `--hi-bounce-height`. Animations stop for people who ask for reduced motion. React Native has no CSS: use `Animated` or Reanimated.",
        "Tinh chỉnh bằng biến CSS trên icon hoặc thẻ cha: `--hi-animation-duration`, `--hi-animation-delay`, `--hi-animation-iteration-count`, `--hi-animation-timing`, cùng `--hi-beat-scale`, `--hi-fade-opacity` và `--hi-bounce-height`. Hiệu ứng tự tắt với người dùng bật giảm chuyển động. React Native không có CSS: dùng `Animated` hoặc Reanimated.",
      ),
    ],
  },
  {
    id: "search",
    title: { en: "Search from code and the terminal", vi: "Tìm icon từ code và terminal" },
    blocks: [
      p(
        "The website's search (synonyms, small typos, Vietnamese, old names) is also a command and a module:",
        "Bộ tìm kiếm của website (từ đồng nghĩa, gõ sai nhẹ, tiếng Việt, tên cũ) cũng có dạng lệnh và module:",
      ),
      code(
        "terminal",
        `
npx healing-icons search shopping cart
npx healing-icons search trash --style fill --limit 5 --json`,
      ),
      code(
        "search.js",
        `
import { rankIcons } from "healing-icons/search";
import icons from "healing-icons/icons.json" with { type: "json" };

rankIcons(icons, "giỏ hàng", (icon) => icon).slice(0, 5).map((icon) => icon.name);`,
      ),
    ],
  },
  {
    id: "ai",
    title: { en: "AI coding assistants", vi: "Trợ lý lập trình AI" },
    blocks: [
      p(
        "Point your assistant at [/llms.txt](/llms.txt): it lists these docs as plain markdown ([/docs.md](/docs.md), [/llms-full.txt](/llms-full.txt)), so answers come from the current version instead of stale training data.",
        "Cho trợ lý AI đọc [/llms.txt](/llms.txt): file này liệt kê tài liệu dạng markdown ([/docs.md](/docs.md), [/llms-full.txt](/llms-full.txt)), nên câu trả lời dựa trên phiên bản hiện tại thay vì dữ liệu huấn luyện cũ.",
      ),
      p(
        "Assistants that can run commands can find icons with `npx healing-icons search <words> --json` (see above), which returns names, component names, styles and tags.",
        "Trợ lý chạy được lệnh có thể tìm icon bằng `npx healing-icons search <từ khóa> --json` (xem mục trên), kết quả gồm tên, tên component, các kiểu và tag.",
      ),
    ],
  },
  {
    id: "renamed",
    title: { en: "Renamed icons", vi: "Icon đổi tên" },
    blocks: [
      p(
        "When an icon is renamed, its old name keeps working as a deprecated alias: the old component, SVG file, `DynamicIcon` name and web component name all render the new icon, and editors strike through the old import. The icon's page lists its former names, and old links redirect. Aliases are removed only in a major version; the [changelog](/whats-new) lists every rename.",
        "Khi một icon được đổi tên, tên cũ vẫn chạy dưới dạng bí danh (deprecated): component cũ, file SVG, tên trong `DynamicIcon` và web component đều hiện icon mới, và editor gạch ngang import cũ. Trang của icon ghi các tên cũ, link cũ tự chuyển sang link mới. Bí danh chỉ bị bỏ ở phiên bản major; [nhật ký thay đổi](/vi/whats-new) ghi mọi lần đổi tên.",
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
      p(
        "Three rules cover most cases. **Decorative** (next to visible text): leave it as is. **Icon-only control** (a button or link with no text): put the name on the control with `aria-label`, not on the icon. **Status icon** (meaning without text, like a warning in a table cell): give the icon a `title`.",
        "Ba quy tắc cho hầu hết trường hợp. **Trang trí** (cạnh chữ đã hiển thị): để nguyên. **Nút chỉ có icon** (nút hoặc link không có chữ): đặt tên cho nút bằng `aria-label`, không đặt cho icon. **Icon trạng thái** (mang nghĩa mà không có chữ, như cảnh báo trong ô bảng): đặt `title` cho icon.",
      ),
      p(
        "Keep icons at least 16 px, and give interactive ones a 24 × 24 px target or larger (44 px on touch screens). Icons follow the text color, so text contrast rules apply: 3:1 against the background for icons that carry meaning. Animated icons stop for people who ask for reduced motion.",
        "Giữ icon tối thiểu 16 px, và vùng bấm của icon tương tác từ 24 × 24 px (44 px trên màn hình cảm ứng). Icon theo màu chữ nên áp dụng quy tắc tương phản: 3:1 so với nền cho icon mang ý nghĩa. Icon có hiệu ứng tự dừng với người dùng bật giảm chuyển động.",
      ),
    ],
  },
  {
    id: "design",
    title: { en: "Icon design guidelines", vi: "Nguyên tắc vẽ icon" },
    blocks: [
      p(
        "For contributors and for checking icons exported from Figma. Every icon is drawn on an **18 × 18** grid (`viewBox=\"0 0 18 18\"`) with about 1.5 units of padding for most shapes. Names are English kebab-case (`arrow-left`), one folder per style and category: `icons/<style>/<category>/<name>.svg`.",
        "Dành cho người đóng góp và để kiểm tra icon xuất từ Figma. Mọi icon được vẽ trên lưới **18 × 18** (`viewBox=\"0 0 18 18\"`), chừa khoảng 1.5 đơn vị lề cho đa số hình. Tên là tiếng Anh dạng kebab-case (`arrow-left`), mỗi kiểu và danh mục một thư mục: `icons/<style>/<category>/<name>.svg`.",
      ),
      p(
        "**Outline**: strokes only, `stroke-width=\"1.5\"`, round caps and joins, no fills. **Fill**: solid shapes; holes are cut out, not painted white. **Outline duo** and **glyph duo**: the second layer is marked `data-color=\"color-2\"` so `secondaryColor` can recolor it. Use a single color (black) everywhere else: the build turns it into `currentColor`. Avoid masks, filters, embedded images and text; convert text and strokes you want filled to outlines.",
        "**Outline**: chỉ có nét, `stroke-width=\"1.5\"`, đầu và góc nét bo tròn, không tô. **Fill**: hình đặc; chỗ rỗng phải được khoét, không tô trắng. **Outline duo** và **glyph duo**: lớp phụ gắn `data-color=\"color-2\"` để `secondaryColor` đổi màu được. Ngoài ra chỉ dùng một màu (đen): bản build tự đổi thành `currentColor`. Tránh mask, filter, ảnh nhúng và chữ; chuyển chữ và nét muốn tô thành outline.",
      ),
      p(
        "Every icon should exist in all 4 styles with the same name. The admin's SVG check (and the build) reject scripts, event handlers and missing viewBoxes, and warn about the rest of these rules.",
        "Mỗi icon nên có đủ 4 kiểu với cùng tên. Phần kiểm tra SVG trong trang admin (và bản build) chặn script, thuộc tính sự kiện và icon thiếu viewBox, đồng thời cảnh báo các quy tắc còn lại.",
      ),
    ],
  },
  {
    id: "troubleshooting",
    title: { en: "Troubleshooting", vi: "Xử lý sự cố" },
    blocks: [
      p(
        "**The icon is black or the wrong color.** Icons use `currentColor`: set `color` on the icon or a parent. An `<img>` can't inherit color; inline the SVG, use the component, or the CSS mask from [SVG files](#svg). React Native has no inherited color: pass `color`.",
        "**Icon bị đen hoặc sai màu.** Icon dùng `currentColor`: đặt `color` cho icon hoặc thẻ cha. `<img>` không kế thừa màu được; hãy chèn SVG trực tiếp, dùng component, hoặc dùng CSS mask ở mục [File SVG](#svg). React Native không kế thừa màu: truyền `color`.",
      ),
      p(
        "**`Module not found` for an icon.** Check the exact name with `npx healing-icons search <word>`; component names add `Icon` (`arrow-left` → `ArrowLeftIcon`) and each style has its own entry (`…/fill`). If an icon was renamed, the old name still works until the next major version.",
        "**Báo `Module not found` khi import icon.** Kiểm tra đúng tên bằng `npx healing-icons search <từ>`; tên component thêm `Icon` (`arrow-left` → `ArrowLeftIcon`) và mỗi kiểu có entry riêng (`…/fill`). Nếu icon đã đổi tên, tên cũ vẫn chạy tới phiên bản major tiếp theo.",
      ),
      p(
        "**Strokes look too thick or thin when scaled.** `strokeWidth` is in grid units, so it scales with `size`; add `absoluteStrokeWidth` to keep it in pixels.",
        "**Nét quá dày hoặc mỏng khi phóng to.** `strokeWidth` tính theo đơn vị lưới nên đổi theo `size`; thêm `absoluteStrokeWidth` để giữ theo pixel.",
      ),
      p(
        "**Web component shows nothing.** With a bundler, import each icon (`@healing-icons/elements/<style>/<name>`) or the lazy build; on a CDN, use `dist/lazy.js` with `type=\"module\"`. Check the browser console for a 404 on the icon file.",
        "**Web component không hiện gì.** Khi dùng bundler, import từng icon (`@healing-icons/elements/<style>/<name>`) hoặc bản lazy; qua CDN, dùng `dist/lazy.js` với `type=\"module\"`. Xem console của trình duyệt có lỗi 404 file icon không.",
      ),
      p(
        "**Animations don't play.** Import `animations.css` from your package, and check that the operating system isn't set to reduce motion.",
        "**Hiệu ứng không chạy.** Import `animations.css` từ gói bạn dùng, và kiểm tra hệ điều hành không bật giảm chuyển động.",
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
