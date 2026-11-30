"""Pets you adopt from Hattie (src/pets.js): art_incoming/pets/<Name>.png, 4x4 walk sheets on transparent
(rows down, left, right, up) -> src/hd_world/pet_<name>.webp, 4x4 frames of 24x24 game px at 6x, feet at the
bottom of each frame. Sized from the user's still pictures (art_incoming/farmhouse2/pets, drawn at 140px a tile).
Also src/hd/pet_<name>_i.webp, the still picture, for menus."""
import numpy as np
from PIL import Image
K, CELL, TP = 6, 24 * 6, 140
PETS = {'bramble': ('Bramble', 'bramble-terrier'), 'clover': ('Clover', 'clover-rabbit'), 'hazel': ('Hazel', 'hazel-hedgehog'),
        'marmalade': ('Marmalade', 'marmalade-tabby'), 'pip': ('Pip', 'pip-ferret'), 'puddle': ('Puddle', 'puddle-duckling')}


def tuxedo(im):
    """30 Nov: the player asked for a black-and-white tuxedo cat: the ginger fur turns black (keeping its shading),
    the cream chest, paws and muzzle turn white; the pink nose and ears stay"""
    import colorsys
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; rgb = a[..., :3]
    mx, mn = rgb.max(2), rgb.min(2); v = mx; sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) % 360
    pink = (hue > 330) | (hue < 8) & (sat > .25) & (b > g)
    ginger = (hue >= 8) & (hue <= 50) & (sat > .38) & ~pink
    cream = (sat <= .38) & (v > .55) & ~pink
    out = rgb.copy()
    dk = .05 + .17 * v ** 2.2; out[ginger] = np.stack([dk, dk, dk * 1.06], -1)[ginger]
    wt = .72 + .28 * v; out[cream] = np.stack([wt, wt, wt * .99], -1)[cream]
    a[..., :3] = np.clip(out, 0, 1); return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')


for key, (sheet, still) in PETS.items():
    st = Image.open(f'art_incoming/farmhouse2/pets/{still}.png').convert('RGBA'); st = st.crop(st.getbbox())
    want_h = min(1.25, max(.6, st.height / TP * 1.7)) * 16 * K   # (30 Nov: bigger, they were hard to see)   # the still's height (a bit bigger, the small ones at least half a tile), in 6x px
    im = Image.open(f'art_incoming/pets/{sheet}.png').convert('RGBA')
    if key == 'marmalade': im, st = tuxedo(im), tuxedo(st)
    cw, ch = im.width // 4, im.height // 4
    cells = [[im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)) for c in range(4)] for r in range(4)]
    for row in cells:
        for i, c in enumerate(row):   # drop faint stray pixels
            a = np.asarray(c).copy(); a[a[..., 3] < 24] = 0; row[i] = Image.fromarray(a)
    front_h = np.mean([c.getbbox()[3] - c.getbbox()[1] for c in cells[0]])
    s = want_h / front_h
    out = Image.new('RGBA', (CELL * 4, CELL * 4))
    for r in range(4):
        for c in range(4):
            fr = cells[r][c]; fr = fr.crop(fr.getbbox()); fr = fr.resize((max(1, round(fr.width * s)), max(1, round(fr.height * s))), Image.LANCZOS)
            out.paste(fr, (c * CELL + (CELL - fr.width) // 2, r * CELL + CELL - 3 - fr.height), fr)
    out.save(f'src/hd_world/pet_{key}.webp', 'WEBP', quality=90, method=6)
    k = 200 / max(st.size); ic = st.resize((round(st.width * k), round(st.height * k)), Image.LANCZOS); sq = Image.new('RGBA', (220, 220)); sq.paste(ic, ((220 - ic.width) // 2, (220 - ic.height) // 2), ic)
    sq.save(f'src/hd/pet_{key}_i.webp', 'WEBP', quality=90, method=6)
    print(key, round(want_h / K / 16, 2), 'tiles tall')
