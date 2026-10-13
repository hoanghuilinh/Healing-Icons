import Link from "next/link";
import type { ReactNode } from "react";
import { PageShell } from "@/components/SiteChrome";
import { getIcon } from "@/lib/icon-data";
import { docsPath, type Lang } from "@/lib/i18n";
import { customizeSvg } from "@/lib/svg-tools";

type Style = "outline" | "outline-duo" | "fill" | "glyph-duo";

/** An icon from the set, inline. Colors default to currentColor, so they follow the surrounding text. */
function I({ name, style = "outline", size = 20, color, secondary, strokeWidth }: { name: string; style?: Style; size?: number; color?: string; secondary?: string; strokeWidth?: number }) {
  const svg = getIcon(name)?.svgs[style];
  if (!svg) throw new Error(`Showcase: ${name} is missing in ${style}`);
  const markup = customizeSvg(svg, { color, secondaryColor: secondary, strokeWidth }).replace("<svg ", `<svg width="${size}" height="${size}" aria-hidden="true" `);
  return <span className="inline-flex shrink-0" dangerouslySetInnerHTML={{ __html: markup }} />;
}

const TEXT = {
  en: {
    title: "Showcase",
    sub: "Interfaces built with Healing Icons. Every icon here is from the set, rendered with its real SVG.",
    uses: "Uses",
    cta: "Use them in your project",
    cards: {
      sidebar: ["App navigation", "Outline for the menu, fill for the current page."],
      tabs: ["Mobile tab bar", "Outline at rest, fill when selected."],
      settings: ["Settings", "Glyph-duo with a different color per row via secondaryColor."],
      toolbar: ["Editor toolbar", "Outline at 18px with a thinner stroke (strokeWidth 1.25)."],
      features: ["Feature cards", "Outline-duo in the brand color."],
      alerts: ["Alerts", "Fill icons in status colors."],
    },
    nav: ["Home", "Inbox", "Calendar", "Reports", "Team", "Settings"],
    tabs: ["Home", "Explore", "Saved", "Profile"],
    settings: [
      ["Notifications", "Sounds, badges"],
      ["Privacy & security", "Passcode, Face ID"],
      ["Appearance", "Dark mode"],
      ["Wi-Fi", "Home network"],
      ["Payments", "Visa •••• 4242"],
    ],
    features: [
      ["Fast", "Tree-shaken: ship only the icons you use."],
      ["Every stack", "React, Vue, Svelte, Angular, React Native, HTML."],
      ["4 styles", "Outline, duo and fill variants of each icon."],
    ],
    alerts: [
      ["Saved", "Your changes are live."],
      ["Heads up", "Your trial ends in 3 days."],
      ["Payment failed", "Check your card details."],
      ["New version", "Healing Icons has new icons."],
    ],
  },
  vi: {
    title: "Showcase",
    sub: "Giao diện làm bằng Healing Icons. Mọi icon ở đây đều lấy từ bộ icon, hiển thị bằng SVG thật.",
    uses: "Dùng",
    cta: "Dùng trong dự án của bạn",
    cards: {
      sidebar: ["Menu ứng dụng", "Outline cho menu, fill cho trang đang mở."],
      tabs: ["Thanh tab di động", "Outline khi chưa chọn, fill khi được chọn."],
      settings: ["Cài đặt", "Glyph-duo, mỗi dòng một màu nhờ secondaryColor."],
      toolbar: ["Thanh công cụ soạn thảo", "Outline cỡ 18px, nét mảnh hơn (strokeWidth 1.25)."],
      features: ["Thẻ tính năng", "Outline-duo màu thương hiệu."],
      alerts: ["Thông báo", "Icon fill theo màu trạng thái."],
    },
    nav: ["Trang chủ", "Hộp thư", "Lịch", "Báo cáo", "Nhóm", "Cài đặt"],
    tabs: ["Trang chủ", "Khám phá", "Đã lưu", "Cá nhân"],
    settings: [
      ["Thông báo", "Âm thanh, huy hiệu"],
      ["Quyền riêng tư", "Mật mã, Face ID"],
      ["Giao diện", "Chế độ tối"],
      ["Wi-Fi", "Mạng ở nhà"],
      ["Thanh toán", "Visa •••• 4242"],
    ],
    features: [
      ["Nhanh", "Tree-shake: chỉ đóng gói icon bạn dùng."],
      ["Mọi nền tảng", "React, Vue, Svelte, Angular, React Native, HTML."],
      ["4 kiểu", "Mỗi icon có bản outline, duo và fill."],
    ],
    alerts: [
      ["Đã lưu", "Thay đổi đã được áp dụng."],
      ["Lưu ý", "Bản dùng thử còn 3 ngày."],
      ["Thanh toán lỗi", "Kiểm tra lại thông tin thẻ."],
      ["Phiên bản mới", "Healing Icons có thêm icon mới."],
    ],
  },
};

