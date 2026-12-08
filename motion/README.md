# motion/

Dành cho Đợt 2 (animation). Mỗi icon một file `<tên icon>.json` theo kiểu `MotionSpec` trong
`src/lib/motion-types.ts`. Quyết định duyệt lưu ở `decisions.json` (gốc repo); chỉ icon có
trạng thái `approved` mới được đưa lên website chính.

Quy tắc layer, preset, easing, thời lượng: xem `.claude/skills/icon-motion/SKILL.md` (tạo khi bắt đầu Đợt 2).

## Phân phần (08/12/2026)
20 icon thử nghiệm đã có `motion/<tên>.json` với `parts` và `partMap` (chưa có `options`): heart, bell, gear, download, upload, magnifier, trash, star, circle-check, lock, eye, refresh, calendar, user, envelope, paper-plane, house, map-pin, sun, thumbs-up.
- `partMap[style][i]` là phần của phần tử SVG thứ i trong file gốc; file icon gốc không bị sửa.
- Đã kiểm tra: số phần tử khớp file gốc, `tint` trùng đúng các phần tử `data-color="color-2"` của Outline Duo.
- `shapeChanges` ghi chỗ Fill gộp nhiều phần thành một path (gear, circle-check, lock, eye, paper-plane, map-pin, calendar Fill Duo): muốn animation riêng từng phần ở style đó thì Linh tách path trong Figma.
