# Icon kiểu flip có chữ, số, ký hiệu tiền hoặc mũi tên lệch trái phải: lật sang gương làm ngược hình giữa chừng.
# Danh sách ở motion/no-flip.json (tên -> "pop" | "wiggle", Linh duyệt 10/12/2026). auto.py gọi unflip() khi sinh;
# chạy riêng file này để sửa thẳng motion/keyframes/auto.json mà không cần dữ liệu đối chiếu Iconly:
#   python3 scripts/motion-iconly/unflip.py
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../..")
EO = "0.17,0,0.67,1"

def no_flip():
    d = json.load(open(os.path.join(ROOT, "motion/no-flip.json")))
    return {k: v for k, v in d.items() if not k.startswith("_")}

def unflip(spec, to):
    """Thay track lật (sx hoặc sy qua -1) bằng phồng (pop) hoặc lắc (wiggle) cùng khoảng thời gian."""
    root = spec["root"]
    ax = next((a for a in ("sx", "sy") if a in root and min(p[1] for p in root[a]) < 0), None)
    if not ax: return spec
    tr = root.pop(ax); t0, t1 = tr[0][0], tr[-1][0]; d = t1 - t0
    if to == "pop":
        root["s"] = [[t0, 1, EO], [round(t0 + 0.3 * d), 1.18, "spring:wobbly"], [t1, 1, None]]
    else:
        root["r"] = [[t0, 0, EO], [round(t0 + min(80, 0.15 * d)), 12, "spring:shake"], [t1, 0, None]]
    spec["kind"] = to
    return spec

if __name__ == "__main__":
    f = os.path.join(ROOT, "motion/keyframes/auto.json")
    auto = json.load(open(f)); n = 0
    for name, to in no_flip().items():
        if name in auto and auto[name].get("kind") == "flip":
            unflip(auto[name], to); n += 1
    json.dump(auto, open(f, "w"), separators=(",", ":"), ensure_ascii=False)
    print(f"unflip: đổi {n} icon")