function Card({ title, note, uses, children, span = "" }: { title: string; note: string; uses: string; children: ReactNode; span?: string }) {
  return (
    <figure className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-surface ${span}`}>
      <div className="flex flex-1 items-center justify-center bg-background p-6 sm:p-8">{children}</div>
      <figcaption className="border-t border-line px-5 py-3.5">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">
          {uses}: {note}
        </p>
      </figcaption>
    </figure>
  );
}

export function ShowcasePage({ lang }: { lang: Lang }) {
  const x = TEXT[lang];
  const navIcons = ["house", "inbox", "calendar", "chart-bar", "users", "gear"];
  const tabIcons = ["house", "compass", "heart", "user"];
  const settingIcons: [string, string][] = [
    ["bell", "#f59e0b"],
    ["shield", "#10b981"],
    ["moon", "#6366f1"],
    ["wifi", "#0ea5e9"],
    ["credit-card", "#ec4899"],
  ];
  const tools = ["text-bold", "text-italic", "text-underline", "text-align-left", "link", "image", "paperclip", "undo", "redo"];
  const featureIcons = ["bolt", "globe", "sparkle"];
  const alertIcons: [string, string][] = [
    ["circle-check", "#059669"],
    ["triangle-warning", "#d97706"],
    ["circle-xmark", "#dc2626"],
    ["circle-info", "#2563eb"],
  ];

  return (
    <PageShell lang={lang} alternate={lang === "vi" ? "/showcase" : "/vi/showcase"}>
      <div className="py-10">
        <h1 className="anim-rise-in text-3xl font-semibold tracking-tight sm:text-4xl">{x.title}</h1>
        <p className="anim-rise-in mt-3 max-w-2xl text-lg text-muted" style={{ animationDelay: "60ms" }}>
          {x.sub}
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Card title={x.cards.sidebar[0]} note={x.cards.sidebar[1]} uses={x.uses}>
            <nav aria-label={x.cards.sidebar[0]} className="w-56 rounded-xl border border-line bg-surface p-2 text-sm shadow-sm">
              {x.nav.map((label, i) => (
                <span
                  key={label}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 ${i === 0 ? "bg-accent-soft font-medium text-accent" : "text-muted"}`}
                >
                  <I name={navIcons[i]} style={i === 0 ? "fill" : "outline"} size={18} />
                  {label}
                </span>
              ))}
            </nav>
          </Card>

          <Card title={x.cards.tabs[0]} note={x.cards.tabs[1]} uses={x.uses}>
            <div className="w-72 rounded-[28px] border border-line bg-surface px-3 pt-3 pb-4 shadow-sm">
              <div className="mb-3 h-28 rounded-2xl bg-background" />
              <div className="grid grid-cols-4">
                {x.tabs.map((label, i) => (
                  <span key={label} className={`flex flex-col items-center gap-1 text-[11px] ${i === 2 ? "text-accent" : "text-muted"}`}>
                    <I name={tabIcons[i]} style={i === 2 ? "fill" : "outline"} size={22} />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <Card title={x.cards.settings[0]} note={x.cards.settings[1]} uses={x.uses}>
            <ul className="w-64 divide-y divide-line rounded-xl border border-line bg-surface text-sm shadow-sm">
              {x.settings.map(([label, detail], i) => (
                <li key={label} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${settingIcons[i][1]}1f` }}>
                    <I name={settingIcons[i][0]} style="glyph-duo" size={18} color={settingIcons[i][1]} secondary={settingIcons[i][1]} />
                  </span>
                  <span className="flex-1">
                    <span className="block font-medium">{label}</span>
                    <span className="block text-xs text-muted">{detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title={x.cards.toolbar[0]} note={x.cards.toolbar[1]} uses={x.uses} span="md:col-span-2">
            <div className="w-full max-w-lg overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
              <div className="flex flex-wrap items-center gap-0.5 border-b border-line p-1.5">
                {tools.map((name, i) => (
                  <span key={name} className="flex items-center">
                    {(i === 3 || i === 4 || i === 7) && <span className="mx-1 h-5 w-px bg-line" />}
                    <span className={`flex h-8 w-8 items-center justify-center rounded-md ${i === 0 ? "bg-accent-soft text-accent" : "text-muted"}`}>
                      <I name={name} size={18} strokeWidth={1.25} />
                    </span>
                  </span>
                ))}
              </div>
              <div className="space-y-2 p-4">
                <div className="h-3 w-4/5 rounded bg-background" />
                <div className="h-3 w-3/5 rounded bg-background" />
                <div className="h-3 w-2/3 rounded bg-background" />
              </div>
            </div>
          </Card>

          <Card title={x.cards.features[0]} note={x.cards.features[1]} uses={x.uses}>
            <div className="grid w-full max-w-xs gap-2.5">
              {x.features.map(([title, body], i) => (
                <div key={title} className="flex gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm">
                  <span className="text-accent">
                    <I name={featureIcons[i]} style="outline-duo" size={24} />
                  </span>
                  <span className="text-sm">
                    <span className="block font-medium">{title}</span>
                    <span className="block text-muted">{body}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title={x.cards.alerts[0]} note={x.cards.alerts[1]} uses={x.uses} span="md:col-span-2 xl:col-span-3">
            <div className="grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
              {x.alerts.map(([title, body], i) => (
                <div key={title} className="flex gap-3 rounded-xl border border-line bg-surface p-3 text-sm shadow-sm">
                  <I name={alertIcons[i][0]} style="fill" size={20} color={alertIcons[i][1]} />
                  <span>
                    <span className="block font-medium">{title}</span>
                    <span className="block text-muted">{body}</span>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <p className="mt-10">
          <Link
            href={docsPath(lang)}
            className="press inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-on-accent shadow-sm hover:bg-accent-strong"
          >
            {x.cta} →
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
