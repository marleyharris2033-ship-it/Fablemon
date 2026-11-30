"""30 Nov: Marigold's new walk sheet and Bramble's and Marigold's new portraits (art_incoming/batch3)."""
import sys, numpy as np
sys.path.insert(0, 'tools/art')
from PIL import Image
import cut_hd as H
from cut_hd_town import fixed

BG = (207, 227, 177, 255)


def bust(o):
    """a new (big) portrait cut-out -> 240px, filling the width, sitting on the bottom edge"""
    k = min(236 / o['mask'].shape[1], 236 / o['mask'].shape[0]); im = H.soft(o, k)
    c = Image.new('RGBA', (240, 240), BG); c.alpha_composite(im, ((240 - im.width) // 2, 240 - im.height)); return c.convert('RGB')


def save(im, path): im.save(path, 'WEBP', quality=90, method=6)


# Marigold's new walk: 4 rows x 3 frames (step, stand, step) -> the game's 4 x 4 of 28x32 cells, at 3x
g = fixed('art_incoming/batch3/marigold_walk.png', 4, 3)
k = 30 * 3 / max(o['mask'].shape[0] for row in g for o in row)
sheet = Image.new('RGBA', (112 * 3, 128 * 3))
for r in range(4):
    for c, j in enumerate((0, 1, 2, 1)):
        im = H.soft(g[r][j], k); sheet.alpha_composite(im, (c * 84 + (84 - im.width) // 2, r * 96 + 96 - im.height))
save(sheet, 'src/hd_world/npc_marigold.webp')
# Bramble (row 0) and Marigold (row 1): 4 faces each, same order as portraits.png
g = fixed('art_incoming/batch3/bramble_marigold_portraits.png', 2, 4)
for r, n in enumerate(('bramble', 'marigold')):
    for f in range(4): save(bust(g[r][f]), f'src/hd/port_{n}_{f}.webp')
print('done')


# ---- 30 Nov: the villager sheets (art_incoming/batch3v): 2 portraits on top, then a 4x4 walk (down, left, right, up)
from scipy import ndimage
import cut_thirds as C

V = 'art_incoming/batch3v/'
OUT_OF = {'Barney': ('npc_barney', 'barney'), 'Fenwick': ('npc_fenwick', 'fenwick'), 'Finn': ('npc_finn', 'finn'), 'Gideon': ('npc_gideon', 'gideon'),
          'Hattie': ('npc_hattie', 'hattie'), 'Ivy': ('npc_ivy', 'ivy'), 'Poppy': ('npc_poppy', 'poppy'), 'Robin': ('npc_robin', 'robin'), 'Rowan': ('npc_rowan', 'rowan'),
          'Stanley': ('npc_stanley', 'stanley'), 'Willa': ('npc_willa', 'willa'), 'Miner': ('tr_miner', 'miner'), 'Climber': ('tr_climber', 'climber')}


def bands(m, axis, n, gap=6):
    """split a mask into n runs along an axis (rows: axis=1 sums), merging the closest runs until n remain"""
    on = m.sum(axis) > 0; runs = []; i = 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            runs.append([i, j]); i = j
        else: i += 1
    while len(runs) > n:
        g = min(range(len(runs) - 1), key=lambda k: runs[k + 1][0] - runs[k][1]); runs[g] = [runs[g][0], runs[g + 1][1]]; del runs[g + 1]
    return runs


def piece(a, m, y0, y1, x0, x1):
    g = m[y0:y1, x0:x1]; ys, xs = np.where(g); sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    return dict(rgb=a[y0:y1, x0:x1][sl], mask=g[sl])


def old_fit(path):
    """the old sheet's tallest figure and its gap under the feet (1x pixels), so the new one stands the same height"""
    a = np.array(Image.open(path).convert('RGBA'))[..., 3] > 0; hs, pads = [], []
    for r in range(4):
        for c in range(4):
            cell = a[r * 32:(r + 1) * 32, c * 28:(c + 1) * 28]; ys = np.where(cell.any(1))[0]
            if len(ys): hs.append(ys[-1] - ys[0] + 1); pads.append(31 - ys[-1])
    return max(hs), int(np.median(pads))


def villager(name, sheet, who):
    a, m = C.load(V + name + '.png'); m = ndimage.binary_opening(m, iterations=1)
    rows = bands(m, 1, 5)
    py0, py1 = rows[0]; cols = bands(m[py0:py1], 0, 2, )
    for f, (x0, x1) in enumerate(cols): save(bust(piece(a, m, py0, py1, x0, x1)), f'src/hd/port_{who}_{f}.webp')
    frames = []
    for (y0, y1) in rows[1:]:
        frames.append([piece(a, m, y0, y1, x0, x1) for (x0, x1) in bands(m[y0:y1], 0, 4)])
    oh, pad = old_fit(f'src/{sheet}.png')
    k = oh * 3 / max(o['mask'].shape[0] for row in frames for o in row)
    out = Image.new('RGBA', (336, 384))
    for r in range(4):
        for c in range(4):
            im = H.soft(frames[r][c], k); out.alpha_composite(im, (c * 84 + (84 - im.width) // 2, r * 96 + 96 - pad * 3 - im.height))
    save(out, f'src/hd_world/{sheet}.webp')


for name, (sheet, who) in OUT_OF.items(): villager(name, sheet, who)
print('villagers done')
