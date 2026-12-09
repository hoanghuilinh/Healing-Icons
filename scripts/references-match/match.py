import numpy as np, json, re, collections, os
H = np.load("F_healing.npy"); hn = json.load(open("F_healing.json"))
I = np.load("F_iconly.npy"); inn = json.load(open("F_iconly.json"))
idx = {a["id"]: a for a in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../references/iconly-animations/index.json")))}
ids = sorted({int(n.split("-")[0]) for n in inn})
col = {i: k for k, i in enumerate(ids)}
S = H @ I.T  # cosine-ish
# lấy max theo 2 khung của cùng animation
M = np.full((len(hn), len(ids)), -9, np.float32)
for j, n in enumerate(inn):
    c = col[int(n.split("-")[0])]; M[:, c] = np.maximum(M[:, c], S[:, j])
np.save("M.npy", M); json.dump({"hn": hn, "ids": ids}, open("M.json", "w"))
print(M.shape, np.percentile(M.max(1), [10, 50, 90]))
