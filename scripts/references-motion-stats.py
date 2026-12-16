#!/usr/bin/env python3
"""Đo cách Iconly chuyển động (3.879 Lottie ở references/iconly-animations/) để Healing học theo.

Chỉ đọc file tham khảo và in ra số liệu tổng hợp (markdown): biên độ, nhịp, easing, theo kiểu
chuyển động và theo danh mục. Không chép keyframe hay đường vẽ nào của Iconly.

  python3 -I scripts/references-motion-stats.py > /tmp/motion-reference.md
"""
import collections, json, math, os, statistics, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references", "iconly-animations")
VB = 18 / 512  # đổi đơn vị canvas 512 của Iconly sang viewBox 18 của Healing
# Ngưỡng coi là có chuyển động thật: 1 độ, 1 điểm %, 0,1 đơn vị viewBox, 1 điểm %.
MIN = {"rotate": 1, "scale": 1, "move": 0.1, "fade": 1, "draw": 1}


def kfs(prop):
    if isinstance(prop, dict) and prop.get("a") == 1 and isinstance(prop.get("k"), list):
        return [k for k in prop["k"] if isinstance(k, dict) and "t" in k]
    return None


def val(k):
    s = k.get("s")
    if isinstance(s, list) and s and isinstance(s[0], (int, float)):
        return [float(x) for x in s]
    return None


def scalar(v):
    return v[0] if isinstance(v, list) else v


def props(node, kind, out):
    """Gom thuộc tính có keyframe: (loại, danh sách keyframe)."""
    if isinstance(node, dict):
        ty = node.get("ty")
        if ty in ("tr",) or kind == "layer":
            for key, name in (("r", "rotate"), ("s", "scale"), ("p", "move"), ("o", "fade")):
                k = kfs(node.get(key))
                if k:
                    out.append((name, k))
        if ty == "tm":
            for key in ("s", "e"):
                k = kfs(node.get(key))
                if k:
                    out.append(("draw", k))
        if ty == "sh":
            k = kfs(node.get("ks"))
            if k:
                out.append(("morph", k))
        for key, v in node.items():
            if key in ("ks",) and kind == "layer":
                continue
            if isinstance(v, (dict, list)):
                props(v, None, out)
    elif isinstance(node, list):
        for v in node:
            props(v, None, out)


def bezier(k):
    o, i = k.get("o"), k.get("i")
    if not (isinstance(o, dict) and isinstance(i, dict)):
        return None
    f = lambda d, a: round(float(scalar(d.get(a, 0))), 2)
    return (f(o, "x"), f(o, "y"), f(i, "x"), f(i, "y"))


def pct(xs, p):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(len(xs) * p))] if xs else 0


