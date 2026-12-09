# Ghép icon Healing với animation Iconly bằng hình (09/12/2026)

Chỉ để tham khảo nội bộ (cần `references/iconly-animations/`, không commit). Kết quả: `assign.json` (mỗi icon 3 ứng viên, mức 0 sát nhất / 1 trung bình / 2 kém).

Chạy trong thư mục làm việc `WORK` (mặc định `/tmp/hl-match`), cần `pip install scikit-image` và `npm i --no-save lottie-web`:

```bash
export WORK=/tmp/hl-match && mkdir -p $WORK/healing
node scripts/references-match/render-iconly.cjs                    # khung đầu và cuối mỗi animation, PNG 96px
node scripts/references-match/render-healing.mjs $WORK/healing     # icon Healing Outline / Fill, PNG 96px
cd $WORK
python3 -I ~/healing-icons/scripts/references-match/feat.py iconly iconly F_iconly
python3 -I ~/healing-icons/scripts/references-match/feat.py healing healing F_healing
python3 -I ~/healing-icons/scripts/references-match/match.py
python3 -I ~/healing-icons/scripts/references-match/assign.py
```

Cách tính: cắt sát nét, đưa về 64px, làm mờ (bỏ qua độ dày nét), so HOG + bản đồ mật độ (0 đến 1). Cộng 0,07 khi cùng vật thể (tên hoặc tag khớp, đã bỏ từ chung chung như square, circle, arrow). Mức: sát nhất khi giống hình từ 0,75 và cùng vật thể; trung bình khi từ 0,65 và cùng vật thể, hoặc từ 0,77 dù khác vật thể; còn lại là kém.
