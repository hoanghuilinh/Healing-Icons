# Keyframe học theo Iconly

Keyframe viết lại từ số đo animation Iconly khớp hình nhất (không chép file, đường vẽ hay keyframe gốc).

- `gen.py`: spec 20 icon làm tay (bộ phận, gốc xoay, track r / tx / ty / s / sx / sy / d với thời điểm ms, giá trị, easing), lấy mẫu 60 khung/giây ra `motion20.css` và `meta20.json`.
- `build.py` + `page.html`: ghép thành trang xem thử `index.html` (đăng ở https://claude.ai/artifact/AAzNsCXqSs83tBdPpuV6xw).

```bash
cd scripts/motion-iconly20 && python3 gen.py && python3 build.py
```

File sinh ra (`motion20.css`, `meta20.json`, `index.html`) không commit.

## Tự sinh cho icon mức Sát nhất và Trung bình

`auto.py` đọc animation Iconly khớp nhất của mỗi icon (cần `references/iconly-animations`, lấy từ repo riêng `healing-references`, và `assign.json` của `scripts/references-match`), nhận dạng kiểu chuyển động chính (lật, xoay, nghiêng, lắc, nhảy, nhún, phồng) cùng thời điểm và biên độ, rồi dựng lại bằng đường cong mẫu của Healing cho cả khối icon. Ghi `motion/keyframes/auto.json` (có commit).

```bash
WORK=/tmp/hl-match python3 scripts/motion-iconly/auto.py
```

`gen.py` ghi thêm `motion/keyframes/custom.json` (20 icon làm tay). Build gộp hai file, custom thắng auto.
