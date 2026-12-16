---
name: icon-motion
description: Làm hoặc sửa chuyển động (animation) cho icon Healing Icons: chọn bộ phận, gán data-part, viết keyframe lò xo, quy tắc "đi theo", kiểm tra bằng motion:check / motion:verify / motion:sheet. Dùng mỗi khi Linh nhờ làm, sửa, duyệt animation icon hoặc nhập icon mới cần chuyển động.
---

# Làm chuyển động cho icon Healing

Đọc `docs/HANDOFF.md` (quyết định đã chốt về animation) trước khi làm. Mọi số đo ở đây là của Healing, tự viết.

## 1. Nguyên tắc chuyển động
1. **Chuyển động như vật thật.** Hỏi trước: vật này thật sự động thế nào? Chuông lắc quanh móc treo, cửa xoay quanh bản lề, cờ phất từ cán, mỏ neo rơi rồi lắc, búa lấy đà rồi gõ. Gốc xoay (`o`) đặt đúng chỗ vật bám vào (móc, bản lề, đế, lỗ treo), không đặt bừa ở tâm.
2. **Lò xo, không easing cứng.** Bộ phận bị đẩy lệch rồi lò xo về. Dùng `kick` (lệch rồi về), `squash` (co giãn rồi về) trong `scripts/motion-springs/gen.py`; độ nảy chọn theo tên ở `motion/springs.json`:
   - `snappy` 0,3: lật, trượt, thứ cứng.
   - `bouncy` 0,5: bộ phận chính.
   - `wobbly` 0,7: bộ phận treo, mềm, đi theo.
   - `shake` 0,8: rung, va chạm (búa gõ, sấm).
3. **Quy tắc "đi theo" (follow-through, Linh duyệt 15/12/2026).** Bộ phận gắn vào hoặc treo trên bộ phận chính (quả lắc chuông, cán ô, tay nắm cửa, lá cờ, chao đèn, đầu búa):
   - bắt đầu trễ 40 đến 160 ms so với bộ phận chính (thường 60 đến 90 ms);
   - biên độ lớn hơn bộ phận chính và nảy nhiều hơn (`wobbly` hoặc `shake`);
   - vẫn kết thúc đúng tư thế nghỉ, cùng lúc hoặc sau bộ phận chính tối đa 100 ms.
   Viết bằng `chase(leader, gain, dur, lag, rest, hz, damp, relative, scale)` trong `gen.py` (mô phỏng vật lý, Linh duyệt 15/12/2026): bộ phận là khối nặng gắn lò xo đuổi theo `gain x (leader - rest)` trễ `lag` ms, tự vượt đà và lắng, rồi đổi thành keyframe tại các điểm đổi chiều. Gợi ý: `hz` 2,4 đến 3,4 cho bộ phận treo (lắc chậm), 4 đến 4,5 cho bộ phận cứng (đầu búa); `damp` 0,25 đến 0,35. `rest=1` khi leader là scale; `scale=1` khi track trả về là scale; `relative=True` khi bộ phận đã mang chuyển động của leader (qua root hoặc cùng track) và chỉ cần phần cộng thêm (cờ, chao đèn, đầu búa). Xoay quanh một điểm khác gốc của mình: `turn_about()` đổi thành dịch `tx`, `ty`. `follow()` (canh tay) vẫn còn cho trường hợp đơn giản.
4. **Ngắn, một lượt.** 600 đến 1.000 ms, không tự lặp (loop chỉ là lựa chọn của người dùng ở bản xuất). Mỗi lượt dừng đúng tư thế nghỉ: khung cuối phải giống hệt icon tĩnh (không xoay 180° với icon không đối xứng, không để bộ phận lệch).
5. **Không ra khỏi khung.** viewBox 18 x 18: phần vượt ra bị cắt khi hiển thị. Linh không cho phép vượt khung dù chỉ một chút, không làm kiểu bay ra rồi quay lại, không dùng `overflow: visible` (15/12/2026). Đo bằng `npm run motion:clip -- <tên>` (phải 0 icon vượt khung); với icon làm tay thì sửa biên độ hoặc gốc xoay trong `gen.py`. Preset và icon tự sinh: `npm run motion:clip -- --fit` tự thu biên độ (`motion/fit.json`, trường `fit` của spec: xoay, dịch nhân fit; scale lệch khỏi 1 nhân fit; xoay trọn vòng thì giữ góc, thu nhỏ hình khi đang xoay, vì thu góc sẽ dừng ở tư thế nghiêng). Icon vẽ chạm mép (rộng hoặc cao đủ 18) thì thu tới 0,1 vẫn vượt: chuyển sang kiểu nhấn vào trong (scale 1 > 0,86 > 1, 650 ms) trong `motion/keyframes/inward.json`.
6. **Lớp Duo.** Lớp màu phụ (`data-color="color-2"`) đi theo bộ phận nó tô; nếu không gắn bộ phận thì nhãn `tint` chạy theo `spec.tint`, trễ 50 ms.
7. **Trợ năng.** `prefers-reduced-motion: reduce` luôn đứng yên (đã có sẵn ở runtime, không tắt).

