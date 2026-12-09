# 30 icon phổ biến làm tay bằng lò xo (Linh duyệt 09/12/2026, dùng độ nảy hiện tại ở motion/springs.json).
# Ghi motion/<tên>.json (partMap: phần tử thứ i của file gốc thuộc bộ phận nào) và motion/keyframes/springs.json
# (track từng bộ phận). Build gộp: auto.json < custom.json < springs.json. Chạy: python3 scripts/motion-springs/gen.py
# Easing "spring:<tên>" đổi thành lò xo theo motion/springs.json lúc build: Linh chỉnh độ nảy ở đó, cả 30 icon đổi theo.
import json, os

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
E, EI, EO = "0.33,0,0.67,1", "0.33,0,0.83,0.83", "0.17,0,0.67,1"
SN, BO, WO, SH = "spring:snappy", "spring:bouncy", "spring:wobbly", "spring:shake"

def kick(v, t0=0, peak=150, end=750, sp=BO):
    """Lệch v (dịch / xoay) rồi lò xo về 0."""
    return [[t0, 0, EO], [t0 + peak, v, sp], [t0 + end, 0, None]]

def squash(v, t0=0, peak=110, end=700, sp=WO):
    """Scale tới v rồi lò xo về 1."""
    return [[t0, 1, EO], [t0 + peak, v, sp], [t0 + end, 1, None]]

def blink(*pts):
    return [[t, v, None] for t, v in pts]

def slide(dx, dy):
    go = lambda v: [[0, 0, EI], [220, v, None], [226, -v, SN], [700, 0, None]]
    return {"tx": go(dx), "ty": go(dy), "op": [[0, 1, EI], [220, 0, None], [226, 0, EO], [420, 1, None]]}

C = "vb 9 9"
ICONS = {}

def icon(name, dur, parts=None, root=None, tint=None, lag2=False, partMap=None):
    spec = {"dur": dur, "src": "Healing (lò xo)"}
    if root: spec["root"] = root
    if parts: spec["parts"] = parts
    if tint: spec["tint"] = tint
    if lag2: spec["lag2"] = True
    ICONS[name] = (spec, partMap)

# Thao tác
icon("plus", 750, root={"o": C, "r": [[0, 0, BO], [750, 90, None]]},
     parts={"h": {"o": C, "sx": squash(0.7)}, "v": {"o": C, "sy": squash(0.7, t0=60)}},
     partMap={"outline": ["v", "h"], "outline-duo": ["v", "h"], "fill": ["h", "v"], "fill-duo": ["h", "v"]})
icon("xmark", 700, root={"o": C, "s": squash(0.85, sp=BO)},
     parts={"a": {"o": C, "d": [[0, 1, E], [260, 0, None]]}, "b": {"o": C, "d": [[0, 1, None], [120, 1, E], [380, 0, None]]}},
     partMap={s: ["a", "b"] for s in ("outline", "outline-duo", "fill", "fill-duo")})
icon("check", 800, parts={"mark": {"o": "vb 7 14", "d": [[0, 1, E], [340, 0, None]], "s": [[300, 1, EO], [390, 1.15, WO], [800, 1, None]]}},
     partMap={s: ["mark"] for s in ("outline", "outline-duo", "fill", "fill-duo")})
icon("copy", 750, tint="front",
     parts={"front": {"o": C, "tx": kick(-2), "ty": kick(2)}, "back": {"o": "fb 50 50", "s": squash(0.9, t0=80, sp=BO)}},
     partMap={"outline": ["back", "front"], "outline-duo": ["back", "tint", "front"], "fill": ["back", "front"], "fill-duo": ["back", "front"]})
icon("pen", 800, tint="pen",
     parts={"pen": {"o": "vb 3 15", "r": kick(-9, sp=WO), "tx": [[0, 0, E], [150, 1.2, E], [300, -0.8, E], [450, 0.8, WO], [800, 0, None]]}},
     partMap={"outline": ["pen"], "outline-duo": ["tint", "pen"], "fill": ["pen"], "fill-duo": ["pen"]})
icon("filter", 700, root={"o": "vb 9 2.8", "sy": squash(0.82), "sx": squash(1.08)}, lag2=True)
icon("link", 750, tint="b",
     parts={"a": {"o": C, "tx": kick(-1.3), "ty": kick(-1.3)}, "b": {"o": C, "tx": kick(1.3), "ty": kick(1.3)}},
     partMap={"outline": ["b", "a"], "outline-duo": ["tint", "b", "a"], "fill": ["b", "a"], "fill-duo": ["b", "a"]})
