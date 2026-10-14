# Healing Icons

## Bối cảnh
- Project được làm trên 2 máy (công ty và nhà), đồng bộ qua GitHub.
- Tên icon luôn bằng tiếng Anh, kebab-case. Icon nằm ở `icons/<style>/<category>/<name>.svg`.
- Cấu trúc + luồng hoạt động: xem README.md.
- Bộ icon thuộc quyền của dự án, được phép public (MIT). Không cần nêu vấn đề bản quyền/nguồn gốc icon.
- Người dùng giao tiếp bằng tiếng Việt.

## Lệnh
- `npm run dev`: build icon + chạy web local (admin ghi vào `icons/`).
- `npm run build`: build gói npm + website (giống CI/Vercel).

## Lưu ý kỹ thuật
- `apps/web` dùng Next.js 16 (Cache Components bật). Đọc `node_modules/next/dist/docs/` trước khi sửa code Next.
- Dev server đôi khi giữ CSS cũ (cache Turbopack + loader Tailwind): sửa `globals.css` mà không thấy đổi thì dừng dev, xóa `apps/web/.next/dev`, chạy lại. Build production không bị.
- `packages/healing-icons/scripts/build.mjs` sinh `dist/`, `svg/`, `icons.json` (không commit các file này).
- Web đọc dữ liệu icon từ `healing-icons/icons.json`, nên phải build package trước.
- Tag tìm kiếm ở `icons/tags.json` (dùng chung mọi style); admin sửa được.
- Local: cần `apps/web/.env.local` với `ADMIN_PASSWORD=...` (không commit). Không có GITHUB_TOKEN thì admin ghi thẳng vào `icons/`.
- Admin trên website commit thẳng lên GitHub, nên luôn `git pull` trước khi làm.
- Vercel (gói Hobby) chặn deploy nếu tác giả commit không phải chủ dự án. Mỗi máy phải đặt cho repo này: `git config user.email hoanghuilinh123@gmail.com` (máy công ty mặc định dùng email công ty → "Deployment was blocked"). Vercel cũng bỏ qua commit không đụng tới `apps/web` ("Skipped - Not affected").

## Hạn token
- GITHUB_TOKEN (Vercel, dùng cho admin) hết hạn 10/01/2027: tạo token mới (fine-grained, repo Healing-Icons, Contents: Read and write) rồi cập nhật trên Vercel.

## Quy trình
- Bắt đầu phiên: `git pull`.
- Kết thúc phiên: commit + `git push`, cập nhật mục "Đang làm dở" bên dưới.

