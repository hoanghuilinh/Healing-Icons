# Quy tắc chuyển động (bản nháp, chờ Linh duyệt)

Linh duyệt 08/12/2026 hai hướng: bản đầu làm bằng CSS/SVG (không Lottie) và Healing có bộ quy tắc chuyển động riêng, không giống Iconly. Con số cụ thể dưới đây là đề xuất, chốt sau khi Linh trả lời 4 câu hỏi ở `docs/HANDOFF.md` và chọn mẫu ở trang tham khảo.

## Tham khảo đã đo (Iconly, 3.879 animation, 08/12/2026)
- Lottie 512x512, 60 fps, mọi animation dài đúng 1,5 giây, trung bình 4 layer.
- Kiểu chuyển động (một animation có thể có nhiều kiểu): phóng to / thu nhỏ 3.509, dịch chuyển 2.545, xoay 1.791, vẽ nét (trim path) 1.423, biến hình (path morph) 1.123, hiện dần 261.
- Easing gần như toàn bộ là ease-in-out mặc định của After Effects (bezier 0.33, 0, 0.67, 1 và 0.17, 0, 0.83, 1).
- Style: Light (nét) 3.169, Two-Tone 710.
- Two-Tone (710): lớp phụ là layer opacity 40%. 535 file có lớp phụ chuyển động, 26 đứng yên, 149 không tách lớp phụ. Lớp phụ chủ yếu phóng to / thu nhỏ, xoay, dịch chuyển, hiện dần; ít biến hình hơn lớp chính. Thời điểm: 50% chạy cùng lúc lớp chính, 33% trễ hơn (trung vị 50 ms), 16% sớm hơn. Thời lượng phần chuyển động thực: lớp phụ 600 ms, lớp chính 650 ms (trong khung 1,5 giây).
- File gốc: `references/iconly-animations/` (không commit), tải lại bằng `python3 scripts/references-iconly.py animations`. Trang xem mẫu (riêng tư): https://claude.ai/artifact/C56C6LQXNHhmtKz98TxXsS

## Đề xuất cho Healing
| Thông số | Đề xuất | Lý do |
|---|---|---|
| Công nghệ | CSS keyframes trên SVG inline, phần tử đánh dấu `data-part` | Nhẹ, đổi màu theo `currentColor` và `--hi-c2`, không cần thư viện |
| Thời lượng | 400 đến 800 ms (Iconly 1.500 ms) | Icon trong giao diện cần phản hồi nhanh; 1,5 giây hợp minh hoạ hơn |
| Easing | 2 đường: `cubic-bezier(0.22, 1, 0.36, 1)` (ra mềm) cho xoay, trượt, vẽ nét; `cubic-bezier(0.34, 1.56, 0.64, 1)` (nảy nhẹ) cho bounce, pulse | Ít lựa chọn thì cả bộ đồng nhất |
| Preset | `draw`, `rotate`, `bounce`, `wiggle`, `pulse`, `slide` (đã khai báo ở `src/lib/motion-types.ts`) | Gán theo danh mục, icon quan trọng mới làm riêng |
| Không làm | Biến hình đường vẽ (path morph) ở bản đầu | CSS không morph path tốt; cần Lottie hoặc thư viện, để Đợt 3 |
| Trợ năng | Tắt hết khi `prefers-reduced-motion: reduce` | WCAG 2.3.3 |
| Duo | Lớp `tint` (color-2) chạy cùng lúc hoặc trễ 50 ms, chủ yếu phóng to hoặc hiện dần; không biến hình | Theo số đo Two-Tone của Iconly: phần lớn cùng lúc, khi trễ thì khoảng 50 ms |
| Phân phần | 20 icon thử nghiệm đã có `partMap` ở `motion/` | Xem `motion/README.md` |

## Token CSS (Linh duyệt 08/12/2026)
Mọi animation dùng chung 4 token, đổi một chỗ là cả bộ đổi nhịp. Giá trị hiện là đề xuất; Linh chốt ở trang thử (https://claude.ai/artifact/Ta1uBotGhQkdngibQs7JA6, mục Token CSS, nút Copy token).
```css
:root {
  --hi-motion-duration: 600ms;
  --hi-motion-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --hi-motion-ease-bounce: cubic-bezier(0.34, 1.56, 0.64, 1);
  --hi-motion-lag: 50ms; /* lớp màu phụ Duo */
}
```

## Trên website (đề xuất, chờ Linh chốt kiểu kích hoạt)
- Lưới icon: rê chuột hoặc chạm vào ô thì icon chạy một lần; công tắc "Animation" trên thanh công cụ (lưu `localStorage`), tắt thì lưới đứng yên.
- `prefers-reduced-motion: reduce`: luôn đứng yên, không phụ thuộc công tắc.

## Lưu ý kỹ thuật
- Animation dùng `transform-box: fill-box` để xoay / co giãn quanh chính phần đó. Phần tử SVG có sẵn thuộc tính `transform` (192 file nguồn, ví dụ khung `envelope` Outline: `translate(18 18) rotate(180)`) bị lệch chỗ khi gắn `fill-box`. Khi build animation: gộp (bake) `transform` vào toạ độ bằng SVGO `convertTransform` cho các file có phân phần, hoặc không gắn `fill-box` cho phần tử có `transform`.
