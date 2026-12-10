# Trang duyệt animation

Trang duy nhất để Linh duyệt animation: https://claude.ai/artifact/LciZpr1TYCtomwkRHF1QmS (riêng tư, có mẫu Iconly nên không chia sẻ).

- Mỗi icon: chuyển động Healing (Animated SVG Outline) cạnh mẫu Iconly khớp nhất (3 ứng viên), chia 3 mức Sát nhất / Trung bình / Kém theo `scripts/references-match`.
- Linh bấm Ổn / Cần sửa, chọn mẫu tham khảo, ghi nhận xét. Kết quả lưu ở database của artifact (collection `reviews`, mỗi icon một document: `s` ok | fix, `ref` id Iconly hoặc "none", `note`, `h` mã bản animation lúc duyệt, `t` mức, `at`).
- Claude đọc kết quả bằng `db_query` (slug `9eda484c-5372-47d7-a539-72d9d86730ad`, collection `reviews`), ví dụ `where: {s: "fix"}`.
- Khi animation của icon đổi, `h` khác nên trang tự đưa icon về "Đã làm lại, cần duyệt lại".

## Dựng lại sau khi sửa animation

Cần `references/iconly-animations/` (kho `healing-references`), `npm run icons`, và `assign.json` (chạy `scripts/references-match`, khoảng 15 phút).

```bash
OUT=/tmp/hl-review
node --experimental-strip-types scripts/motion-review/preset.mts $OUT
WORK=/tmp/hl-match python3 -I scripts/motion-review/build.py $OUT
cp scripts/motion-review/index.html $OUT/
```

Đăng lại bằng `publish_files` (slug trên), mỗi lần tối đa 64 MB: `index.html`, `data/icons.json`, `data/h-*.json` trước, rồi `data/i-*.json`, `data/j-*.json` (mẫu Iconly, chỉ cần khi đổi ghép cặp).
