"""The HD straw-hat farmer (29 Nov 2026) from the user's ChatGPT sheets in art_incoming/farmer_hd/.

  src/hd_world/farmer2_walk.webp   4 rows (down, left, right, up) x 17 frames of 24x32 at 6x:
                                   column 0 is the standing pose (the first idle frame), columns 1-16 the walk cycle
  src/hd_world/farmer2_idle.webp   4 rows x 8 frames of 24x32 at 6x: breathing and blinking, per direction
  src/hd_world/farmer2_tools.webp  60 frames of 40x48 at 5x, 8 a row: frame (tool * 3 + view) * 4 + phase,
                                   tools hoe, can, axe, pickaxe, scythe; views front, side (faces right), back.
                                   Facing left is the side view flipped in game.
  src/hd_world/farmer2_fx.webp     extra actions, 40x48 at 5x, 8 a row, in the order of FX below (4 frames each)
  src/hd_world/farmer2_ride.webp   4 rows (down, left, right, up) x 4 frames of 24x32 at 6x: sitting astride, bobbing

All frames share one scale (the sheets were drawn at the same size), feet on one ground line, centred on the boots,
so nothing jumps between frames or animations.  Run from the repo root:  python3 tools/art/cut_farmer2.py
"""
import json, sys
import numpy as np
from PIL import Image
sys.path.insert(0, 'tools/art')
import cut_thirds as C
import cut_hd as H

A = 'art_incoming/farmer_hd/'
OUT = 'src/hd_world/'
HEIGHT = 31          # the farmer stands 31 game pixels tall, like the old one
STAND = 278          # the standing figure's height on the sheets
FX = ['item', 'eat', 'cast', 'reel', 'cheer', 'plant_d', 'plant_s', 'plant_u', 'pick_d', 'pick_s', 'pick_u', 'pet', 'wave']