def main():
    index = json.load(open(os.path.join(ROOT, "index.json")))
    amp = collections.defaultdict(list)  # biên độ theo kiểu
    dur = collections.defaultdict(list)  # thời lượng đoạn chuyển động (ms) theo kiểu
    start = collections.defaultdict(list)
    swings = collections.defaultdict(list)
    back = collections.Counter()  # quay về trạng thái đầu
    total = collections.Counter()
    eases = collections.Counter()
    baked = collections.Counter()
    nkf = collections.defaultdict(list)
    overshoot = collections.Counter()
    active, length = [], []
    by_cat = collections.defaultdict(collections.Counter)
    cat_n = collections.Counter()
    for m in index:
        p = os.path.join(ROOT, m["file"])
        if not os.path.exists(p):
            continue
        L = json.load(open(p))
        fr = L.get("fr") or 60
        ms = lambda t: t / fr * 1000
        length.append(ms((L.get("op") or 0) - (L.get("ip") or 0)))
        found = []
        for layer in L.get("layers", []):
            props(layer.get("ks", {}), "layer", found)
            props(layer.get("shapes", []), None, found)
        if not found:
            continue
        cat_n[m["category"]] += 1
        kinds = set()
        t0s, t1s = [], []
        for kind, ks in found:
            ts = [k["t"] for k in ks]
            t0, t1 = min(ts), max(ts)
            if t1 <= t0:
                continue
            vals = [val(k) for k in ks]
            if kind != "morph":
                vals = [v for v in vals if v]
                if len(vals) < 2 or all(v == vals[0] for v in vals):
                    continue
            if kind != "morph":
                v0 = vals[0]
                spread = max(abs(v[0] - v0[0]) for v in vals) if kind != "move" else max(math.dist(v[:2], v0[:2]) for v in vals) * VB
                if spread < MIN[kind]:
                    continue  # keyframe đặt nhưng gần như không đổi
                # chỉ tính đoạn có thay đổi thật
                moving = [j for j in range(len(vals) - 1) if vals[j] != vals[j + 1]]
                t0, t1 = ks[moving[0]]["t"], ks[moving[-1] + 1]["t"]
                segs = [ks[j] for j in moving]
            else:
                segs = ks[:-1]
            kinds.add(kind)
            t0s.append(t0); t1s.append(t1)
            dur[kind].append(ms(t1 - t0)); start[kind].append(ms(t0)); nkf[kind].append(len(ks))
            if len(ks) > 8:
                baked[kind] += 1  # dao động / lò xo đã nướng thành từng khung, easing tuyến tính
            else:
                for k in segs:
                    b = bezier(k)
                    if b:
                        eases[b] += 1
            total[kind] += 1
            if kind == "morph":
                continue
            if kind == "rotate":
                a = max(abs(v[0] - v0[0]) for v in vals)
                d = [vals[j + 1][0] - vals[j][0] for j in range(len(vals) - 1)]
                swings[kind].append(sum(1 for j in range(len(d) - 1) if d[j] * d[j + 1] < 0))
            elif kind == "scale":
                a = max(abs(v[0] - v0[0]) for v in vals)  # điểm phần trăm
                if v0[0] and max(v[0] for v in vals) > v0[0] + 1 and min(v[0] for v in vals) < v0[0] - 1:
                    overshoot[kind] += 1
            elif kind == "move":
                a = max(math.dist(v[:2], v0[:2]) for v in vals) * VB  # đơn vị viewBox 18
            elif kind == "fade":
                a = max(abs(v[0] - v0[0]) for v in vals)
            else:  # draw
                a = max(abs(v[0] - v0[0]) for v in vals)
            amp[kind].append(a)
            if all(abs(x - y) < 0.5 for x, y in zip(vals[-1], v0)):
                back[kind] += 1
        if t0s:
            active.append((ms(min(t0s)), ms(max(t1s))))
        for k in kinds:
            by_cat[m["category"]][k] += 1

    w = sys.stdout.write
    w("## Số đo tổng quát\n")
    w(f"- Số animation đọc được: {len(length)}. Độ dài file: trung vị {statistics.median(length):.0f} ms (p10 {pct(length, .1):.0f}, p90 {pct(length, .9):.0f}).\n")
    w(f"- Đoạn có chuyển động trong file: bắt đầu trung vị {statistics.median([a for a, _ in active]):.0f} ms, kết thúc trung vị {statistics.median([b for _, b in active]):.0f} ms, dài trung vị {statistics.median([b - a for a, b in active]):.0f} ms (p10 {pct([b - a for a, b in active], .1):.0f}, p90 {pct([b - a for a, b in active], .9):.0f}).\n\n")
    unit = {"rotate": "độ", "scale": "điểm %", "move": "đơn vị viewBox 18", "fade": "điểm % độ mờ", "draw": "điểm % độ dài nét"}
    w("| Kiểu | Số thuộc tính | Biên độ trung vị (p10 đến p90) | Đơn vị | Thời lượng trung vị (p10 đến p90) | Bắt đầu trung vị | Keyframe trung vị | Quay về đầu |\n|---|---|---|---|---|---|---|---|\n")
    for k in ("rotate", "scale", "move", "draw", "fade", "morph"):
        if not total[k]:
            continue
        a = amp.get(k) or [0]
        w(f"| {k} | {total[k]} | {statistics.median(a):.1f} ({pct(a, .1):.1f} đến {pct(a, .9):.1f}) | {unit.get(k, 'hình')} | {statistics.median(dur[k]):.0f} ms ({pct(dur[k], .1):.0f} đến {pct(dur[k], .9):.0f}) | {statistics.median(start[k]):.0f} ms | {statistics.median(nkf[k]):.0f} | {(100 * back[k] / total[k]) if k != 'morph' else 0:.0f}% |\n")
    if swings["rotate"]:
        s = swings["rotate"]
        w(f"\n- Xoay: số lần đổi chiều trung vị {statistics.median(s):.0f}; {100 * sum(1 for x in s if x >= 2) / len(s):.0f}% có lắc qua lại từ 2 lần trở lên.\n")
    if total["scale"]:
        w(f"- Phóng to / thu nhỏ: {100 * overshoot['scale'] / total['scale']:.0f}% vừa lớn hơn vừa nhỏ hơn kích thước gốc (nhún kiểu lò xo).\n")
    w("- Nướng thành từng khung (hơn 8 keyframe, thường là lò xo / dao động tắt dần): " + ", ".join(f"{k} {100 * baked[k] / total[k]:.0f}%" for k in ("rotate", "scale", "move", "draw", "fade", "morph") if total[k]) + ".\n")
    w("\n## Easing hay dùng ở thuộc tính đặt tay (8 keyframe trở xuống; o.x, o.y, i.x, i.y)\n| Đường cong | Số đoạn |\n|---|---|\n")
    for b, n in eases.most_common(8):
        w(f"| cubic-bezier({b[0]}, {b[1]}, {b[2]}, {b[3]}) | {n} |\n")
    w("\n## Theo danh mục Iconly (kiểu chiếm nhiều nhất)\n| Danh mục | Số animation | Kiểu chính |\n|---|---|---|\n")
    for c, n in cat_n.most_common():
        top = ", ".join(f"{k} {100 * v / n:.0f}%" for k, v in by_cat[c].most_common(3))
        w(f"| {c} | {n} | {top} |\n")


if __name__ == "__main__":
    main()
