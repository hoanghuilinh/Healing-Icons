# HANDOFF mẫu cho dự án mới

Rút từ dự án Healing Icons (08/12 đến 10/12/2026). Dán vào dự án mới, sửa phần cần thiết, rồi tách thành `CLAUDE.md` (quy tắc lâu dài), `docs/ui-rules.md` (quy tắc giao diện) và `docs/HANDOFF.md` (trạng thái, việc tiếp theo).

## 1. Stack và phiên bản

| Thành phần | Phiên bản | Lý do chọn |
|---|---|---|
| Next.js (App Router, Turbopack) | 16.5.1 | SSG / static export, route sinh ảnh OG, sitemap, robots có sẵn |
| React, React DOM | 19.3.1 | Đi cùng Next 16 |
| TypeScript | 5.x | Type cho cả app lẫn script |
| Tailwind CSS (+ `@tailwindcss/turbopack`) | 4.3.3 | Cấu hình bằng CSS (`@theme`), không cần `tailwind.config` |
| shadcn/ui (CLI `shadcn`) | 4.24.1 | Component nằm trong repo, sửa được; preset `b1HXwyDE8`, style `radix-rhea`, base `neutral`, menu Default, accent Subtle |
| radix-ui | 1.8.4 | Nền của shadcn, trợ năng tốt |
| class-variance-authority | 0.7.1 | Variant cho component |
| `cn` | 0.5.2 | Hàm `cn` của shadcn bản mới (thay clsx + tailwind-merge) |
| tw-animate-css | 1.4.0 | Animation cho Dialog, Sheet, Popover |
| next-themes | 0.4.6 | Sáng / tối bằng class `.dark` |
| sonner | 2.0.8 | Toast |
| @vercel/analytics | 2.0.1 | Thống kê, gói Hobby miễn phí |
| ESLint (+ `eslint-config-next`) | 10 / 16.5.1 | Bắt lỗi React 19 (setState trong effect, hook) |
| Font | Inter (`--font-sans`, subset `latin` + `vietnamese`), Geist Mono | Qua `next/font/google`, đọc tốt tiếng Việt |
| Node | >= 22.6 (CI dùng 24) | Chạy script `.ts` thẳng bằng `--experimental-strip-types`, không cần ts-node |
| Hosting | Vercel Hobby | Tự deploy khi push `main`, preview mỗi PR |

- Chỉ thêm thư viện khi thật cần, ghi lý do vào bảng "Quyết định đã chốt". Healing Icons cố ý không dùng GSAP / Framer Motion (0 KB thư viện chuyển động).
- Icon: dùng gói `@healing-icons/react` (bộ của Linh). Không dùng Lucide, Heroicons, Font Awesome, Material, emoji.

## 2. Cấu trúc thư mục và quy ước đặt tên

```
src/
  app/            route (page.tsx, layout.tsx, not-found.tsx, sitemap.ts, robots.ts, og/)
  components/     component của dự án, PascalCase.tsx (SiteHeader.tsx, IconDetail.tsx)
  components/ui/  component shadcn, kebab-case.tsx (button.tsx); chỉ sửa khi đổi chung
  lib/            logic thuần, kebab-case.ts (svg-tools.ts, stored-state.ts, site.ts)
  generated/      file sinh lúc build, không commit
scripts/          script Node .ts (chạy bằng npm run), kebab-case
data/             JSON nguồn có commit (changelog.json, tags.json...)
docs/             HANDOFF.md, history.md, ui-rules.md, launch/
public/           file tĩnh
references/       tài liệu tham khảo tải về, nằm trong .gitignore
reports/          báo cáo sinh ra (chỉ commit báo cáo cần đọc lại)
.github/workflows/
```