def sheet(name):
    """the sheets are a regular 4 x 4 grid: cut each cell on its own (cutting at the gaps between figures clipped long arms)"""
    a, m = C.load(A + name + '.png'); Hh, W = m.shape
    return [[C.piece(a, m, r * Hh // 4, (r + 1) * Hh // 4, c * W // 4, (c + 1) * W // 4) for c in range(4)] for r in range(4)]


def boots_x(o):
    """the middle of the boots: brown pixels in the bottom eighth (tool heads, seeds and turnips there are ignored)"""
    m = o['mask']; h = m.shape[0]; y0 = int(h * .87); rgb = o['rgb'][y0:].astype(int)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    boot = m[y0:] & (r > g) & (g > b) & (r - b > 50) & (r > 70)
    ys, xs = np.where(boot)
    if len(xs) < 30: ys, xs = np.where(m[y0:])
    return xs.mean() if len(xs) else m.shape[1] / 2


def head_x(o):
    """the middle of the hat and head (top quarter of the figure): walking, this is what should glide along evenly"""
    m = o['mask']; h = m.shape[0]; ys, xs = np.where(m[:int(h * .25)]); return xs.mean() if len(xs) else m.shape[1] / 2


def place(o, s, W, Hh, cx, bottom, flip=False, anchor=None):
    im = H.soft(o, s)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    bx = boots_x(o) if anchor is None else anchor
    if flip: bx = o['mask'].shape[1] - bx
    cell = Image.new('RGBA', (W, Hh))
    cell.paste(im, (int(round(cx - bx * s)), int(round(bottom - o['mask'].shape[0] * s))), im)
    return cell


def strip(frames, cols, W, Hh):
    out = Image.new('RGBA', (W * cols, Hh * ((len(frames) + cols - 1) // cols)))
    for i, f in enumerate(frames): out.paste(f, ((i % cols) * W, (i // cols) * Hh))
    assert out.width <= 4096 and out.height <= 4096, out.size
    return out


def main():
    K6, K5 = 6, 5
    s6, s5 = HEIGHT * K6 / STAND, HEIGHT * K5 / STAND
    FW, FH = 32 * K6, 34 * K6   # (30 Nov: roomier than the old 24 x 32, so swinging feet and the hat brim are never clipped)
    wd, ws, wu, idle = sheet('walk_down'), sheet('walk_side'), sheet('walk_up'), sheet('actions/01_Idle')
    cyc = lambda g: [g[r][c] for r in range(4) for c in range(4)]
    # idle frames per direction (8 each): front = rows 1-2; side = row 3 (drawn facing left) and back, each ping-ponged
    pp = lambda row: row + row[2:0:-1] + row[:2]
    idl = {'down': idle[0] + idle[1], 'right': pp(idle[2]), 'up': pp(idle[3])}   # (the idle side row faces right)
    side = cyc(ws); side = side[1:8] + side[9:16]   # the sheet holds each heel-strike twice (frames 15/0 and 7/8): once is smoother
    walk = {'down': cyc(wd), 'right': side, 'up': cyc(wu)}
    G = FH - K6 // 2
    rows_w, rows_i = [], []
    for d in ['down', 'left', 'right', 'up']:
        if d == 'left': w, fl_w = walk['right'], True
        else: w, fl_w = walk[d], False
        if d == 'left': i, fl_i = idl['right'], True
        else: i, fl_i = idl[d], False
        # 30 Nov: walk and idle frames are lined up on the head, not the boots (on the boots the body slid back and forth
        # up to 7 game pixels as the stride changed, which looked janky); the feet now swing under a steady body
        fr = [place(o, s6, FW, FH, FW / 2, G, fl_w, head_x(o)) for o in w]
        fr += fr[-1:] * (16 - len(fr))                 # rows are 16 long; the game reads the real length from WALK2_N
        rows_w += [place(i[0], s6, FW, FH, FW / 2, G, fl_i, head_x(i[0]))] + fr
        rows_i += [place(o, s6, FW, FH, FW / 2, G, fl_i, head_x(o)) for o in i]
    strip(rows_w, 17, FW, FH).save(OUT + 'farmer2_walk.webp', 'WEBP', quality=90, method=6)
    strip(rows_i, 8, FW, FH).save(OUT + 'farmer2_idle.webp', 'WEBP', quality=90, method=6)

    # riding: the rider sits astride an invisible saddle (rows: front, right, back; left is the right mirrored)
    rd = sheet('actions/07_Riding')
    rows_r = []
    for d in ['down', 'left', 'right', 'up']:
        row = {'down': rd[0], 'left': rd[1], 'right': rd[1], 'up': rd[2]}[d]
        rows_r += [place(o, s6, FW, FH, FW / 2, G, d == 'left') for o in row]
    strip(rows_r, 4, FW, FH).save(OUT + 'farmer2_ride.webp', 'WEBP', quality=90, method=6)

    TW, TH = 40 * K5, 48 * K5
    G5 = 46 * K5
    tools = []
    for t in ['02_Hoe', '03_Watering_Can', '04_Axe', '05_Pickaxe', '06_Scythe']:
        g = sheet('actions/' + t)
        for v in range(3):
            tools += [place(o, s5, TW, TH, TW / 2, G5) for o in g[v]]   # each frame centred on its boots, so the body stays put
    strip(tools, 8, TW, TH).save(OUT + 'farmer2_tools.webp', 'WEBP', quality=90, method=6)

    hoe, can, axe, pick, scy = (sheet('actions/' + t) for t in ['02_Hoe', '03_Watering_Can', '04_Axe', '05_Pickaxe', '06_Scythe'])
    ph, mo = sheet('actions/08_Plant_Harvest'), sheet('actions/09_More')
    src = {'item': hoe[3], 'eat': can[3], 'cast': axe[3], 'reel': pick[3], 'cheer': scy[3],
           'plant_d': ph[0], 'plant_s': ph[1], 'plant_u': mo[0], 'pick_d': ph[2], 'pick_s': ph[3], 'pick_u': mo[1],
           'pet': mo[2], 'wave': mo[3]}
    fx = []
    for n in FX:
        fx += [place(o, s5, TW, TH, TW / 2 - (6 * K5 if n in ('cast', 'reel') else 0), G5) for o in src[n]]
    strip(fx, 8, TW, TH).save(OUT + 'farmer2_fx.webp', 'WEBP', quality=90, method=6)
    print('done', json.dumps({'fx': FX, 'walkN': {'down': 16, 'side': 14, 'up': 16}}))


if __name__ == '__main__':
    main()
