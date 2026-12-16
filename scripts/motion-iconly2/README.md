# Chép chuyển động Iconly theo từng bộ phận

Linh quyết định 10/12/2026: icon có mẫu Iconly tương tự làm chuyển động giống nhất có thể. Số đo từng khung (xoay, dời, phóng, vẽ nét) chỉ ghi vào `references/iconly-parts.json` (không commit). `remake.cjs` làm lại thành keyframe lò xo của Healing (giữ nhịp chính, bỏ chi tiết từng khung, làm tròn, đoạn về nghỉ dùng lò xo) ở `motion/keyframes/remade.json`; số đo, file và đường vẽ Iconly không vào repo hay gói (Linh duyệt 16/12/2026). Sau đó chạy `npm run motion:clip -- <tên> --fit` để chuyển động không vượt khung.

Cần: `references/iconly-animations/` (tải lại: `python3 scripts/references-iconly.py icons`) và `assign.json` của `scripts/references-match` (biến `WORK`, mặc định `/tmp/hl-match`).

```bash
npm run motion:iconly -- airplay,wrench     # đo vào references/, làm lại thành remade.json + motion/<tên>.json
node scripts/motion-iconly2/extract.cjs airplay --ref airplay=3357   # đổi mẫu
npm run icons
node scripts/motion-iconly2/compare.cjs airplay,wrench           # reports/iconly-compare.png: hàng Iconly cạnh 4 style
npm run motion:check
```

Cách làm (`extract.cjs`):
1. Mở mẫu bằng lottie-web trong Chromium, đo từng path qua mọi khung: ma trận, điểm theo tham số từng đoạn cong, độ dài, có hiện không (tính cả mặt nạ, khung bao trong suốt).
2. Căn khung Iconly vào khung Healing theo hộp bao Outline; mỗi phần tử Healing gán vào path hoặc đoạn con (subpath) Iconly gần nhất. Tên bộ phận `l<path>` hoặc `l<path>s<đoạn>`.
3. Mỗi khung: cùng cấu trúc thì khớp affine theo điểm tương ứng (nét thẳng: xoay, dời, chỉ phóng theo trục khi nằm ngang / dọc); nét bị cắt thì thành vẽ nét `d`; nét dài thêm thì giữ hình; đổi hình thì theo hộp bao; lớp ẩn thì mượn lớp khác cùng hình, không có thì thu nhỏ về 0.
4. Tách thành `r`, `tx`, `ty`, `sx`, `sy`, `d` quanh tâm bộ phận, bỏ khung thẳng hàng, kết thúc đúng tư thế nghỉ. Thời lượng theo mẫu (thường 1,1 đến 1,5 giây).

Giới hạn: Healing không kéo dài nét quá hình gốc, không biến hình (tròn thành vuông), không có mặt nạ; các đoạn đó chỉ xấp xỉ.