- File: component PascalCase, còn lại kebab-case. Mỗi file một component chính.
- Component, type: PascalCase. Hàm, biến: camelCase. Hằng số dùng chung: UPPER_SNAKE (`CONTAINER`, `ICON_COLORS`).
- Hook tự viết: `useXxx` (`useStoredState`).
- Khoá localStorage có tiền tố dự án: `hi:style`, `hi:color`.
- Class: chỉ class Tailwind và token shadcn. Class CSS tự viết (hiếm) đặt trong `@layer components` của `globals.css`, kebab-case, chọn theo `data-*` (`.icon-tint[data-icon-color]`).
- Sự kiện analytics: snake_case (`copy_svg`, `download_png`), kèm thuộc tính ngắn (`from`, `framework`).
- Nhánh git: `claude/<chủ-đề>`. Alias import: `@/components`, `@/lib`, `@/components/ui`.
- Khung trang dùng chung một hằng `CONTAINER` (`mx-auto w-full max-w-7xl px-4 sm:px-6`) trong `src/lib/site.ts`.

## 3. shadcn và Tailwind

**Theme, token màu**
- Token ở `src/app/globals.css`: `:root` (sáng), `.dark` (tối), `@theme inline` ánh xạ sang class (`--color-primary: var(--primary)`).
- Chỉ dùng token qua class: `bg-background`, `bg-muted`, `text-muted-foreground`, `bg-primary`, `border-border`.
- Cấm trong component: hex, `oklch()` viết tay, class màu Tailwind có sẵn (`text-blue-600`), `style={{ color }}`. Ngoại lệ nào cũng phải ghi vào `ui-rules.md`.
- `primary` để trung tính (đen ở nền sáng, gần trắng ở nền tối), chỉ dùng cho hành động chính.
- Thêm màu thương hiệu: tạo token riêng (`--brand` ở `:root` và `.dark`, rồi `--color-brand` trong `@theme inline`), chỉ để trang trí nhỏ.
- `--muted-foreground` sáng đã chỉnh từ mặc định lên `oklch(0.52 0 0)` để đạt 4.5:1 trên cả `bg-background` lẫn `bg-muted`. Không làm nhạt chữ thêm bằng `opacity-*`.
- Bo góc theo `--radius` (0.625rem). Khối lớn `rounded-3xl`, ô và ô nhập `rounded-xl` / `rounded-2xl`. Spacing bội số 4px.

**Dark mode**
- `next-themes` với `attribute="class"`; `@custom-variant dark (&:is(.dark *));`.
- Chỉ một chỗ đổi theme (`ThemeToggle`). Mọi màu tự đổi nhờ token, không viết `dark:` cho màu trừ khi thật cần.

**Mở rộng component**
- Thêm bằng `npx shadcn add <tên>`. `shadcn add` tự import `lucide-react`: đổi ngay sang icon của Linh.
- Muốn biến thể mới thì thêm variant vào `cva` trong file `ui/`, không chép component ra bản thứ hai.
- Component ghép (SegmentedControl, CodeCopy) đặt ở `src/components/`, dựng từ component `ui/`.
- Ghi bảng "việc gì dùng component nào" trong `docs/ui-rules.md`: Button default cho hành động chính, outline cho phụ, ghost `size="icon"` cho nút icon, Tooltip cho gợi ý nút icon, `toast` cho thông báo, Dialog / Sheet / Popover...

## 4. Lưu ý và lỗi đã gặp

**Next 16, React 19**
- Next 16 khác dữ liệu huấn luyện của AI: đọc `node_modules/next/dist/docs/` trước khi viết code (`AGENTS.md` do `next dev` sinh, commit luôn để cây sạch).
- `typecheck` = `next typegen && tsc --noEmit` (thiếu `typegen` thì type route lỗi).
- Static export (`output: "export"`, `trailingSlash: true`, `images.unoptimized`) chưa hỗ trợ `cacheComponents`.
- Đọc localStorage ở trang tĩnh: dùng `useSyncExternalStore` (render đầu dùng mặc định), không `setState` trong `useEffect` (lệch hydration, ESLint báo lỗi).

