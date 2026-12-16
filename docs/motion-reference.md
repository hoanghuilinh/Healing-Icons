# Sổ tay chuyển động học từ Iconly (08/12/2026)

Linh chốt 08/12/2026: Đợt 2 bám sát Iconly nhất có thể. File này là số đo của Claude trên 3.879 animation Iconly (tài khoản Pro của Linh, `references/iconly-animations/`, không commit) và cách Healing áp dụng. Chỉ ghi số đo và quy tắc tự rút ra; không chép keyframe hay đường vẽ của Iconly.

Đo lại: `python3 -I scripts/references-motion-stats.py` (cần `references/iconly-animations/`). Ghép từng icon Healing với mẫu Iconly cùng vật thể: https://claude.ai/artifact/FCLLf2onShLbKqA6qwnbC2

## Rút ra cho Healing
1. **Khung thời gian.** File Iconly dài 1,5 giây nhưng chuyển động thật nằm trong khoảng 1 giây đầu (trung vị 1.033 ms). Mỗi phần chạy khoảng 0,5 đến 0,65 giây và các phần lệch nhau: phóng to bắt đầu ngay, xoay và dịch chuyển trễ khoảng 80 ms, vẽ nét trễ khoảng 200 ms. Healing: cả animation 1.000 ms, mỗi phần 500 đến 650 ms, lệch theo đúng thứ tự trên (bỏ 0,5 giây đứng yên cuối file Iconly, đã duyệt 08/12/2026).
2. **Biên độ lớn, rõ ràng.** Xoay trung vị 90 độ (lắc nhỏ khoảng 12 độ, quay tròn 360 độ); phóng to / thu nhỏ trung vị 50 điểm %, tức thường là bật ra từ nhỏ đến đủ cỡ chứ không chỉ phồng nhẹ; dịch chuyển trung vị 3,4 đơn vị trên khung 18; vẽ nét trung vị một nửa độ dài. Healing tăng biên độ preset tương ứng (pulse 1,12 hiện tại là quá nhẹ so với Iconly).
3. **Kết thúc.** Phóng to (74%) và hiện dần (88%) gần như luôn quay về trạng thái gốc; xoay, dịch chuyển, vẽ nét phần lớn đi một chiều rồi dừng ở vị trí mới tương đương (ví dụ xoay 90 độ của bánh răng nhìn như cũ, mũi tên ra khỏi khung rồi vào lại).
4. **Easing.** Đặt tay: chủ yếu "easy ease" của After Effects `cubic-bezier(0.33, 0, 0.67, 1)` và "vào chậm, ra đều" `cubic-bezier(0.33, 0, 0.83, 0.83)`. Khoảng 1/5 thuộc tính là lò xo / dao động tắt dần đã nướng thành từng khung: Healing viết bằng nhiều keyframe CSS (dao động tắt dần, kết thúc đứng yên hẳn).
5. **Biến hình** có ở khoảng 1/4 animation (nhiều ở Home, Halloween, Travel, Arrow): Healing dùng `<animate attributeName="d">` của SVG cho các icon này (chạy cả Safari, không cần thư viện), hai hình phải cùng số điểm.
6. **Lớp màu phụ (Two-Tone)**: xem `docs/motion-rules.md` (cùng lúc hoặc trễ khoảng 50 ms).

## Token đề xuất theo Iconly (thay token cũ khi làm 19 icon thử nghiệm)
```css
:root {
  --hi-motion-total: 1000ms;      /* cả animation */
  --hi-motion-duration: 600ms;    /* mỗi phần */
  --hi-motion-stagger: 80ms;      /* xoay, dịch chuyển trễ sau phóng to */
  --hi-motion-stagger-draw: 200ms;/* vẽ nét */
  --hi-motion-ease: cubic-bezier(0.33, 0, 0.67, 1);     /* easy ease */
  --hi-motion-ease-in: cubic-bezier(0.33, 0, 0.83, 0.83);
  --hi-motion-lag: 50ms;          /* lớp màu phụ Duo */
}
```

## Số đo tổng quát
- Số animation đọc được: 3879. Độ dài file: trung vị 1500 ms (p10 1500, p90 1500).
- Đoạn có chuyển động trong file: bắt đầu trung vị 0 ms, kết thúc trung vị 1033 ms, dài trung vị 1033 ms (p10 583, p90 1500).

| Kiểu | Số thuộc tính | Biên độ trung vị (p10 đến p90) | Đơn vị | Thời lượng trung vị (p10 đến p90) | Bắt đầu trung vị | Keyframe trung vị | Quay về đầu |
|---|---|---|---|---|---|---|---|
| rotate | 4771 | 90.0 (12.5 đến 360.0) | độ | 533 ms (200 đến 1433) | 83 ms | 3 | 29% |
| scale | 15632 | 50.0 (15.0 đến 200.0) | điểm % | 617 ms (167 đến 1483) | 17 ms | 4 | 74% |
| move | 6732 | 3.4 (1.0 đến 11.0) | đơn vị viewBox 18 | 517 ms (133 đến 1417) | 83 ms | 3 | 40% |
| draw | 4816 | 50.5 (17.2 đến 100.0) | điểm % độ dài nét | 250 ms (100 đến 1100) | 200 ms | 2 | 27% |
| fade | 416 | 100.0 (60.0 đến 100.0) | điểm % độ mờ | 467 ms (200 đến 783) | 100 ms | 4 | 88% |
| morph | 3968 | 0.0 (0.0 đến 0.0) | hình | 633 ms (167 đến 1350) | 33 ms | 4 | 0% |

