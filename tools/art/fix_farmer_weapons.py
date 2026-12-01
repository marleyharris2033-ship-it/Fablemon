"""Repair ChatGPT weapon-attack sheets for the farmer (48x64 cells, 10 frames, rows right, up, left, down).
ChatGPT draws over the pack's farmer frames and tends to (a) rub out bits of the farmer where the weapon used to be,
(b) leave stray specks and see-through gaps, (c) drift a whole direction sideways. For each frame we find the pack
frame it was drawn over (same direction, small shift), put back lost farmer pixels from it (never the pack's axe),
re-centre a direction that drifted, then clear specks and fill gaps.  usage: fix_farmer_weapons.py in.png out.png"""
import sys, numpy as np
from collections import Counter
from PIL import Image
from scipy import ndimage
P = 'art_private/modern_farm/16x16/Characters_16x16/'
F = np.asarray(Image.open(P + 'Farmer_1_16x16.png').convert('RGBA')).astype(np.int16)
B = np.asarray(Image.open(P + 'Body_2_16x16.png').convert('RGBA')).astype(np.int16)
bidle = B[64:192]; BODY = set(map(tuple, bidle[bidle[..., 3] > 0][:, :3].tolist())); OUTL = {(58, 58, 80), (70, 70, 94)}
cell = lambda A, row, i: A[row * 64:row * 64 + 64, i * 48:i * 48 + 48]
def cands(d):   # pack frames facing direction d (0 right, 1 up, 2 left, 3 down): axe swing, idle, walk
    return [(9, d * 10 + i) for i in range(10)] + [(1, d * 6 + i) for i in range(6)] + [(2, d * 6 + i) for i in range(6)]
def shift(a, dx, dy): return np.roll(np.roll(a, dy, 0), dx, 1)
def axe_mask(bc):
    bo = bc[..., 3] > 0; axe = np.zeros(bo.shape, bool)
    for y, x in zip(*np.where(bo)):
        if tuple(bc[y, x, :3].tolist()) not in BODY: axe[y, x] = True
    near = ndimage.binary_dilation(axe, np.ones((3, 3)))
    for y, x in zip(*np.where(near & bo & ~axe)):
        if tuple(bc[y, x, :3].tolist()) in OUTL:
            nb = bc[max(0, y - 1):y + 2, max(0, x - 1):x + 2][..., :3].reshape(-1, 3).tolist()
            if sum(1 for p in nb if tuple(p) in BODY and tuple(p) not in OUTL) <= 1: axe[y, x] = True
    return axe
def match(fr, d):
    o = fr[..., 3] > 0; best = (0,)
    for row, i in cands(d):
        c = cell(F, row, i)
        for dy in range(-3, 4):
            for dx in range(-5, 6):
                s = shift(c, dx, dy); so = s[..., 3] > 0
                sc = (o & so & (np.abs(fr[..., :3] - s[..., :3]).sum(-1) < 10)).sum() / max(1, so.sum())
                if sc > best[0]: best = (sc, row, i, dx, dy)
    return best
def fix(src):
    a = src.copy()
    for d in range(4):
        m = [match(cell(a, d, c), d) for c in range(10)]
        mdx = int(np.median([b[3] for b in m]))
        for c in range(10):
            fr = cell(a, d, c)
            if abs(mdx) >= 2: fr[:] = shift(fr.copy(), -mdx, 0); fr[:, (48 - mdx if mdx > 0 else 0):(48 if mdx > 0 else -mdx)] = 0
            sc, row, i, dx, dy = m[c]
            if sc >= .55:
                base = shift(cell(F, row, i), dx - mdx, dy); axe = shift(axe_mask(cell(B, row, i)), dx - mdx, dy)
                fill = (base[..., 3] > 0) & (fr[..., 3] == 0) & ~axe
                fr[fill] = base[fill]
            o = fr[..., 3] > 0; lab, n = ndimage.label(o, np.ones((3, 3)))
            if n > 1:
                sz = ndimage.sum(o, lab, range(1, n + 1)); main = int(np.argmax(sz)) + 1
                for k in range(1, n + 1):
                    if k != main and sz[k - 1] <= 3: fr[lab == k] = 0
            o = fr[..., 3] > 0; lab, n = ndimage.label(~o)
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist())
            for k in range(1, n + 1):
                mk = lab == k
                if k in edge or mk.sum() > 8: continue
                ring = ndimage.binary_dilation(mk, np.ones((3, 3))) & ~mk & o
                cols = Counter(map(tuple, fr[ring][:, :3].tolist())); light = [cc for cc, _ in cols.most_common() if sum(cc) > 230]
                fr[mk, :3] = light[0] if light else cols.most_common(1)[0][0]; fr[mk, 3] = 255
            for _ in range(2):
                o = fr[..., 3] > 0; add = []
                for y in range(1, 63):
                    for x in range(1, 47):
                        if o[y, x]: continue
                        on = [p for p in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)) if o[p]]
                        if len(on) >= 3:
                            cols = [tuple(fr[p][:3].tolist()) for p in on]; inner = [cc for cc in cols if sum(cc) > 230] or cols
                            add.append((y, x, max(set(inner), key=inner.count)))
                for y, x, col in add: fr[y, x, :3] = col; fr[y, x, 3] = 255
        print('  row', d, 'shifted' if abs(mdx) >= 2 else 'kept', -mdx if abs(mdx) >= 2 else 0, 'scores', [round(b[0], 2) for b in m])
    return a
if __name__ == '__main__':
    src = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.int16)
    out = fix(src); print(sys.argv[1], 'changed', int((np.abs(out - src).sum(-1) > 0).sum()))
    Image.fromarray(out.astype(np.uint8)).save(sys.argv[2])