# Núm trượt 3 đơn vị, hai đoạn thanh hai bên co giãn theo (gốc ở đầu ngoài) để không hở khe.
def stretch(v, t0=0):
    return [[t0, 1, EO], [t0 + 150, v, BO], [t0 + 850, 1, None]]
icon("sliders", 850,
     parts={"k1": {"o": C, "tx": kick(-3, end=850)}, "l1": {"o": "fb 0 50", "sx": stretch(4 / 7)}, "r1": {"o": "fb 100 50", "sx": stretch(2)},
            "k2": {"o": C, "tx": kick(3, t0=60, end=790)}, "l2": {"o": "fb 0 50", "sx": stretch(2, 60)}, "r2": {"o": "fb 100 50", "sx": stretch(4 / 7, 60)}},
     partMap={"outline": ["r1", "l1", "k1", "l2", "r2", "k2"], "outline-duo": ["k1", "k2", "r1", "l1", "k1", "l2", "r2", "k2"],
              "fill": ["row1", "row2"], "fill-duo": ["r1", "l1", "l2", "r2", "k1", "k2"]})
icon("menu", 750,
     parts={"top": {"o": "vb 2.3 9", "sx": squash(0.5, sp=BO)}, "mid": {"o": "vb 2.3 9", "sx": squash(0.5, t0=60, sp=BO)},
            "bottom": {"o": "vb 2.3 9", "sx": squash(0.5, t0=120, sp=BO)}},
     partMap={s: ["mid", "top", "bottom"] for s in ("outline", "outline-duo", "fill", "fill-duo")})

# Giao tiếp, đa phương tiện
icon("volume", 700, root={"o": "vb 6 9", "s": squash(0.86)}, lag2=True)
icon("microphone", 750, tint="capsule",
     parts={"capsule": {"o": C, "ty": kick(-1.5)}, "stand": {"o": "vb 9 16", "s": squash(0.92, t0=60, sp=BO)}},
     partMap={"outline": ["capsule", "stand", "stand"], "outline-duo": ["tint", "capsule", "stand", "stand"], "fill": ["capsule", "stand"], "fill-duo": ["capsule", "stand"]})
icon("camera", 700, tint="body",
     parts={"body": {"o": C, "s": squash(0.9, peak=90, sp=BO)}, "lens": {"o": "fb 50 50", "s": squash(0.6, peak=120)},
            "flash": {"o": "fb 50 50", "op": blink((0, 1), (60, 0), (120, 1), (180, 0.3), (260, 1))}},
     partMap={"outline": ["body", "lens", "flash"], "outline-duo": ["tint", "body", "lens", "flash"], "fill": ["body"], "fill-duo": ["body", "lens", "flash"]})
icon("image", 800, tint="frame",
     parts={"frame": {"o": C, "s": squash(0.95, sp=BO)}, "sun": {"o": "fb 50 50", "ty": kick(2, end=800)},
            "mountain": {"o": "vb 9 15", "sy": squash(0.8, peak=150, end=800)}},
     partMap={"outline": ["mountain", "frame", "sun"], "outline-duo": ["tint", "mountain", "frame", "sun"], "fill": ["mountain", "sun", "frame"], "fill-duo": ["frame", "mountain", "sun"]})
icon("message", 700, root={"o": "vb 4 16", "s": squash(0.85), "r": kick(-6, peak=110, end=700, sp=WO)}, lag2=True)
icon("wifi", 700, tint="dot",
     parts={"dot": {"o": "fb 50 50", "s": squash(0.6)},
            "mid": {"o": "vb 9 13", "op": [[0, 1, None], [1, 0, None], [150, 0, EO], [300, 1, None]], "s": [[150, 0.8, BO], [700, 1, None]]},
            "outer": {"o": "vb 9 13", "op": [[0, 1, None], [1, 0, None], [280, 0, EO], [430, 1, None]], "s": [[280, 0.8, BO], [700, 1, None]]}},
     partMap={"outline": ["dot", "mid", "outer"], "outline-duo": ["tint", "dot", "mid", "outer"], "fill": ["dot", "mid", "outer"], "fill-duo": ["dot", "mid", "outer"]})