- Xoay: số lần đổi chiều trung vị 0; 29% có lắc qua lại từ 2 lần trở lên.
- Phóng to / thu nhỏ: 17% vừa lớn hơn vừa nhỏ hơn kích thước gốc (nhún kiểu lò xo).
- Nướng thành từng khung (hơn 8 keyframe, thường là lò xo / dao động tắt dần): rotate 20%, scale 23%, move 17%, draw 12%, fade 16%, morph 11%.

## Easing hay dùng ở thuộc tính đặt tay (8 keyframe trở xuống; o.x, o.y, i.x, i.y)
| Đường cong | Số đoạn |
|---|---|
| cubic-bezier(0.33, 0.0, 0.83, 0.83) | 12018 |
| cubic-bezier(0.33, 0.0, 0.67, 1.0) | 9001 |
| cubic-bezier(0.17, 0.17, 0.83, 0.83) | 8182 |
| cubic-bezier(0.17, 0.17, 0.67, 1.0) | 2399 |
| cubic-bezier(0.17, 0.0, 0.67, 1.0) | 1580 |
| cubic-bezier(0.33, 0.0, 0.83, 1.0) | 1341 |
| cubic-bezier(0.66, 0.0, 0.34, 1.0) | 1167 |
| cubic-bezier(0.33, 0.0, 0.34, 1.0) | 1006 |

## Theo danh mục Iconly (kiểu chiếm nhiều nhất)
| Danh mục | Số animation | Kiểu chính |
|---|---|---|
| AI | 410 | scale 100%, move 71%, rotate 70% |
| Editor | 242 | scale 100%, move 71%, rotate 26% |
| Shopping | 180 | scale 100%, rotate 42%, move 39% |
| Security | 151 | scale 97%, move 58%, rotate 42% |
| Financial | 137 | scale 91%, move 71%, rotate 51% |
| Transport | 121 | move 65%, draw 62%, scale 56% |
| User | 115 | scale 85%, rotate 77%, move 75% |
| Christmas | 110 | rotate 74%, scale 72%, move 55% |
| Audio | 109 | scale 100%, move 57%, rotate 27% |
| Arrow | 105 | move 77%, morph 74%, scale 62% |
| Message | 95 | scale 97%, move 87%, rotate 86% |
| Numbers | 92 | scale 100%, move 46%, morph 3% |
| Video & Movie | 89 | scale 100%, move 82%, rotate 57% |
| Emoji | 86 | scale 91%, move 73%, morph 57% |
| Weather | 80 | scale 92%, rotate 68%, move 52% |
| Banking | 73 | scale 100%, move 64%, draw 59% |
| Location | 71 | scale 85%, move 51%, draw 45% |
| Photo | 70 | scale 89%, move 66%, morph 46% |
| Alert | 68 | scale 82%, rotate 82%, move 74% |
| Grids & Layout | 66 | scale 100%, move 62%, rotate 33% |
| Filter & Setting | 59 | scale 100%, rotate 54%, move 46% |
| Home | 58 | scale 100%, morph 79%, rotate 31% |
| Halloween | 57 | morph 93%, scale 84%, move 68% |
| Search | 57 | scale 100%, move 63%, draw 44% |
| Travel | 55 | scale 84%, morph 78%, move 51% |
| Computer & TV | 55 | scale 100%, morph 33%, rotate 22% |
| Network | 54 | scale 100%, move 39%, draw 22% |
| Ticket & Tag | 50 | scale 88%, move 58%, morph 52% |
| Delivery | 50 | scale 82%, rotate 70%, morph 60% |
| Arrow Actions | 50 | move 100%, scale 100%, draw 54% |
| Star | 49 | scale 88%, draw 43%, rotate 43% |
| Reward | 48 | scale 98%, rotate 73%, move 50% |
| Hand Gesture | 46 | morph 91%, rotate 74%, move 65% |
| Bookmark | 44 | scale 98%, morph 66%, draw 57% |
| Web | 41 | scale 100%, move 68%, draw 59% |
| Heart & Love | 40 | scale 98%, move 68%, draw 25% |
| Food | 40 | scale 68%, morph 58%, rotate 58% |
| Email | 39 | scale 90%, move 64%, draw 54% |
| Calendar & Date | 38 | scale 100%, morph 76%, move 71% |
| Home Appliances | 38 | scale 95%, morph 68%, move 34% |
| School & Learning | 37 | scale 81%, move 49%, morph 32% |
| Time | 35 | scale 100%, rotate 97%, draw 37% |
| Files | 33 | scale 100%, move 42%, rotate 12% |
| Symbols | 31 | scale 100%, draw 32%, morph 29% |
| Kitchen | 30 | scale 100%, move 83%, rotate 60% |
| Call | 30 | scale 100%, rotate 87%, move 53% |
| Cloud | 30 | scale 100%, draw 80%, rotate 50% |
| Mobile | 29 | scale 100%, rotate 48%, move 45% |
| E-commerce | 28 | scale 100%, rotate 61%, move 39% |
| Brands | 14 | scale 93%, morph 57%, draw 21% |
| Loading | 9 | rotate 67%, draw 44%, scale 22% |
