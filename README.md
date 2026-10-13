# Healing Icons

Website: https://healing-icons.vercel.app (admin: /admin)

Thư viện icon gồm 3 phần:

| Phần | Vị trí | Mô tả |
| --- | --- | --- |
| Icon gốc | `icons/<style>/<category>/<name>.svg` | Nguồn duy nhất. 4 style: outline, outline-duo, fill, glyph-duo |
| Gói npm | `packages/healing-icons` + `packages/<khung>` | `healing-icons` (SVG, metadata, CLI sprite) + `@healing-icons/react`, `vue`, `svelte`, `angular`, `react-native`, `elements`; build script nằm trong `packages/healing-icons` |
| Website | `apps/web` | `/` thư viện cho mọi người tìm kiếm, `/admin` quản lý (thêm/xóa icon) |

## Chạy local

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # rồi đặt ADMIN_PASSWORD
npm run dev                                     # http://localhost:3000, admin: /admin
```

Khi chạy local (không có `GITHUB_TOKEN`), admin ghi thẳng vào folder `icons/`. Nhớ commit + push sau đó.

## Luồng hoạt động khi đã deploy

1. Admin thêm/xóa icon trên `/admin` (chọn style + danh mục) → server tạo commit vào `icons/` trên GitHub.
2. Vercel thấy commit mới → tự build lại website (~1–2 phút).
3. Khi muốn phát hành bản npm mới: GitHub → Actions → **Release** → Run workflow.

## Cài đặt một lần

### Vercel
- Import repo, **Root Directory** = `apps/web` (lệnh build đã có trong `apps/web/vercel.json`).
- Environment Variables: `ADMIN_PASSWORD`, `GITHUB_TOKEN` (fine-grained token, repo này, quyền *Contents: Read and write*), `GITHUB_REPO=hoanghuilinh/Healing-Icons`.

### npm
- Gói đã có trên npm: https://www.npmjs.com/package/healing-icons
- Publish bằng Trusted Publishing (không cần token): npmjs.com → healing-icons → Settings → Trusted Publisher → GitHub Actions, repo `hoanghuilinh/Healing-Icons`, workflow `release.yml`.
- Phát hành bản mới: GitHub → Actions → **Release** → Run workflow.

## Tag tìm kiếm
- Lưu ở `icons/tags.json`: `{ "<tên icon>": ["tag", ...] }`, dùng chung cho mọi style.
- Sửa trên admin: bấm vào tên icon để sửa tag, hoặc nhập tag khi đăng tải. Xóa icon thì tag cũng bị xóa.
- Trang thư viện tìm theo tên, tag và danh mục; khớp tên được xếp trước.

## Quy tắc icon
- Tên file, style, danh mục: chỉ `a-z`, `0-9`, `-`, tiếng Anh. Một tên chỉ xuất hiện 1 lần trong mỗi style.
- Bắt buộc có `viewBox`. Không chứa script/sự kiện.
- Icon một màu tự đổi sang `currentColor` (đổi màu theo CSS); icon nhiều màu giữ nguyên màu.
- Lớp phụ của icon duo đánh dấu `data-color="color-2"`, đổi màu riêng bằng prop `secondaryColor`.
