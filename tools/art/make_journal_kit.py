"""The field journal menu (the user's 'Beneath the Bloom' journal mockup, 2 Dec 2026), redrawn at the game's own UI
pixel density (Art Bible s.4: 9-slice, slate outline, timber/cream with green and amber accents). Writes
art/ui_kit/journal_kit.png + journal_pieces.json and adds a journal icon to top_icons.png."""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
INK, DK = H('#3A3A50'), H('#18271B')
LE0, LE1, LE2, LE3 = H('#1F3A28'), H('#24482F'), H('#2B5236'), H('#3E6B47')
ST1, ST2 = H('#CA8854'), H('#E6AE55')
PG, PGH, PGE, PGL, PG1, PG2, PG3 = H('#F6E4C6'), H('#FBEBD2'), H('#C9A87E'), H('#E6CBA5'), H('#EED6B4'), H('#E4C8A2'), H('#D6B78E')
BR0, BR1, BR2, BR3 = H('#5C3A1C'), H('#9A6A2E'), H('#DAA463'), H('#F2C46A')
SL, SLL, SLS = H('#EBD7B2'), H('#AD936D'), H('#E0C9A0')
CRM = H('#FFF0CD')
FERN = H('#E2C9A0')
def cv(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), c)
def rr(im, x0, y0, x1, y1, c, r=0):
    for y in range(y0, y1 + 1):
        d = max(0, r - (y - y0), r - (y1 - y))
        for x in range(x0 + d, x1 - d + 1): px(im, x, y, c)
def art(im, x0, y0, rows, pal):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': px(im, x0 + i, y0 + j, pal[ch])

def cover(n=32):
    im = cv(n, n); rr(im, 0, 0, n - 1, n - 1, DK, 2); rr(im, 1, 1, n - 2, n - 2, LE1, 1)
    for y in range(1, n - 1):
        for x in range(1, n - 1):
            if (x * 7 + y * 13) % 11 == 0: px(im, x, y, LE2)
            elif (x * 5 + y * 3) % 17 == 0: px(im, x, y, LE0)
    for x in range(3, n - 3): px(im, x, 1, LE3)
    for i in range(4, n - 4):   # stitching, 2 on 2 off, 3px in from the edge
        if i % 4 < 2:
            for (x, y) in ((i, 3), (i, n - 4), (3, i), (n - 4, i)): px(im, x, y, ST1)
    return im

def corner():
    im = cv(11, 11)
    art(im, 0, 0, ['oooooooooo.', 'oabbbbbbbbo', 'obcccbbbbbo', 'obcdcbbaoo.', 'obcccbao...', 'obbbbao....', 'obbbao.....', 'obbao......', 'obao.......', 'obo........', '.o.........'],
        {'o': BR0, 'a': BR1, 'b': BR2, 'c': BR3, 'd': BR0})
    return im

def page(side):   # 24x24, slice 8: outer edge on three sides, a shaded gutter by the spine
    im = cv(24, 24); rr(im, 0, 0, 23, 23, PG)
    for x in range(24): px(im, x, 0, PGE); px(im, x, 1, PGH); px(im, x, 23, PGE); px(im, x, 22, PGL)
    for y in range(24): px(im, 0, y, PGE); px(im, 1, y, PGH)
    for y in range(2, 22):
        for i, c in enumerate((PG3, PG2, PG1, PG1)): px(im, 23 - i, y, c)
    for x in range(20, 24): px(im, x, 0, PGE); px(im, x, 23, PGE)
    if side == 'r': im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im

def fern(flip=False):
    im = cv(18, 16)
    art(im, 0, 0, ['................', '.............f..', '..........f..f..', '...........f.f..', '.......f..f.ff..', '........f.fff...', '....f..f.fff..f.', '.....f.fff...f..',
                   '..f..fff...ff...', '...ffff..ff.....', '.f.fff.ff.......', '..fffff.........', '.ffff...........', 'fff.............', 'ff..............', 'f...............'], {'f': FERN})
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im

def spine():
    im = cv(8, 24)
    for y in range(24):
        for x in range(8): px(im, x, y, LE1 if 1 <= x <= 6 else DK)
        px(im, 2, y, LE2); px(im, 5, y, LE0)
    return im

