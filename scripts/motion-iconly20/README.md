# 20 icon thử chuyển động theo Iconly

Keyframe viết lại từ số đo animation Iconly khớp hình nhất (không chép file, đường vẽ hay keyframe gốc).

- `gen.py`: spec từng icon (bộ phận, gốc xoay, track r / tx / ty / s / sx / sy / d với thời điểm ms, giá trị, easing), lấy mẫu 60 khung/giây ra `motion20.css` và `meta20.json`.
- `build.py` + `page.html`: ghép thành trang xem thử `index.html` (đăng ở https://claude.ai/artifact/AAzNsCXqSs83tBdPpuV6xw).

```bash
cd scripts/motion-iconly20 && python3 gen.py && python3 build.py
```

File sinh ra (`motion20.css`, `meta20.json`, `index.html`) không commit.
