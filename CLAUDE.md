# Healing Icons

## Bối cảnh
- Project được làm trên 2 máy (công ty và nhà), đồng bộ qua GitHub.
- Tên icon luôn bằng tiếng Anh, kebab-case. Icon nằm ở `icons/<style>/<category>/<name>.svg`.
- Cấu trúc + luồng hoạt động: xem README.md.

## Lệnh
- `npm run dev`: build icon + chạy web local (admin ghi vào `icons/`).
- `npm run build`: build gói npm + website (giống CI/Vercel).

## Lưu ý kỹ thuật
- `apps/web` dùng Next.js 16 (Cache Components bật). Đọc `node_modules/next/dist/docs/` trước khi sửa code Next.
- `packages/healing-icons/scripts/build.mjs` sinh `dist/`, `svg/`, `icons.json` (không commit các file này).
- Web đọc dữ liệu icon từ `healing-icons/icons.json`, nên phải build package trước.

## Hạn token
- GITHUB_TOKEN (Vercel, dùng cho admin) hết hạn 10/01/2027: tạo token mới (fine-grained, repo Healing-Icons, Contents: Read and write) rồi cập nhật trên Vercel.

## Quy trình
- Bắt đầu phiên: `git pull`.
- Kết thúc phiên: commit + `git push`, cập nhật mục "Đang làm dở" bên dưới.

## Đang làm dở
- Đã deploy Vercel (https://healing-icons.vercel.app) và publish npm healing-icons@0.2.0.
- Release workflow dùng npm Trusted Publishing (đã cấu hình, không còn npm token nào). Lần Release tới là lần đầu chạy bằng Trusted Publishing.
- Nên bật 2FA cho tài khoản npm.
