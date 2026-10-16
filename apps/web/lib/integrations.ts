// Editor and design tools, shown on the home page and in /docs#tools.
// A tool (or a link) with live: false is hidden until its store approves it; flip it to true then.
// Links are https URLs, or "/docs#…" for a docs section (shown in the page's language).
import type { Text } from "./docs.ts";

export type ToolLink = { label: Text; url: string; live: boolean };
export type Tool = {
  id: string;
  name: string;
  /** Healing Icons icon shown on the card (outline style). */
  icon: string;
  text: Text;
  links: ToolLink[];
  /** Shown as a terminal snippet in the docs. */
  install?: string;
};

export const TOOLS: Tool[] = [
  {
    id: "vscode",
    name: "VS Code",
    icon: "code-editor",
    text: {
      en: "Search icons with previews and insert them as code for the file you're in (`Ctrl` `Alt` `I`), with the import added. Hover an icon name to see it.",
      vi: "Tìm icon có ảnh xem trước và chèn code đúng với file đang mở (`Ctrl` `Alt` `I`), tự thêm dòng import. Rê chuột lên tên icon để xem icon.",
    },
    links: [
      {
        label: { en: "VS Code Marketplace", vi: "VS Code Marketplace" },
        url: "https://marketplace.visualstudio.com/items?itemName=hoanghuilinh.healing-icons-vscode",
        live: true,
      },
      {
        label: { en: "Open VSX (Cursor, Windsurf, VSCodium)", vi: "Open VSX (Cursor, Windsurf, VSCodium)" },
        url: "https://open-vsx.org/extension/hoanghuilinh/healing-icons-vscode",
        live: false,
      },
    ],
    install: "code --install-extension hoanghuilinh.healing-icons-vscode",
  },
  {
    // Installs from the GitHub repo (.claude-plugin/marketplace.json): goes live when the repo is public.
    id: "claude-code",
    name: "Claude Code",
    icon: "terminal",
    text: {
      en: "Agent skills: `/healing-icons:suggest-icon` finds the right icon for an idea, `/healing-icons:add-icon` adds it to your code with the package you already use.",
      vi: "Agent skill: `/healing-icons:suggest-icon` tìm icon hợp với một ý tưởng, `/healing-icons:add-icon` thêm icon vào code bằng gói bạn đang dùng.",
    },
    links: [
      {
        label: { en: "Plugin on GitHub", vi: "Plugin trên GitHub" },
        url: "https://github.com/hoanghuilinh/Healing-Icons/tree/main/plugins/healing-icons",
        live: false,
      },
    ],
    install: "claude plugin marketplace add hoanghuilinh/Healing-Icons && claude plugin install healing-icons@healing-icons",
  },
  {
    id: "raycast",
    name: "Raycast",
    icon: "command",
    text: {
      en: "Search icons from anywhere, then copy or paste the SVG, the JSX or the import for your framework.",
      vi: "Tìm icon ở bất cứ đâu, rồi copy hoặc dán SVG, JSX hay dòng import cho framework của bạn.",
    },
    links: [
      {
        label: { en: "Raycast Store", vi: "Raycast Store" },
        url: "https://www.raycast.com/hoang_huy_linh/healing-icons",
        live: false,
      },
    ],
  },
  {
    id: "font",
    name: "Icon font",
    icon: "text-a",
    text: {
      en: "Install the fonts, then type an icon's name in Figma, Word or PowerPoint and it turns into the icon. Also CSS classes for the web and code points for WinUI and WPF.",
      vi: "Cài font rồi gõ tên icon trong Figma, Word hay PowerPoint là ra icon. Có cả class CSS cho web và mã ký tự cho WinUI, WPF.",
    },
    links: [{ label: { en: "Download and set up", vi: "Tải và cài đặt" }, url: "/docs#font", live: true }],
  },
  {
    id: "figma",
    name: "Figma",
    icon: "vector",
    text: {
      en: "Search and insert icons in Figma, FigJam and Slides with the style, size and color you pick, or build a component library from the whole set.",
      vi: "Tìm và chèn icon trong Figma, FigJam và Slides với kiểu, kích thước, màu tùy chọn, hoặc dựng thư viện component từ cả bộ icon.",
    },
    links: [
      {
        label: { en: "Figma Community", vi: "Figma Community" },
        url: "https://www.figma.com/community/plugin/1691872209571203513",
        live: false,
      },
    ],
  },
];

/** The tools that are available now, each with only its live links. */
export const liveTools = (): Tool[] =>
  TOOLS.map((tool) => ({ ...tool, links: tool.links.filter((link) => link.live) })).filter((tool) => tool.links.length > 0);