def strap():   # the little leather strap over the spine at top and bottom
    im = cv(10, 9); rr(im, 0, 0, 9, 8, DK, 1); rr(im, 1, 1, 8, 7, LE2, 1); rr(im, 2, 2, 7, 6, LE1)
    for x in range(2, 8): px(im, x, 1, LE3)
    return im

def charm():   # the brass sprig that hangs from the bottom strap
    im = cv(11, 14)
    art(im, 0, 0, ['.....o.....', '....oao....', '.....o.....', '.....o.....', '....oco....', '.oo.oco.oo.', 'obbooco.obbo', '.obbbcbbbo.', '..oobcboo..', '....oco....', '....oco....', '.....o.....', '...........', '...........'],
        {'o': BR0, 'a': BR2, 'b': BR2, 'c': BR3})
    return im

def ribbon(col, w):
    dark = tuple(max(0, int(v * .72)) for v in col[:3]) + (255,)
    im = cv(w, 15)
    for y in range(15):
        notch = abs(y - 7)
        for x in range(w - 4 + (4 - (4 - notch // 2 if notch < 8 else 0)) if False else w):
            pass
    for y in range(15):
        cut = 4 - min(4, abs(y - 7) * 4 // 7)          # how far the v-notch eats in on this row
        for x in range(0, w - cut): px(im, x, y, col)
        px(im, w - cut - 1, y, INK)
    for x in range(w): px(im, x, 0, INK) if im.getpixel((x, 0))[3] else None; px(im, x, 14, INK) if im.getpixel((x, 14))[3] else None
    for y in range(15): px(im, 0, y, INK)
    for x in range(2, w - 5, 3): px(im, x, 2, CRM); px(im, x + 1, 2, CRM) if x + 1 < w - 5 else None; px(im, x, 12, CRM); px(im, x + 1, 12, CRM) if x + 1 < w - 5 else None
    for x in range(1, w - 4): px(im, x, 13, dark)
    return im

ICONS = {
 'you':   ['...ooo...', '..ooooo..', 'ooooooooo', '..o.o.o..', '..ooooo..', '...ooo...', '..ooooo..', '.ooooooo.', '.ooooooo.'],
 'mon':   ['o.......o', 'oo.....oo', 'ooooooooo', 'ooooooooo', 'oo.ooo.oo', 'ooooooooo', 'ooo...ooo', '.ooooooo.', '..ooooo..'],
 'craft': ['ooooooo..', 'oooooooo.', 'ooooooo..', '...oo....', '...oo....', '...oo....', '...oo....', '...oo....', '...oo....'],
 'bag':   ['...ooo...', '..o...o..', '.ooooooo.', 'ooooooooo', 'oo..o..oo', 'ooo...ooo', 'ooooooooo', 'ooooooooo', '.ooooooo.'],
 'map':   ['oo..oo..o', 'o.oo.ooo.', 'o.oo.oo.o', 'o.oo.o..o', 'o.oo.oo.o', 'o.oo.ooo.', 'o.oo.oo.o', 'oo..oo..o', '.........'],
 'gear':  ['...o.o...', '.ooooooo.', '.oo...oo.', 'ooo...ooo', '.o.....o.', 'ooo...ooo', '.oo...oo.', '.ooooooo.', '...o.o...'],
 'close': ['oo.....oo', 'ooo...ooo', '.ooo.ooo.', '..ooooo..', '...ooo...', '..ooooo..', '.ooo.ooo.', 'ooo...ooo', 'oo.....oo'],
}
def icon(n):
    im = cv(9, 9); art(im, 0, 0, ICONS[n], {'o': CRM}); return im

def slot(ring=SLL, ring2=None):
    im = cv(18, 18); rr(im, 0, 0, 17, 17, ring, 2)
    if ring2: rr(im, 1, 1, 16, 16, ring2, 1)
    rr(im, 1 + (1 if ring2 else 0), 1 + (1 if ring2 else 0), 16 - (1 if ring2 else 0), 16 - (1 if ring2 else 0), SL, 1)
    for x in range(3, 15): px(im, x, 2 + (1 if ring2 else 0), SLS)
    return im

def box():   # a recessed text box, 9-slice 4
    im = cv(12, 12); rr(im, 0, 0, 11, 11, SLL, 1); rr(im, 1, 1, 10, 10, SL)
    for x in range(1, 11): px(im, x, 1, SLS)
    return im

def diamond(fill):
    im = cv(5, 5); art(im, 0, 0, ['..o..', '.o.o.', 'o...o', '.o.o.', '..o..'] if not fill else ['..o..', '.ooo.', 'ooooo', '.ooo.', '..o..'], {'o': SLL if not fill else H('#479757')}); return im

def journal_icon():   # top-right button: the green journal with brass corners and a ribbon
    im = cv(50, 50); rr(im, 7, 5, 43, 45, INK, 2); rr(im, 9, 7, 41, 43, LE1, 1)
    for y in range(8, 43):
        for x in range(10, 41):
            if (x * 7 + y * 13) % 11 == 0: px(im, x, y, LE2)
    for x in range(11, 40): px(im, x, 8, LE3)
    rr(im, 39, 9, 42, 41, PGH); rr(im, 39, 9, 39, 41, PGE)
    for i in range(12, 40):
        if i % 4 < 2: px(im, i, 10, ST1); px(im, i, 40, ST1); px(im, 11, i, ST1)
    for (x, y, fx, fy) in ((8, 6, 0, 0), (32, 6, 1, 0), (8, 34, 0, 1), (32, 34, 1, 1)):
        c = corner().crop((0, 0, 10, 10)); c = c.transpose(Image.FLIP_LEFT_RIGHT) if fx else c; c = c.transpose(Image.FLIP_TOP_BOTTOM) if fy else c; im.alpha_composite(c, (x if not fx else x, y))
    art(im, 20, 18, ['...ooooo...', '..oaaaaao..', '.oaaccaaao.', '.oaccccaao.', '.oaaccaaao.', '..oaaaaao..', '...ooooo...'], {'o': BR0, 'a': BR2, 'c': H('#64B63B')})
    rr(im, 27, 43, 31, 48, H('#9D5D48')); px(im, 29, 48, (0, 0, 0, 0)); rr(im, 27, 43, 27, 48, INK); rr(im, 31, 43, 31, 48, INK)
    return im

P = {}; sheet = cv(256, 128); x = y = rowh = 0
def put(name, im, sl=None):
    global x, y, rowh
    if x + im.width > sheet.width: x = 0; y += rowh + 2; rowh = 0
    sheet.alpha_composite(im, (x, y)); P[name] = [x, y, im.width, im.height] + ([sl] if sl else []); x += im.width + 2; rowh = max(rowh, im.height)
put('cover', cover(), 10); put('page_l', page('l'), 8); put('page_r', page('r'), 8); put('corner', corner()); put('fern', fern()); put('fern_r', fern(True))
put('spine', spine()); put('strap', strap()); put('charm', charm())
RIB = {'you': H('#9D5D48'), 'mon': H('#4F7A5C'), 'craft': H('#997139'), 'bag': H('#55778A'), 'map': H('#3F8C86'), 'set': H('#796383'), 'close': H('#6C6E85')}
for k, c in RIB.items(): put('rib_' + k, ribbon(c, 22)); put('rib_' + k + '_on', ribbon(c, 27))
for k in ICONS: put('ic_' + k, icon(k))
put('slot', slot()); put('slot_sel', slot(H('#2E6B3E'), H('#64B63B'))); put('slot_uncommon', slot(SLL, H('#49A92F'))); put('slot_rare', slot(SLL, H('#3A93B0')))
put('slot_epic', slot(SLL, H('#941366'))); put('slot_legend', slot(SLL, H('#F2B22B'))); put('slot_hot', slot(H('#9A6A2E'), H('#F2B22B')))
put('box', box(), 4); put('dia', diamond(False)); put('dia_on', diamond(True))
sheet = sheet.crop((0, 0, 256, y + rowh))
out = os.path.join(ROOT, 'art', 'ui_kit'); sheet.save(os.path.join(out, 'journal_kit.png')); json.dump(P, open(os.path.join(out, 'journal_pieces.json'), 'w'), indent=0)
ti = Image.open(os.path.join(out, 'top_icons.png')).convert('RGBA'); n = cv(300, 50); n.alpha_composite(ti.crop((0, 0, 250, 50)), (0, 0)); n.alpha_composite(journal_icon(), (250, 0)); n.save(os.path.join(out, 'top_icons.png'))
print(sheet.size, len(P))