**Vercel**
- Hobby chặn deploy nếu tác giả commit không phải chủ project: luôn commit bằng email của Linh (kể cả commit do GitHub Actions tạo).
- Route sinh ảnh phải có đuôi file (`/og/<tên>.png`) thì Vercel mới trả `image/png`.
- Ảnh OG nhiều thì nén ngay lúc sinh (sharp, PNG bảng màu: 143 MB còn 40 MB). `postbuild` vô dụng vì Vercel lấy kết quả build của Next.
- File xác minh Search Console dạng `.html` trong `public/` cần rewrite trong `vercel.json` khi bật `trailingSlash`. Không bao giờ xoá file này.
- URL không có `/` cuối bị chuyển hướng 2 lần (Next thêm `/` trước khi Vercel đọc `vercel.json`). Chấp nhận được, không cần sửa.
- Build có nhiều trang sinh sẵn mất khoảng 10 phút: chờ, không push lại.

**Giao diện, trợ năng (axe 0 lỗi)**
- Tabs: mỗi tab luôn có `TabsContent` (`forceMount`, ẩn bằng `data-[state=inactive]:hidden`) để `aria-controls` đúng.
- Nút trong Popover (có `aria-expanded`) dùng `aria-pressed`, không dùng `role="radio"`.
- Tiêu đề không nhảy cấp (h1 rồi h2). Khung code / bảng cuộn được thì có `tabIndex={0}`.
- 375px: 6 tab tràn ngang, nên gộp bằng `SegmentedControl` bên trong một tab. Bảng 2 cột dùng `table-fixed` + `[overflow-wrap:anywhere]` thay vì cuộn ngang.
- Câu hướng dẫn theo loại màn hình: `pointer-fine:` (chuột: "Hover…") và cảm ứng ("Tap…").
- Tôn trọng `prefers-reduced-motion`: máy bật giảm chuyển động thì đứng yên.

**Gói npm, CI (nếu dự án có phát hành gói)**
- Dùng npm Trusted Publishing (OIDC), không cần token. Repo private thì phải `--provenance=false` và bỏ trường `repository`.
- Có smoke test cài gói vào dự án trống và chạy trong Chromium; thử cả trường hợp sai để chắc test bắt được lỗi.
- Workflow lỗi thì tự mở issue (hoặc comment vào issue đang mở) để không bị sót.
- Đổi tên hoặc xoá thứ gì có URL công khai: thêm redirect và để build tự dừng nếu thiếu.

**Phiên Claude trên cloud**
- Proxy chặn GraphQL (`gh pr ...`): dùng REST (`gh api repos/...`).
- Proxy chặn: xoá nhánh remote, đổi Settings repo, mở URL preview của Vercel. Mấy việc này Linh làm tay (Claude gửi link). Bật sẵn "Automatically delete head branches" ngay khi tạo repo.
- Máy cloud bị thu hồi: thứ gì cần giữ phải commit hoặc đẩy lên kho riêng (`references/` thì tải lại bằng script).

**Thói quen tránh lỗi**
- Trước khi đề xuất gì, kiểm tra xem đã có chưa (từng đề xuất một việc đã chạy sẵn).
- Kiểm tra trước commit, mọi lệnh phải không ra kết quả:
  ```bash
  grep -rnE "#[0-9a-fA-F]{3,8}\b" src/components src/app --include=*.tsx
  grep -rnE "(text|bg|border)-(red|green|blue|emerald|slate|gray|zinc|amber|orange|pink|violet)-[0-9]" src/components src/app
  grep -rn "lucide-react" src
  grep -rn $'\xe2\x80\x94' src docs README.md CLAUDE.md
  ```

## 5. Quy trình làm việc Linh và Claude

**Linh giao việc**
- Gửi brief hoặc góp ý ngắn, kèm file (SVG, zip, ảnh chụp) khi cần.
- Duyệt bằng một câu: "Duyệt tất cả theo đề xuất của bạn". Nghĩa là làm hết các mục trong "Đề xuất thêm" gần nhất.
- Việc lớn: Claude đề xuất kế hoạch, chờ duyệt. Việc nhỏ: cứ làm.
- Claude được tự merge, tự chạy Release, tự kiểm tra, không cần Linh thao tác thêm.
- Với thứ cần duyệt bằng mắt (nhiều mục), Claude làm trang duyệt (artifact) có nút Ổn / Cần sửa và Copy kết quả; Linh dán kết quả lại vào chat.

