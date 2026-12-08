# HANDOFF

Trạng thái dự án và việc tiếp theo. Cập nhật cuối mỗi phiên.

## Trạng thái (08/12/2026)
- Repo làm lại từ đầu (PR #25, đã merge 08/12/2026), web đang chạy ở https://healing-icons.vercel.app. Bản cũ giữ ở nhánh `legacy-final`.
- Đợt 1 đã lên web: khung Next.js + shadcn, pipeline icon, trang chủ, `/icons` (lưới virtualize, tìm kiếm, màu, style, cỡ, chọn nhiều tải ZIP, hộp thoại), `/icons/<tên>`, `/icons/category/<slug>`, `/docs`.
- Dữ liệu icon hiện tại: bộ icon có sẵn từ repo cũ (3.504 icon, `glyph-duo` đã đổi thành `fill-duo`) và tag cũ (`data/tags.json`). Sẽ được thay bằng zip của Linh (mirror: zip là nguồn duy nhất).

## Quyết định đã chốt
| Ngày | Quyết định | Lý do |
|---|---|---|
| 08/12/2026 | Làm lại từ đầu, đè lên repo `Healing-Icons` | Giữ tên repo, project Vercel, địa chỉ web; bản cũ ở nhánh `legacy-final` |
| 08/12/2026 | Style thứ 4 tên `fill-duo` (bỏ `glyph-duo`) | Theo brief của Linh |
| 08/12/2026 | Zip là nguồn icon mới hoàn toàn | Theo brief; icon không có trong zip sẽ bị xoá |
| 08/12/2026 | Giữ tag tìm kiếm cũ | Khớp theo tên icon |
| 08/12/2026 | Build tĩnh (`output: "export"`), website tiếng Anh | Brief yêu cầu build tĩnh; thư viện cho người dùng quốc tế |
| 08/12/2026 | Chưa làm gói npm, Skill, Submit, Partners, Icon sets | Ngoài phạm vi Đợt 1 |

## Việc Linh cần làm
- ~~Vercel Root Directory~~: đã để trống (08/12/2026; ở Project Settings, Build and Deployment). Còn lại: xoá biến môi trường cũ `ADMIN_PASSWORD`, `GITHUB_TOKEN`, `GITHUB_REPO` và biến OAuth.
- GitHub: xoá OAuth App "Healing Icons Admin", token fine-grained cũ, fork `hoanghuilinh/raycast-extensions` (proxy của phiên cloud không cho Claude xoá).
- Khi rảnh: VS Code Marketplace (Remove extension), rút plugin Figma khỏi duyệt. Gói npm cũ để nguyên.
- Gửi zip icon (`<style>/<category>/<name>.svg`).

## Việc tiếp theo
1. Khi có zip: chạy `npm run icons:import -- <zip>` (chạy thử), gửi Linh báo cáo + ảnh xem trước, Linh duyệt rồi `--apply`, bổ sung tag cho icon mới, PR.
   Lệnh đã có (08/12/2026): nhận thư mục hoặc zip, tự hiểu tên thư mục kiểu Figma (`Outline Duo`, `Glyph Duo`, `AR & VR`), so sánh SVG sau chuẩn hoá, báo icon mới / vẽ lại / xoá / đổi danh mục / nghi đổi tên / thiếu style / danh mục khác nhau giữa các style.
2. Đợt 2: animation (chờ Linh gửi kỳ vọng và tham khảo).