## 2. Quy trình làm một icon
1. Đếm phần tử từng style sau `npm run icons`:
   `grep -oE '<(path|circle|line|rect|polyline|polygon|ellipse)\b' public/svg/<style>/<tên>.svg | wc -l`
   rồi xem đường vẽ để biết phần tử thứ i là bộ phận nào. Fill thường gộp nhiều bộ phận vào một path: gán cho bộ phận chính, không tách path (tách path là việc của Linh trong Figma).
2. Thêm `icon("<tên>", dur, root=..., parts=..., partMap=...)` vào `scripts/motion-springs/gen.py`, nhóm theo chủ đề, một dòng chú thích tiếng Việt mô tả vật động thế nào. Sửa con số `assert len(ICONS) == N`.
3. `python3 scripts/motion-springs/gen.py` (ghi `motion/<tên>.json` và `motion/keyframes/springs.json`; không sửa tay hai file này).
4. `npm run icons`, rồi `npm run motion:check`: phải "0 nghi gán sai nhãn". Lệch thì xem lại thứ tự phần tử; style gộp bộ phận thì gán cả path cho một bộ phận.
5. `npm run motion:sheet -- <tên,tên> --styles outline,fill-duo --out reports/<tên>.png`, mở ảnh xem từng cột: hướng xoay đúng (SVG y hướng xuống, góc dương = xoay theo chiều kim đồng hồ), bộ phận đi theo trễ thấy rõ, khung cuối giống khung đầu, không cắt mép.
6. `npm run motion:clip -- <tên,tên>`: 0 icon vượt khung.
7. `npm run build` rồi `npm run motion:verify`: phải in "đạt" (web, Animated SVG, Lottie khớp nhau).
8. `npm run lint`, `npm run typecheck`, PR nháp nhánh `claude/<chủ đề>`.

## 3. Thứ tự ưu tiên nguồn chuyển động
Build gộp: `auto.json` (tự sinh cả khối) < `custom.json` (số đo Iconly) < `inward.json` (icon chạm mép, chỉ nhấn vào trong) < `springs.json` (làm tay). Icon có mẫu Iconly mức Sát nhất / Trung bình: bám sát nhịp, biên độ, easing của mẫu (quyết định 10/12/2026), file và đường vẽ Iconly không bao giờ vào repo. Icon khác: làm theo nguyên tắc mục 1.

## 4. Tham khảo bên ngoài
- File tham khảo để trong `references/` (không commit, không đưa vào build hay gói npm).
- Jiggicons (`references/jiggicons/`, gói `jiggicons` bản miễn phí, cài 15/12/2026 để học): chỉ học nguyên tắc (chuyển động theo vật thật, lò xo, bộ phận đi theo bộ phận khác). Dữ liệu chuyển động và hình vẽ của họ thuộc điều khoản riêng: không chép số đo hay keyframe sang Healing.

## 5. Những lỗi đã gặp
- Gốc xoay sai chiều làm bộ phận văng ra ngoài khung (pendulum 15/12/2026: quả phải cần góc dương để vào trong).
- Xoay trọn vòng cả icon (spin): góc của hình vuông 16 x 16 ra tới bán kính 11,3, vượt khung 9; đừng thu góc (15/12/2026: 360 x 0,8 = 288°, icon dừng nghiêng).
- Bộ phận ở mép icon (quả lắc trái) chỉ được lệch khoảng 5°: gain lớn làm văng khỏi khung, xem cột 380 ms trên `motion:sheet`.
- Bộ phận ở Outline Duo là bản tô của bộ phận chính, không phải `tint` (anchor, umbrella): gán đúng bộ phận để nó động cùng.
- Fill Duo gộp móc và thanh (clothes-hanger), gộp vòng và thân (anchor): gán một bộ phận cho cả path.