**Claude báo cáo**
- Tiếng Việt, ngắn gọn, thuật ngữ kỹ thuật giữ tiếng Anh. Không dùng dấu gạch ngang dài.
- Nói rõ cái gì đã xong và đã kiểm tra, cái gì chưa thử thật, cái gì bị chặn và vì sao.
- Báo cáo chi tiết từng mục, không tóm tắt mơ hồ (ví dụ báo cáo icon: tên, danh mục, style đã có kèm đường dẫn, style còn thiếu).
- Việc Linh phải tự làm trên dịch vụ ngoài: gửi link thẳng tới đúng trang cài đặt, không chỉ tả đường đi.
- Luôn kết thúc bằng **Đề xuất thêm**: 2 đến 4 cải tiến, mỗi mục có lý do ngắn.
- Thay đổi giao diện: chụp 375px và 1280px, sáng và tối; chạy axe-core, phải 0 lỗi.
- Nhắc việc định kỳ cho Linh bằng tác vụ hẹn giờ báo về điện thoại (kiểm tra web hằng ngày, nhắc việc đang chờ).

**Commit, PR**
- Mỗi việc một nhánh `claude/<chủ-đề>`, PR nháp.
- Chờ CI (lint, typecheck, build, Vercel) xanh hết rồi mới chuyển ready và squash merge, xong xoá nhánh local.
- Tác giả commit: tên và email của Linh. Cuối commit có dòng `Co-Authored-By` của Claude.
- Lời commit và PR viết tiếng Việt, ngắn, nói thay đổi gì và vì sao.

**Tài liệu**
- `CLAUDE.md`: quy tắc lâu dài, lệnh, mở đầu phiên (`git pull`, đọc `CLAUDE.md` rồi `docs/HANDOFF.md`). Mọi thứ cần biết nằm trong repo, không dựa vào bộ nhớ phiên cũ.
- `docs/ui-rules.md`: quy tắc giao diện. Sửa file này trước, rồi mới code.
- `docs/HANDOFF.md`: ngắn, gồm Trạng thái, Quyết định đã chốt (bảng ngày, quyết định, lý do), Việc Linh cần làm (Nên làm sớm, Khi có thời gian, Hẹn ngày, Ghi nhớ), Việc tiếp theo.
- `docs/history.md`: phần dài và cũ chuyển sang đây.
- Cuối mỗi phiên cập nhật HANDOFF.

## 6. KHÔNG mang sang

- Toàn bộ quy trình icon: `icons/`, `scripts/icons-*.ts`, `icons:import`, quy ước style Outline / Fill / Duo, độ mờ lớp duo, `data/tags.json`, `data/renamed.json`.
- Chuyển động: `motion/`, lò xo, Lottie, `motion:*`, trang duyệt lò xo, tham khảo Iconly (`references/`, kho `healing-references`).
- 3 gói npm `@healing-icons/*` và các workflow Release, Packages drift / auto / weekly (trừ khi dự án mới cũng phát hành gói).
- Quy tắc giao diện riêng của web icon: lưới ô 104px, sidebar danh mục, toolbar dính, phím tắt, bảng màu icon `ICON_COLORS`, `--hi-c2`, footer ẩn ở trang duyệt.
- Bố cục theo icons.kubai.design và credit Kubai (chỉ được phép cho Healing Icons).
- Màu `brand` emerald (chọn theo logo Healing Icons): dự án mới chọn theo nhận diện riêng.
- `UiIcon` + `scripts/ui-icons.ts` (dựng từ file SVG gốc): dự án mới dùng gói `@healing-icons/react`.
- Website tiếng Anh, Docs song ngữ, danh sách sự kiện analytics: quyết định lại theo khán giả của dự án mới.
- File xác minh Google, redirect trong `vercel.json`, tên project Vercel, các tác vụ hẹn giờ hiện có.
- Repo private với `--provenance=false`: chỉ cần nếu dự án mới cũng private và có phát hành gói.
