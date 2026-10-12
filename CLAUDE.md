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

## Hạn token
- GITHUB_TOKEN (Vercel, dùng cho admin) hết hạn 10/01/2027: tạo token mới (fine-grained, repo Healing-Icons, Contents: Read and write) rồi cập nhật trên Vercel.

## Quy trình
- Bắt đầu phiên: `git pull`.
- Kết thúc phiên: commit + `git push`, cập nhật mục "Đang làm dở" bên dưới.

## Đang làm dở
- Website: https://healing-icons.vercel.app (admin: /admin). npm: healing-icons.
- Đã xong: tag tìm kiếm (web + admin + icons.json trong gói), Trusted Publishing cho npm (không còn npm token), 2FA tài khoản npm.
- 12/10/2026: Release v0.3.0 (có tag) chạy thành công trên GitHub Actions, nhưng npm có thể mất >10 phút mới hiện bản mới. Kiểm tra: `npm view healing-icons versions`. Nếu chưa có 0.3.0, xem npm → Staged Packages.
- Sau khi 0.3.0 lên: npm → healing-icons → Settings → Publishing access → chọn "disallow bypass 2fa tokens (recommended)".
- Ý tưởng tiếp theo: hỗ trợ Vue, tải nhiều icon thành zip, tên miền riêng.
