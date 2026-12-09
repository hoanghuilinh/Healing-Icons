import numpy as np, json, re, os, collections
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
M = np.load("M.npy"); d = json.load(open("M.json")); hn = d["hn"]; ids = d["ids"]
A = {a["id"]: a for a in json.load(open(REPO + "/references/iconly-animations/index.json"))}
tags = json.load(open(REPO + "/data/tags.json"))
GENERIC = {"square","circle","line","lines","outline","fill","alt","box","rounded","2","3","icon","interface","ui","simple","small","big","light","bold","duo","plus","minus","add","remove","check","close","x","dot","dots","dashed","open","off","on","up","down","left","right","arrow","arrows","front","side","new","the","and","with","of","a"}
W = lambda s: {w for w in re.split(r"[^a-z0-9]+", s.lower()) if w and not w.isdigit()}
STEM = lambda w: w[:-1] if len(w) > 4 and w.endswith("s") else w
CORE = lambda ws: {STEM(w) for w in ws if w not in GENERIC and len(w) > 2}
AW = [W(A[i]["name"]) | {w for t in A[i]["tags"] for w in W(t)} for i in ids]
AN = [W(A[i]["name"]) for i in ids]
res = {}
for r, key in enumerate(hn):
    n, st = key.rsplit(".", 1)
    if st != "outline": continue
    hw = W(n); ht = hw | {w for t in tags.get(n, []) for w in W(t)}
    vis = M[r]; cand = np.argsort(-vis)[:40]
    scored = []
    for c in cand:
        same = bool(CORE(hw) & CORE(AN[c])) or len(CORE(ht) & CORE(AW[c])) >= 1
        scored.append((float(vis[c]) + (0.07 if same else 0), float(vis[c]), ids[c], same))
    scored.sort(reverse=True)
    top = scored[:3]; v, same = top[0][1], top[0][3]
    tier = 0 if (v >= 0.75 and same) else 1 if ((v >= 0.65 and same) or v >= 0.77) else 2
    res[n] = {"tier": tier, "same": same, "c": [(i, round(s, 3)) for _, s, i, _ in top]}
json.dump(res, open("assign.json", "w"))
c = collections.Counter(x["tier"] for x in res.values()); print(len(res), c)
u = {x["c"][0][0] for x in res.values()}; u3 = {i for x in res.values() for i, _ in x["c"]}
sz = lambda S: sum(os.path.getsize(REPO + "/references/iconly-animations/" + A[i]["file"]) for i in S) / 1e6
print("unique top1", len(u), round(sz(u)), "MB; top3", len(u3), round(sz(u3)), "MB")
for t in range(3): print(t, round(sz({x['c'][0][0] for x in res.values() if x['tier']==t})), "MB")