icon("globe", 850, tint="ball", root={"o": C, "r": kick(-12, end=850, sp=WO)},
     parts={"ball": {"o": C}, "lon": {"o": "fb 50 50", "sx": [[0, 1, E], [220, 0.2, BO], [850, 1, None]]}},
     partMap={"outline": ["lat", "lon", "ball"], "outline-duo": ["tint", "lat", "lon", "ball"], "fill": ["lon", "ball"], "fill-duo": ["ball", "lat", "lon"]})

# Thẻ, lưu trữ
icon("credit-card", 800, root={"o": C, **slide(3.4, 0)},
     parts={"num": {"o": C, "d": [[0, 1, None], [380, 1, E], [620, 0, None]]}},
     partMap={"outline": ["card", "card", "num", "num"], "outline-duo": ["card", "card", "card", "num", "num"], "fill": ["card", "card"], "fill-duo": ["card", "card", "num", "num"]})
icon("bookmark", 700, root={"o": "vb 9 1.8", "sy": squash(0.8, peak=120, sp=BO)}, lag2=True)
icon("folder", 800, tint="front",
     parts={"front": {"o": "vb 9 15.3", "sy": squash(0.8, peak=150, end=800, sp=BO)}, "back": {"o": C, "ty": kick(-1, end=800)}},
     partMap={"outline": ["back", "front"], "outline-duo": ["tint", "back", "front"], "fill": ["back", "front"], "fill-duo": ["front", "back"]})
icon("gift", 800, tint="box",
     parts={"lid": {"o": "vb 3 8", "ty": kick(-2.2, peak=140, end=800), "r": kick(-6, peak=140, end=800)},
            "box": {"o": "vb 9 16.3", "sy": squash(0.94, peak=140, end=800, sp=BO)}},
     partMap={"outline": ["box", "lid", "lid", "box", "lid"], "outline-duo": ["tint", "box", "lid", "lid", "box", "lid"], "fill": ["box", "box", "lid"], "fill-duo": ["box", "box", "lid"]})
icon("key", 850, root={"o": "vb 6 12", "tx": kick(1, end=800), "ty": kick(-1, end=800), "r": [[150, 0, EO], [300, -20, WO], [850, 0, None]]}, lag2=True)

# Thời tiết, trạng thái
icon("cloud", 900, tint="cloud",
     parts={"cloud": {"o": C, "tx": kick(1.5, peak=200, end=900, sp=WO)}, "arc": {"o": C, "tx": kick(1.8, t0=60, peak=200, end=840, sp=WO)}},
     partMap={"outline": ["cloud", "arc"], "outline-duo": ["tint", "cloud", "arc"], "fill": ["cloud"], "fill-duo": ["cloud"]})
icon("bolt", 650, root={"o": "fb 50 50", "s": squash(1.2, peak=90, end=650, sp=SH), "op": blink((0, 1), (60, 0.3), (120, 1), (180, 0.4), (240, 1))}, lag2=True)
icon("moon", 850, root={"o": C, "r": kick(-20, end=850, sp=WO)}, lag2=True)
icon("battery", 1000,
     parts={"level": {"o": "vb 1.8 9", "sx": [[0, 0.1, E], [600, 1, None]]}, "body": {"o": C, "s": [[550, 1, EO], [640, 1.08, WO], [1000, 1, None]]}},
     partMap={"outline": ["body", "body"], "outline-duo": ["level", "body", "body"], "fill": ["body"], "fill-duo": ["level", "cap"]})
icon("clock", 900, tint="face",
     parts={"face": {"o": C, "s": squash(0.92, peak=100, end=700, sp=BO)}, "hands": {"o": C, "r": [[0, 0, SN], [900, 360, None]]}},
     partMap={"outline": ["face", "hands"], "outline-duo": ["tint", "face", "hands"], "fill": ["face"], "fill-duo": ["face", "hands"]})
icon("circle-info", 700, tint="circle",
     parts={"circle": {"o": C, "s": squash(0.94, peak=100, end=650, sp=BO)}, "dot": {"o": "fb 50 50", "ty": kick(-1.8, peak=120, end=700)},
            "stem": {"o": "fb 50 100", "sy": squash(0.8, t0=60, peak=100, end=640, sp=BO)}},
     partMap={"outline": ["circle", "stem", "dot"], "outline-duo": ["tint", "circle", "stem", "dot"], "fill": ["circle"], "fill-duo": ["circle", "stem"]})
