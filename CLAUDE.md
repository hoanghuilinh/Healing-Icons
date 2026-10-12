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

## Quy trình
- Bắt đầu phiên: `git pull`.
- Kết thúc phiên: commit + `git push`, cập nhật mục "Đang làm dở" bên dưới.

## Đang làm dở
- Folder gốc `Healing Icon/` (bản copy ban đầu) đã chép sang `icons/`, có thể xóa thủ công.
- Cần xác nhận bản quyền bộ icon trước khi public (định dạng giống bộ Nucleo: viewBox 18, data-color="color-2", id "nc-...").
- Chưa deploy Vercel, chưa publish npm (cần NPM_TOKEN).