## Đang làm dở
- Website: https://healing-icons.vercel.app (admin: /admin). npm: healing-icons.
- Đã xong: tag tìm kiếm (web + admin + icons.json trong gói), Trusted Publishing cho npm (không còn npm token), 2FA tài khoản npm.
- 13/10/2026: Vue 3 (`healing-icons/vue`, `healing-icons/vue/<style>`, build ra `dist/vue/`), phát hành healing-icons@0.4.0. Web: chọn nhiều icon → tải ZIP; tab React/Vue trong dialog; URL chia sẻ được (`?q=&style=&category=&icon=`); ảnh Open Graph (`app/opengraph-image.tsx`); phím `/` để tìm; login sai chờ 1s.
- Release giờ tạo annotated tag (git tag -a) nên tag vX.Y.Z được push. Đã bổ sung tag v0.2.0, v0.3.0.
- npm thường mất 10–20 phút mới hiện bản mới sau khi Release. Web nhắc tới tính năng gói mới thì chỉ push sau khi npm đã có bản đó.
- 13/10/2026: tách gói xong, phát hành 0.6.0 cho cả 3 gói `healing-icons` (SVG + metadata), `@healing-icons/react`, `@healing-icons/vue` (org npm `healing-icons`); release.yml publish cả 3 cùng version qua Trusted Publishing (mỗi gói đã cài Trusted Publisher, quyền npm publish). Publishing access: `healing-icons` chỉ 2FA + Trusted Publishing; 2 gói @healing-icons/* người dùng chọn giữ "2FA hoặc granular token" (không đổi). Phát hành: GitHub Actions → Release (hoặc `gh workflow run release.yml -f bump=minor`).
- Phụ thuộc (13/10/2026, PR #7): TypeScript 7 (`npm run typecheck` chạy tsc của apps/web; TS 5.9 vẫn nằm ở node_modules gốc do typescript-eslint/vue kéo vào — test/types của gói dùng bản này), ESLint 10 (plugin react/jsx-a11y/import khai peer ≤9 nhưng rule vẫn chạy đúng), @types/node giữ theo Node 24 (dependabot bỏ qua major), Actions checkout/setup-node v7.
- `npm audit` báo 5 lỗi high: đều là `braces` trong eslint-config-next (chỉ dev, chưa có bản vá). Không chạy `npm audit fix --force` (hạ eslint-config-next xuống 14).
- Thương hiệu: logo PNG 512px ở `apps/web/public/logo.png` (header dùng `unoptimized` để không bị nén mờ; cũng dùng cho ảnh OG) + `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico` tạo từ PNG. Người dùng không muốn dùng bản SVG. Nền xanh hero (`.hero-glow`) nằm ngoài khung max-w nên tràn hết chiều ngang. Màu Emerald (Tailwind emerald 50–950), token trong `globals.css`: sáng `--accent` 700 #047857 (chữ trắng AA), tối 400 #34D399 với chữ 950; `--brand` 500 #10B981 chỉ để trang trí. Nút nền accent dùng `text-on-accent`, không dùng `text-white`.
- Web UI/animation: thành phần dùng chung ở `components/ui.tsx` (Segmented có pill trượt, `toast()`, `copyText()`, icon nhỏ); keyframes + class `anim-*`, `icon-card`, `press`, `skeleton` trong `globals.css` (tôn trọng prefers-reduced-motion). Dialog: ←/→ chuyển icon, xem trước 16–48px. Tên danh mục hiển thị qua `categoryLabel()` ("AR & VR"). Hero có dải icon trôi (`IconMarquee`).
- Web: ZIP chọn được nhiều style (chip "Styles" trong thanh chọn; nhiều style → healing-icons/<style>/<name>.svg).
- Tên miền riêng: chưa làm, không đề xuất. Không làm nhóm "nội dung bộ icon" (đổi tên icon có số, cân danh mục, lint icon, tag tiếng Việt, request icon).
- Repo GitHub đang PRIVATE (website + README có link GitHub → 404 với người ngoài). Chờ người dùng quyết định có public không.
- Dữ liệu web: `scripts/copy-data.mjs` ghi `public/data/<style>.<hash>.json` + `lib/data-manifest.json` (không commit); `vercel.json` cache `/data/*` 1 năm immutable.
- Gói (từ đợt E): 7 gói cùng version — `healing-icons` + `@healing-icons/{react,vue,svelte,angular,react-native,elements}`; release.yml lặp qua biến COMPONENT_PACKAGES. build.mjs nhận `--only=react,…` (Vercel và `npm run dev` chỉ build react: `npm run build:web`). Angular: sửa `src/angular/source/healing-icon.ts` rồi chạy `node packages/healing-icons/scripts/compile-angular.mjs` (cài Angular + TS 6 vào thư mục tạm) và commit file đã biên dịch. React Native: peer react-native/react-native-svg để optional để npm không cài RN vào monorepo; test dùng stub. Workspaces gốc chỉ còn `packages/*` + `apps/web` (các extension cài riêng).
- Gói: runtime React/Vue ở `packages/healing-icons/src/` (build chép sang dist/); `DynamicIcon` dùng map 2 tầng `dist/dynamic-imports.js` → `dynamic-imports/<style>.js`. CHANGELOG ở `packages/healing-icons/CHANGELOG.md` — thêm dòng vào `## Unreleased`; Release workflow chạy `scripts/changelog.mjs` rồi tạo GitHub Release. `LICENSE` ở gốc + bản copy trong `packages/healing-icons/`.

## Việc tiếp theo (cập nhật 14/10/2026)
- Đợt E đã phát hành 13/10/2026: healing-icons 0.7.0 + 6 gói @healing-icons/* (PR #11 đã merge, website có /docs, /showcase). 4 gói mới đã cài Trusted Publisher (có tích "Allow npm publish"). Riêng @healing-icons/angular là 0.7.1: npm xử lý gói này rất lâu (~1 giờ mới hiện bản mới), lúc đó tưởng lỗi nên publish thêm 0.7.1 cùng nội dung; lần Release sau tất cả lại về một version. Gặp lại thì cứ chờ, đừng publish thêm.
- Tài khoản npm: 2FA bằng Security Key (Windows Hello). Publish tay: `npm publish --access public --auth-type=web` trong terminal tương tác (Terminal panel), người dùng bấm link + vân tay/PIN.
- Thư viện Figma: đã dựng xong 2 file (13/10/2026); khi có icon mới thì chạy lại "Build library" (plugin dev đã import trên máy người dùng) rồi Publish.
- 13/10/2026: VS Code extension đã lên Marketplace (publisher "hoanghuilinh", tạo bằng tài khoản Microsoft hoanghuilinh123@gmail.com): https://marketplace.visualstudio.com/items?itemName=hoanghuilinh.healing-icons-vscode — bản mới: tăng version trong apps/vscode-extension/package.json, `npm run package`, upload .vsix ở marketplace.visualstudio.com/manage. Plugin Figma đã gửi duyệt lên Community (id 1691872209571203513, tác giả "Linh (Product Designer)"; ảnh listing ở apps/figma-plugin/assets). Figma bắt buộc tài khoản bật 2FA (đã bật, dùng app). Raycast: đã gửi PR https://github.com/raycast/extensions/pull/32299 (13/10/2026, author Raycast "hoang_huy_linh", chờ Raycast duyệt; góp ý của reviewer sửa trong apps/raycast-extension rồi chạy lại `npm run publish` — lệnh này cập nhật cùng PR). Ảnh Store: `node tools/raycast-screenshot.mjs <ảnh> healing-icons-N x y w h`.
- 14/10/2026: đã chạy thử CI trên ubuntu-26.04 (`gh workflow run ci.yml -f runner=ubuntu-26.04`) → xanh toàn bộ, nên ubuntu-latest chuyển sang 26 từ 19/10 không cần sửa gì.
- 14/10/2026: Raycast PR — đã sửa 3 góp ý của Greptile (đẩy thẳng lên nhánh `ext/healing-icons` của fork hoanghuilinh/raycast-extensions bằng `gh api` contents, không cần `npm run publish`); Greptile duyệt lại 5/5. Chờ người của Raycast duyệt (tới 15 ngày làm việc). Chưa trả lời/resolve các luồng góp ý của bot (người dùng chưa quyết).
- CI có job `extensions`: test VS Code extension, `node apps/figma-plugin/check.mjs` (manifest, cú pháp code.js/ui.html, URL trong allowedDomains), Raycast `ray lint` + `ray build -e dist`.
- VS Code extension phát hành bằng workflow `release-vscode.yml` (`gh workflow run release-vscode.yml -f bump=patch`, thêm `-f dry_run=true` để chỉ test + đóng gói): tăng version, đăng Open VSX nếu có secret `OVSX_PAT`, tag `vscode-vX.Y.Z`, GitHub Release (không đánh dấu Latest) kèm .vsix → người dùng tự upload lên marketplace.visualstudio.com/manage. Không dùng VSCE_PAT vì Azure DevOps bỏ global PAT từ 1/12/2026 (thay thế là Entra ID/Azure — quá nặng).
- Open VSX: tạm gác (xem Backlog).
- Website: mục "In your editor and design tools" (trang chủ `#tools` + /docs#tools) đọc từ `apps/web/lib/integrations.ts`; Raycast/Figma đang `live: false` → khi Store duyệt thì đổi thành `true` (URL đã điền sẵn: raycast.com/hoang_huy_linh/healing-icons, figma.com/community/plugin/1691872209571203513).
- Trình đọc màn hình: checklist ở `apps/web/SCREEN-READER.md`; CHỜ người dùng chạy NVDA và gửi kết quả. Lúc chuẩn bị đã sửa lỗi Ctrl+K trên hộp thoại icon (Esc đóng cả 2 lớp, focus rơi về body, Tab lọt ra ngoài, đóng trễ 180 ms đóng nhầm icon mới) + e2e.
- Node: cài qua winget (`winget upgrade --id OpenJS.NodeJS.LTS --exact`). Máy công ty đã lên 24.20.0 (14/10/2026), hết cảnh báo EBADENGINE của Angular 22 (cần ≥24.15) — máy nhà cũng nên ≥24.15. npm 11.19 cảnh báo `install-scripts` cho `unrs-resolver` (gói của eslint-import-resolver) — chỉ là cảnh báo, lint vẫn chạy; không cần approve.

## Backlog (tạm gác 14/10/2026 — chỉ làm khi người dùng nhắc)
- **Open VSX** (đã có tài khoản open-vsx.org, đăng nhập GitHub "hoanghuilinh"; chưa có namespace). Còn lại: (1) người dùng ký Publisher Agreement: Profile → Log in with Eclipse (tài khoản Eclipse, ô GitHub Username = `hoanghuilinh`) → Agree; (2) tạo namespace `hoanghuilinh` (nút + ở NAMESPACES); (3) Trusted Publishers: repo `hoanghuilinh/Healing-Icons`, workflow `release-vscode.yml`, không environment. Sau đó Claude: sửa release-vscode.yml dùng `ovsx publish --trusted-publishing` + `permissions: id-token: write`, bỏ OVSX_PAT/create-namespace; chạy `gh workflow run release-vscode.yml -f bump=patch` (→ 0.1.1, upload .vsix lên Marketplace); đổi `live: true` link Open VSX trong `apps/web/lib/integrations.ts`. Nếu form Trusted Publisher không như trên thì dùng Access Token → secret `OVSX_PAT` (workflow hiện tại đã hỗ trợ). Thông tin trusted publishing chỉ từ nguồn thứ ba — đối chiếu form thật.
- **NVDA (5.3)**: người dùng chạy checklist `apps/web/SCREEN-READER.md`, gửi kết quả theo mẫu cuối file; Claude sửa.
- **Raycast PR** (raycast/extensions#32299): chờ Raycast duyệt; khi có góp ý của người review thì sửa trong apps/raycast-extension + đẩy lên PR. Chưa quyết: trả lời/Resolve 3 luồng góp ý của Greptile. Khi được merge: đổi `live: true` cho Raycast trong integrations.ts.
- **Figma Community** (plugin 1691872209571203513): chờ email duyệt; khi duyệt đổi `live: true` cho Figma trong integrations.ts.
- **Repo GitHub private**: chờ người dùng quyết public hay không (link GitHub trên npm/Marketplace/Figma/website đang 404 với người ngoài).
- Số icon lệch giữa style (fill 3503, glyph-duo 3504, outline 3503, outline-duo 3502) — chỉ báo, thuộc nhóm "nội dung bộ icon" người dùng đã gạt.

## Lộ trình cải tiến (đã duyệt 13/10/2026)
Đợt A (nền tảng): [x] 7.1 LICENSE [x] 7.2 CI lint+typecheck [x] 4.1 cache data [x] 7.5 Dependabot [x] 8.4 README/CONTRIBUTING/issue templates [x] 2.7 CHANGELOG + GitHub Releases
Đợt B (gói npm, đã phát hành 0.5.0): [x] 2.1 giảm dung lượng (tách gói: `healing-icons` = SVG + metadata, `packages/react` → @healing-icons/react, `packages/vue` → @healing-icons/vue; cùng version) [x] 2.2 import từng icon [x] 2.3 IconName + DynamicIcon [x] 2.4 strokeWidth/absoluteStrokeWidth [x] 2.6 test gói (`npm test`, node:test + test/types)
Đợt C (website): [x] 3.1 trang /icons/<name> (prerender 1 icon/danh mục, còn lại render lần đầu + cache; sitemap/robots) [x] 3.2 tìm kiếm chịu lỗi gõ + đồng nghĩa + tiếng Việt (lib/search.ts, test/search.test.ts) [x] 3.3 tùy chỉnh rồi tải (IconDetails: màu, nét, PNG/SVG/data URI/CSS) [x] 3.4 yêu thích/gần đây/bộ sưu tập (lib/saved-icons.ts, ?set=a,b,c) [x] 3.5 so sánh 4 style (ô style trong IconDetails) [x] 3.6 Ctrl+K (CommandPalette) + phím mũi tên trong lưới (roving tabindex) [x] 3.7 What's new (/whats-new, /vi/whats-new; history.json + released-icons.txt do Release cập nhật) [x] 3.8 song ngữ (/ và /vi, lib/i18n.ts, I18nProvider) + nút sáng/tối (ThemeToggle) [-] 4.2 thu nhỏ data (bỏ: đã nén br 300–500 KB/style + cache 1 năm; bỏ xmlns chỉ lợi vài KB mà làm hỏng SVG copy ra) [x] 4.3 content-visibility thay cho virtualization [x] 4.4 Lighthouse CI (apps/web/lighthouserc.json; 95–100 cả 4 hạng mục) [x] 4.5 PWA (app/manifest.ts, public/sw.js — đổi VERSION trong sw.js khi sửa) [x] 5.1–5.2 a11y (lưới phím mũi tên, aria-live, axe trong e2e) [~] 5.3 thử trình đọc màn hình thật (checklist apps/web/SCREEN-READER.md, chờ người dùng chạy NVDA) [x] 7.3 test (node:test + Playwright e2e trong CI) [x] 7.4 Vercel Analytics + Speed Insights (đã bật 13/10/2026); Sentry: người dùng tạm bỏ qua
Đợt D (admin): [x] 6.1 đăng nhập GitHub (OAuth App "Healing Icons Admin", env chỉ ở Production; đã chạy 13/10/2026; ADMIN_PASSWORD chỉ còn ở Preview nên website chính chỉ đăng nhập GitHub) [x] 6.2 thay đổi qua PR (ADMIN_CHANGES=pr ở Production + token có quyền Pull requests — đã bật 13/10/2026, PR #6 chạy đúng; admin tạo nhánh admin/…, merge PR mới lên website) [x] 6.3 kiểm tra/sửa SVG (lib/svg-lint.ts) [x] 6.4 gợi ý tag bằng Claude (lib/suggest-tags.ts, cần ANTHROPIC_API_KEY — người dùng KHÔNG bật vì tốn phí; thay vào đó gửi folder SVG trong phiên Claude Code, Claude xem icon, gợi ý tag rồi ghi icons/tags.json + chép SVG vào icons/<style>/<category>/, chạy test rồi commit) [x] 6.5 giới hạn sai mật khẩu + nhật ký qua commit trailer/PR [x] 6.6 thao tác hàng loạt (PATCH /api/admin/icons) [x] 7.6 preview cho PR (Vercel tự làm)
Đợt F (14/10/2026, đã duyệt 1–7): [x] 1 thử CI Ubuntu 26 [x] 2 Dependabot (#8–#10 gộp vào 1 commit) [x] 3 CI cho Raycast + Figma [~] 4 Open VSX (workflow xong; Backlog) [x] 5 workflow phát hành VS Code extension [x] 6 mục Tích hợp trên web [~] 7 NVDA (checklist xong; Backlog)
Đợt E (mở rộng): [x] 2.5 Svelte/Angular/React Native/Web Components/sprite/CDN (@healing-icons/svelte, /angular, /react-native, /elements; `npx healing-icons sprite` + `healing-icons/sprite`; sprite đầy đủ không đưa vào gói vì +9 MB) [x] 8.1 trang tài liệu (/docs, /vi/docs; nội dung ở lib/docs.ts) [x] 8.2 thư viện Figma (2 file đã dựng bằng plugin 13/10/2026; publish library trong Assets) [x] 8.3 tiện ích VS Code (apps/vscode-extension) / Raycast (apps/raycast-extension) / Figma plugin (apps/figma-plugin) — chưa publish [x] 8.5 showcase (/showcase: giao diện mẫu dựng từ icon thật; chưa có người dùng bên ngoài)
