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
- npm Publishing access: chỉ cho 2FA + Trusted Publishing (không token). Phát hành: GitHub Actions → Release (hoặc `gh workflow run release.yml -f bump=minor`).
- `npm audit` báo 5 lỗi high: đều là `braces` trong eslint-config-next (chỉ dev, chưa có bản vá). Không chạy `npm audit fix --force` (hạ eslint-config-next xuống 14).
- Thương hiệu: logo PNG 512px ở `apps/web/public/logo.png` (header dùng `unoptimized` để không bị nén mờ; cũng dùng cho ảnh OG) + `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico` tạo từ PNG. Người dùng không muốn dùng bản SVG. Nền xanh hero (`.hero-glow`) nằm ngoài khung max-w nên tràn hết chiều ngang. Màu Emerald (Tailwind emerald 50–950), token trong `globals.css`: sáng `--accent` 700 #047857 (chữ trắng AA), tối 400 #34D399 với chữ 950; `--brand` 500 #10B981 chỉ để trang trí. Nút nền accent dùng `text-on-accent`, không dùng `text-white`.
- Web UI/animation: thành phần dùng chung ở `components/ui.tsx` (Segmented có pill trượt, `toast()`, `copyText()`, icon nhỏ); keyframes + class `anim-*`, `icon-card`, `press`, `skeleton` trong `globals.css` (tôn trọng prefers-reduced-motion). Dialog: ←/→ chuyển icon, xem trước 16–48px. Tên danh mục hiển thị qua `categoryLabel()` ("AR & VR"). Hero có dải icon trôi (`IconMarquee`).
- Web: ZIP chọn được nhiều style (chip "Styles" trong thanh chọn; nhiều style → healing-icons/<style>/<name>.svg).
- Ý tưởng tiếp theo: Svelte/Angular nếu có người cần. (Tên miền riêng: chưa làm, không đề xuất.)
