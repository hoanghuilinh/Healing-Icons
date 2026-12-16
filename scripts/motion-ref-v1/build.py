import json, os, re
# Chạy sau gen.py. Cần public/svg (npm run icons) và assign.json của scripts/references-match (WORK, mặc định /tmp/hl-match).
W = os.environ.get("WORK", "/tmp/hl-match")
ROOT = os.path.join(os.path.dirname(__file__), "../..")
meta = json.load(open("meta20.json")); css = open("motion20.css").read()
A = json.load(open(os.path.join(W, "assign.json")))
TIER = {0: "Sát nhất", 1: "Trung bình", 2: "Kém"}
icons = {}
for n in meta:
    b = {}
    for st in ["outline", "outline-duo", "fill", "fill-duo"]:
        try: s = open(os.path.join(ROOT, f"public/svg/{st}/{n}.svg")).read()
        except FileNotFoundError: continue
        b[st] = re.sub(r"^<svg[^>]*>|</svg>\s*$", "", s.strip())
    icons[n] = {"b": b, **meta[n], "tier": TIER[A[n]["tier"]] if n in A else ""}
html = open("page.html").read().replace("/*CSS*/", css).replace("__DATA__", json.dumps(icons).replace("</", "<\\/"))
open("index.html", "w").write(html); print(len(html)//1024, "KB")
