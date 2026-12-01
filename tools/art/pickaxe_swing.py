"""Make the farmer's pickaxe swing from the pack's axe swing (farmer row 9): the axe head on each frame
is covered by a curved pickaxe head drawn on the pixel grid in the pack's own ink and metal colours."""
from PIL import Image
import math
INK, ML, MM, MD = (58, 58, 80, 255), (164, 187, 213, 255), (115, 140, 168, 255), (86, 89, 114, 255)
HANDLE = {(199, 140, 89), (181, 117, 77), (168, 95, 70)}
def metal(p): return p[3] and p[2] > p[0] + 25 and p[2] > 120
def frame(fr):
    fr = fr.copy(); px = fr.load(); w, h = fr.size
    met = [(x, y) for y in range(h) for x in range(w) if metal(px[x, y])]
    han = [(x, y) for y in range(h) for x in range(w) if px[x, y][:3] in HANDLE and px[x, y][3]]
    if not han: return fr
    # the handle end furthest from the body; the head is the metal within reach of it
    tip = max(han, key=lambda p: math.hypot(p[0] - 24, p[1] - 44))
    head = [m for m in met if math.hypot(m[0] - tip[0], m[1] - tip[1]) <= 3.2]
    if not head: return fr
    cx = sum(x for x, _ in head) / len(head); cy = sum(y for _, y in head) / len(head)
    hx = sum(x for x, _ in han) / len(han); hy = sum(y for _, y in han) / len(han)
    dx, dy = tip[0] - hx, tip[1] - hy; n = math.hypot(dx, dy) or 1; dx, dy = dx / n, dy / n; qx, qy = -dy, dx
    cx, cy = tip[0] + dx, tip[1] + dy
    # clear the old head (metal pixels and their ink rim that sit outside the body)
    for x, y in head: px[x, y] = (0, 0, 0, 0)
    bar = {}
    for t in range(-3, 4):
        b = abs(t) * .45
        x, y = round(cx + qx * t - dx * b), round(cy + qy * t - dy * b)
        bar[(x, y)] = ML if t <= 0 else MM
    for (x, y) in list(bar):
        for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            k = (x + ox, y + oy)
            if k not in bar and 0 <= k[0] < w and 0 <= k[1] < h and (px[k][3] == 0 or metal(px[k])): px[k] = INK
    for (x, y), c in bar.items():
        if 0 <= x < w and 0 <= y < h: px[x, y] = c
    return fr
def row(sheet_row):
    out = sheet_row.copy()
    for i in range(sheet_row.width // 48): out.paste(frame(sheet_row.crop((i * 48, 0, i * 48 + 48, 64))), (i * 48, 0))
    return out
if __name__ == '__main__':
    import sys
    f = Image.open(sys.argv[1]).convert('RGBA'); r = f.crop((0, 9 * 64, 40 * 48, 10 * 64)); o = row(r)
    for src, y in ((r, 0), (o, 64)):
        pass
    bg = Image.new('RGBA', (40 * 48, 128), (150, 190, 120, 255)); bg.alpha_composite(r, (0, 0)); bg.alpha_composite(o, (0, 64))
    bg.resize((40 * 48 * 3, 384), Image.NEAREST).save(sys.argv[2])
