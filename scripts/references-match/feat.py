# Đặc trưng hình cho so khớp: cắt sát nét, đưa về 64px, làm mờ (bỏ qua độ dày nét), HOG + bản đồ mật độ.
import numpy as np, os, sys, json
from PIL import Image
from skimage.feature import hog
from skimage.filters import gaussian
def feat(path):
    a = 1 - np.asarray(Image.open(path).convert("L"), dtype=np.float32) / 255
    ys, xs = np.where(a > 0.3)
    if len(xs) < 5: return None
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    c = a[y0:y1, x0:x1]; h, w = c.shape; s = max(h, w) + 8
    sq = np.zeros((s, s), np.float32); sq[(s - h) // 2:(s - h) // 2 + h, (s - w) // 2:(s - w) // 2 + w] = c
    im = np.asarray(Image.fromarray((sq * 255).astype(np.uint8)).resize((64, 64), Image.LANCZOS), np.float32) / 255
    im = gaussian(im, 1.2)
    f1 = hog(im, orientations=9, pixels_per_cell=(8, 8), cells_per_block=(2, 2), feature_vector=True)
    f2 = np.asarray(Image.fromarray((im * 255).astype(np.uint8)).resize((16, 16), Image.BILINEAR), np.float32).ravel()
    f1 /= np.linalg.norm(f1) + 1e-6; f2 = f2 - f2.mean(); f2 /= np.linalg.norm(f2) + 1e-6
    return np.concatenate([f1 * 0.8, f2 * 0.6])
which, src, out = sys.argv[1:4]
names, F = [], []
for f in sorted(os.listdir(src)):
    v = feat(os.path.join(src, f))
    if v is not None: names.append(f[:-4]); F.append(v)
np.save(out + ".npy", np.array(F, np.float32)); json.dump(names, open(out + ".json", "w"))
print(which, len(names))