icon("triangle-warning", 700, tint="tri", root={"o": "vb 9 15", "r": [[0, 0, EO], [70, 10, SH], [700, 0, None]]},
     parts={"tri": {"o": C}, "bar": {"o": "fb 50 100", "sy": squash(1.25, peak=100, end=650)}},
     partMap={"outline": ["tri", "bar", "dot"], "outline-duo": ["tint", "tri", "bar", "dot"], "fill": ["tri"], "fill-duo": ["tri", "bar", "dot"]})
icon("lightbulb", 750, tint="glow",
     parts={"bulb": {"o": "vb 9 16", "s": squash(1.12, peak=120, end=750)},
            "glow": {"o": "vb 9 16", "s": squash(1.12, peak=120, end=750), "op": blink((0, 1), (80, 0.2), (160, 1), (240, 0.4), (320, 1))}},
     partMap={"outline": ["base", "bulb"], "outline-duo": ["glow", "base", "bulb"], "fill": ["bulb"], "fill-duo": ["glow", "base"]})
icon("rocket", 750, tint="body", root={"o": C, **slide(4, -4)},
     parts={"body": {"o": C}, "flame": {"o": "vb 3.5 14.5", "s": squash(1.4, peak=100, end=700, sp=SH)}},
     partMap={"outline": ["body", "flame", "body", "body", "body"], "outline-duo": ["tint", "body", "flame", "body", "body", "body"],
              "fill": ["body", "flame"], "fill-duo": ["body", "body", "body", "flame", "body"]})

assert len(ICONS) == 30, len(ICONS)

# 20 icon làm theo số đo Iconly (motion/keyframes/custom.json, scripts/motion-iconly/gen.py) đổi sang lò xo (Linh duyệt
# 09/12/2026): giữ đoạn đầu tới đỉnh đầu tiên, phần dao động tính tay phía sau thay bằng một đoạn lò xo về đích.
# Độ nảy theo số lần đổi chiều sau đỉnh: 0 hoặc 1 bouncy, 2 wobbly, từ 3 shake; cú lật (scale qua số âm) snappy. Độ mờ (op) và nét (d) giữ nguyên.
def springify(tr):
    if len(tr) < 3:
        return tr
    final = tr[-1][1]
    vals = [v for _, v, _ in tr]
    peak = None
    for i in range(1, len(vals) - 1):
        a, b, c = vals[i - 1], vals[i], vals[i + 1]
        if (b - a) * (c - b) < 0 and abs(b - final) > 1e-6:
            peak = i
            break
    if peak is None:
        # Giữ một lúc rồi về đúng điểm xuất phát (ví dụ co lại, giữ, bung ra): đoạn về đích thành lò xo.
        if abs(vals[0] - final) < 1e-6 and abs(vals[-2] - final) > 1e-6:
            out = [list(k) for k in tr]
            out[-2][2] = BO
            out[-1][2] = None
            return out
        return tr
    dev = [v - final for v in vals[peak:-1]]
    flips = sum(1 for x, y in zip(dev, dev[1:]) if x * y < 0)
    name = SH if flips >= 3 else WO if flips == 2 else BO
    if vals[peak] * final < 0:  # lật (scale qua số âm): lò xo ít nảy như icon tự sinh
        name = SN
    head = [list(k) for k in tr[:peak + 1]]
    head[-1][2] = name
    return head + [[tr[-1][0], final, None]]

def springify_part(ps):
    return {k: (v if k == "o" or k in ("op", "d") else springify(v)) for k, v in ps.items()}

converted = {}
for name, sp in json.load(open(os.path.join(ROOT, "motion/keyframes/custom.json"))).items():
    c = dict(sp)
    c["src"] = sp.get("src", "") + " (lò xo)"
    if "root" in sp: c["root"] = springify_part(sp["root"])
    if "parts" in sp: c["parts"] = {p: springify_part(ps) for p, ps in sp["parts"].items()}
    converted[name] = c

out = dict(converted)
for name, (spec, pm) in ICONS.items():
    out[name] = spec
    if pm:
        parts = sorted({p for v in pm.values() for p in v})
        with open(os.path.join(ROOT, "motion", f"{name}.json"), "w") as f:
            json.dump({"icon": name, "parts": parts, "partMap": pm, "options": []}, f, indent=2, ensure_ascii=False)
            f.write("\n")
with open(os.path.join(ROOT, "motion/keyframes/springs.json"), "w") as f:
    json.dump(out, f, separators=(",", ":"), ensure_ascii=False)
print("ghi", len(out), "icon (30 làm tay, 20 đổi từ custom.json)")
