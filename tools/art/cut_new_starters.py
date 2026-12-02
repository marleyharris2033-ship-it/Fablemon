"""The new starters (user's ChatGPT sheets, 2 Dec 2026): Flickit (fire fox), Skimble (water otter), Knellum (grass spirit).
Each comes as a walk sheet (3 columns: step, stand, step; rows down, left, right, up) and a battle sheet (4 columns;
rows attack down/left/right/up, hit, sleepy (unused), faint). Magenta keyed from the edges, rebuilt on a pixel grid
(block averages, see boxsnap) sized so the creature stands about as tall as Emberkin next to the 22px farmer (Art Bible s.4), its colours pulled
onto the project palette where a close match exists and its outline set to the slate #3A3A50 (s.6), then packed into
the game's 4x10 Fablemon layout with one feet line (s.2, s.5)."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
from pack_frames import frames, place
from pixel_snap import load_pal
SRC = os.path.join(ROOT, 'art', 'fablemon', 'source', 'new_starters')
PAL = load_pal(os.path.join(ROOT, 'art', 'fablemon_sampled_palette.gpl'))
OUTLINE = np.array([0x3A, 0x3A, 0x50])
DARK = .4
EYES = np.array([0x24, 0x22, 0x34])

def key(path):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(int)
    d = np.sqrt(((a[..., :3] - [255, 0, 255]) ** 2).sum(2))
    loose = d < 170; lab, n = ndimage.label(loose)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge)) | (d < 90)
    fr = ndimage.binary_dilation(bg) & ~bg & (a[..., 0] > 150) & (a[..., 2] > 150) & (a[..., 1] < 140)   # pink fringe
    a[..., 3] = np.where(bg | fr, 0, 255)
    return Image.fromarray(a.astype(np.uint8))

def palette(imgs, ncol):
    ops = np.concatenate([np.asarray(k)[np.asarray(k)[..., 3] > 0][:, :3] for k in imgs])
    q = Image.fromarray(ops[::3].reshape(1, -1, 3).astype(np.uint8)).quantize(ncol, method=Image.Quantize.MEDIANCUT)
    P = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    out = []
    for c in P:   # the darkest colours become the slate outline; others move to a close project colour if there is one
        if c.sum() < 190: out.append(OUTLINE); continue
        d = np.sqrt(((PAL - c) ** 2).sum(1)); out.append(PAL[d.argmin()] if d.min() < 26 else c)
    return np.array(out)

# each output pixel takes the average colour of the source block it covers (nearest palette colour), except that
# outline-dark blocks stay outline and small bright accents (eyes, embers, sparks) survive, then the silhouette gets
# a clean slate edge. This keeps faces readable when the AI art is brought down to the game's size.
def boxsnap(im, b, P, dark=.22, acc=.2):
    a = np.asarray(im).astype(int); h, w = a.shape[:2]; nw, nh = max(1, round(w / b)), max(1, round(h / b)); bx, by = w / nw, h / nh
    idx = ((a[..., :3].reshape(-1, 1, 3) - P[None]) ** 2).sum(2).argmin(1).reshape(h, w); idx[a[..., 3] < 128] = -1
    dk = {i for i, c in enumerate(P) if (c == OUTLINE).all()}
    out = np.zeros((nh, nw, 4), np.uint8)
    for j in range(nh):
        for i in range(nw):
            blk = idx[int(j * by):int((j + 1) * by), int(i * bx):int((i + 1) * bx)].ravel(); op = blk[blk >= 0]
            if len(op) < len(blk) * .5: continue
            v, cn = np.unique(op, return_counts=True)
            dsh = sum(cc for vv, cc in zip(v, cn) if vv in dk)
            if dsh >= len(op) * dark: k = next(iter(dk))
            else:
                mean = P[op].mean(0)
                # a small bright/saturated accent (eyes, embers) survives if it is far from the average and covers enough
                accs = [(cc, vv) for vv, cc in zip(v, cn) if cc >= len(op) * acc and np.abs(P[vv] - mean).sum() > 120 and np.ptp(P[vv]) > 90]
                k = max(accs)[1] if accs else ((P - mean) ** 2).sum(1).argmin()
            out[j, i, :3] = P[k]; out[j, i, 3] = 255
    # features: small dark marks (eyes, mouths) and small bright marks (glowing eyes) inside the body are stamped back in
    al = a[..., 3] >= 128; deep = ndimage.binary_erosion(al, iterations=max(2, int(b * .6)))
    rgb = a[..., :3]; lum = rgb.sum(2); sat = rgb.max(2) - rgb.min(2)
    for mask, col in ((deep & (lum < 170), None), (deep & (sat > 110) & (lum > 300), 'acc')):
        lab, n = ndimage.label(mask)
        for k, sl in enumerate(ndimage.find_objects(lab), 1):
            area = (lab[sl] == k).sum()
            if not (b * b * .25 <= area <= b * b * 6): continue
            ys, xs = np.where(lab == k); c = EYES if col is None else P[((rgb[ys, xs].mean(0) - P) ** 2).sum(1).argmin()]
            cy, cx = ys.mean() / by, xs.mean() / bx; hgt = (ys.max() - ys.min() + 1) / by   # one pixel wide, one or two tall, like the farmer's eyes
            pts = [(int(cy), int(cx))] if hgt < 1.6 else [(int(cy - .45), int(cx)), (int(cy + .45), int(cx))]
            for (yy, xx) in pts:
                if 0 <= yy < nh and 0 <= xx < nw and out[yy, xx, 3]: out[yy, xx, :3] = c
    m = out[..., 3] > 0; outside = ndimage.binary_fill_holes(m); edge = m & ~ndimage.binary_erosion(outside, np.ones((3, 3)))
    inner = m & ~edge & (out[..., :3] == OUTLINE).all(2); out[inner, :3] = EYES   # eyes and inner lines a shade darker so faces read at game size
    out[edge, :3] = OUTLINE
    o = Image.fromarray(out, 'RGBA'); bb = o.getbbox(); return o.crop(bb) if bb else o

def body(s):
    m = np.asarray(s)[..., 3] > 0; lab, n = ndimage.label(m, np.ones((3, 3)))
    sz = ndimage.sum(m, lab, range(1, n + 1)); i = int(np.argmax(sz)) + 1; sl = ndimage.find_objects(lab)[i - 1]
    return (s, (sl[1].start + sl[1].stop) / 2, sl[0].stop)

def build(name, target, ncol=30, out=None):
    kw, kb = key(os.path.join(SRC, name + '_walk.png')), key(os.path.join(SRC, name + '_battle.png'))
    P = palette([kw, kb], ncol)
    W = frames(kw, 4, 3); B = frames(kb, 6, 4)
    hb = lambda f: np.asarray(f[0])[..., 3].any(1).sum()
    bw = hb(W[0][1]) / target; bb = hb(B[0][0]) / target
    sw = [[body(boxsnap(f[0], bw, P)) for f in row] for row in W]
    sb = [[body(boxsnap(f[0], bb, P)) if f else None for f in row] for row in B]
    rows = [[r[0], r[1], r[2], r[1]] for r in sw] + [sb[i] for i in range(4)] + [[sb[4][0], sb[4][1]], sb[5]]
    mw = max(f[0].size[0] for r in rows for f in r if f); mh = max(f[0].size[1] for r in rows for f in r if f)
    cell = max(32, int(np.ceil((max(mw, mh) + 4) / 8) * 8)); base = cell - 3
    sheet = Image.new('RGBA', (cell * 4, cell * 10))
    for r, row in enumerate(rows):
        for c, f in enumerate(row):
            if f: sheet.paste(place(f, cell, base), (c * cell, r * cell))
    sheet.save(out or os.path.join(ROOT, 'art', 'fablemon', name + '_sheet.png'))
    print(name, 'blocks', round(bw, 2), round(bb, 2), 'stand', sw[0][1][0].size, 'cell', cell, 'base', base, 'colours', len({tuple(c) for c in P}))
    return cell, base

if __name__ == '__main__':
    T = {'flickit': 27, 'skimble': 26, 'knellum': 27}
    for n in sys.argv[1:] or list(T): build(n, T[n])
