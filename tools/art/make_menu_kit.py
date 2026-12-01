"""Draw the cream-and-timber menu kit at native pixel size (Art Bible s.4 UI: slate outline, wood/cream
surfaces, green/amber accents, 9-slice frames). Layout taken from the user's ChatGPT menu mockups (1 Dec 2026),
redrawn on the 1-pixel grid with the sampled palette. Writes art/ui_kit/menu_kit.png + menu_pieces.json."""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
H = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
INK, INK2 = H('#3A3A50'), H('#46465E')
WD, WM, WL, WH, WX = H('#6B5052'), H('#A85F46'), H('#C18452'), H('#DAA463'), H('#E0B870')
CR, CR2, CR3, CR4 = H('#F6EBD0'), H('#EBDAB4'), H('#DCC59A'), H('#C9AE84')
L1, L2, L3, L4, L5 = H('#1A5249'), H('#268B49'), H('#49A92F'), H('#64B63B'), H('#9BC246')
G1, G2, G3, G4 = H('#37854E'), H('#479757'), H('#53A65D'), H('#64B63B')
R1, R2, R3 = H('#6B383B'), H('#943C3F'), H('#CB2A2A')
GO1, GO2, GO3 = H('#B5754D'), H('#F2B22B'), H('#F8D239')
B1, B2 = H('#3A93B0'), H('#5BC9D2')
P1 = H('#941366')
ST1, ST2, ST3, ST4 = H('#5E5051'), H('#716467'), H('#978072'), H('#B69C85')
WHITE = H('#F8F8F8')

def canvas(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): im.putpixel((x, y), c)
def rr(im, x0, y0, x1, y1, c, r=1):
    """filled rect with r-pixel cut corners"""
    for y in range(y0, y1 + 1):
        d = max(0, r - (y - y0), r - (y1 - y))
        for x in range(x0 + d, x1 - d + 1): im.putpixel((x, y), c)
def art(im, x0, y0, rows, pal):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': im.putpixel((x0 + i, y0 + j), pal[ch])

def frame(w, h, band=5, outer=INK):
    """the big timber frame: ink edge, honey timber band lit from above, dark inner lip, cream page"""
    im = canvas(w, h)
    rr(im, 0, 0, w - 1, h - 1, outer, 3)
    rr(im, 1, 1, w - 2, h - 2, WD, 2)
    rr(im, 1, 1, w - 2, h - 3, WL, 2)
    rr(im, 2, 1, w - 3, h - 4, WM, 1)
    rr(im, 2, 2, w - 3, h - 4, WL, 1)
    for x in range(3, w - 3): im.putpixel((x, 1), WH)              # top highlight
    for y in range(3, h - 4): im.putpixel((1, y), WH)              # left highlight
    rr(im, band - 1, band - 1, w - band, h - band, WD, 1)          # inner lip
    rr(im, band, band, w - band - 1, h - band - 1, CR, 0)
    for x in range(band, w - band): im.putpixel((x, band), CR3)    # page shadow under the lip
    for y in range(band, h - band): im.putpixel((band, y), CR2)
    # grain flecks on the timber
    for (x, y) in ((8, 2), (20, 3), (30, 2), (40, 3), (2, 12), (3, 24), (2, 34)):
        if x < w - 4 and y < h - 4: im.putpixel((x, y), WM)
    for (x, y) in ((w - 3, 14), (w - 4, 28), (14, h - 4), (32, h - 3)):
        if 0 < x < w and 0 < y < h: im.putpixel((x, y), WM)
    # brass rivets in the corners
    for (x, y) in ((2, 2), (w - 4, 2), (2, h - 5), (w - 4, h - 5)):
        im.putpixel((x, y), GO2); im.putpixel((x + 1, y), GO1); im.putpixel((x, y + 1), GO1); im.putpixel((x + 1, y + 1), WD)
    return im

def inset(w, h, fill=CR2, edge=WL, shade=CR4):
    im = canvas(w, h); rr(im, 0, 0, w - 1, h - 1, edge, 1); rr(im, 1, 1, w - 2, h - 2, fill, 0)
    for x in range(1, w - 1): im.putpixel((x, 1), shade)
    for y in range(2, h - 1): im.putpixel((1, y), CR3)
    return im

def slot(ring=None, ring2=None):
    im = canvas(20, 20); rr(im, 0, 0, 19, 19, WD if ring is None else ring, 2)
    rr(im, 1, 1, 18, 18, (WL if ring is None else (ring2 or ring)), 1)
    rr(im, 2, 2, 17, 17, CR3, 1)
    rr(im, 3, 3, 17, 17, CR2, 0)
    for x in range(3, 17): im.putpixel((x, 3), CR4)
    for y in range(3, 17): im.putpixel((3, y), CR3)
    return im

def button(face, lit, dark, w=16, h=14, down=False):
    im = canvas(w, h); rr(im, 0, 0 if not down else 1, w - 1, h - 1, INK, 2)
    if down: rr(im, 1, 2, w - 2, h - 2, face, 1)
    else:
        rr(im, 1, 1, w - 2, h - 2, dark, 1); rr(im, 1, 1, w - 2, h - 4, face, 1)
        for x in range(3, w - 3): im.putpixel((x, 2), lit)
        im.putpixel((2, 3), lit)
    return im

def tab(on):
    im = canvas(20, 18); rr(im, 0, 0, 19, 17, INK, 3)
    rr(im, 1, 1, 18, 17, G1 if on else WL, 2); rr(im, 2, 2, 17, 17, G3 if on else CR2, 1)
    for x in range(4, 16): im.putpixel((x, 2), G4 if on else CR)
    return im.crop((0, 0, 20, 16))

def close_btn(down=False):
    im = button(CR2, CR, CR4, 16, 16, down); o = 1 if down else 0
    for i in range(6):
        for (x, y) in ((5 + i, 4 + i + o), (10 - i, 4 + i + o), (6 + i, 4 + i + o), (11 - i, 4 + i + o)):
            if x <= 11: im.putpixel((x, y), R2)
    return im

def bar():
    im = canvas(16, 7); rr(im, 0, 0, 15, 6, INK, 2); rr(im, 1, 1, 14, 5, WD, 1); rr(im, 2, 2, 13, 4, INK2, 0)
    for x in range(2, 14): im.putpixel((x, 2), INK)
    return im

def plaque():
    im = canvas(24, 14); rr(im, 0, 0, 23, 13, INK, 2); rr(im, 1, 1, 22, 12, WM, 1); rr(im, 1, 1, 22, 11, WL, 1)
    rr(im, 3, 3, 20, 10, CR, 0)
    for x in range(3, 21): im.putpixel((x, 3), CR2)
    for x in range(3, 21): im.putpixel((x, 2), WH)
    return im

LEAF = {'a': L1, 'b': L2, 'c': L3, 'd': L4, 'e': L5, 'w': WHITE, 'y': GO2, 'o': INK, 'p': CR3}
SPRIG = ['....ooo.........',
         '...odeco..oo....',
         '...oddcbooddo...',
         '..ooccboodecbo..',
         '.odccbo.ocbbo...',
         'odeecbooowwo....',
         'oddccboowywwo...',
         '.oocbbo.owwo....',
         '..obbaoooo......',
         '...oaao.........',
         '....oo..........']

def sprig(flip=False, vflip=False):
    im = canvas(16, 11); art(im, 0, 0, SPRIG, LEAF)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if vflip: im = im.transpose(Image.FLIP_TOP_BOTTOM)
    return im

def podium():
    im = canvas(44, 14)
    # a flat round stone in the grass
    for y in range(14):
        for x in range(44):
            dx, dy = (x - 21.5) / 19.5, (y - 6.5) / 5.5
            if dx * dx + dy * dy <= 1: im.putpixel((x, y), INK)
    for y in range(14):
        for x in range(44):
            dx, dy = (x - 21.5) / 18.5, (y - 6.5) / 4.6
            if dx * dx + dy * dy <= 1: im.putpixel((x, y), ST2 if y > 7 else ST3)
    for y in range(14):
        for x in range(44):
            dx, dy = (x - 21.5) / 16, (y - 5.5) / 3.2
            if dx * dx + dy * dy <= 1: im.putpixel((x, y), ST4)
    for x in range(12, 32): im.putpixel((x, 3), (204, 190, 166, 255))
    for (x, y) in ((10, 6), (26, 4), (33, 7), (17, 8)): im.putpixel((x, y), ST3)
    tuft = ['..o.o..', '.ocodo.', 'ocdcdco', '.obcbo.']
    art(im, 0, 9, tuft, LEAF); art(im, 37, 9, tuft, LEAF)
    return im

def ground(w=48):   # a strip of grass along the foot of a portrait box
    im = canvas(w, 6)
    for x in range(w):
        h = 3 + ((x * 7) % 5 == 0) + ((x * 3) % 7 == 0)
        for y in range(6 - h, 6): im.putpixel((x, y), L3 if y > 6 - h else L4)
    for x in range(0, w, 6): im.putpixel((x + 2, 6 - 4), L5)
    return im

def arrow(left):
    im = button(CR2, CR, CR4, 12, 14)
    for i in range(4):
        for y in range(5 - i, 6 + i):
            x = 4 + i if left else 7 - i
            im.putpixel((x, y), WD)
    return im

def plus():
    im = button(G3, G4, G1, 12, 12)
    for i in range(-2, 3): im.putpixel((5 + i, 5), CR); im.putpixel((5, 5 + i), CR)
    for i in range(-2, 3): im.putpixel((6 + i, 5), CR); im.putpixel((6, 5 + i), CR)
    return im

def chevrons():
    im = canvas(8, 7)
    for k in (0, 4):
        for i in range(4):
            im.putpixel((k + i // 1 if i < 2 else k + 3 - i, i + 1), G2)
    art(im, 0, 0, ['o..o....', '.o..o...', '..o..o..', '.o..o...', 'o..o....'], {'o': G2})
    return im

def star(on):
    im = canvas(9, 9)
    art(im, 0, 0, ['....o....', '...oyo...', 'ooooyoooo', 'oyyyyyyyo', '.oyyyyyo.', '..oyyyo..', '.oyyoyyo.', '.oyo.oyo.', '.oo...oo.'],
        {'o': INK, 'y': GO3 if on else CR4})
    return im


GLYPHS = {
 'head':   ['............', '....oooo....', '..oooooooo..', '.oooooooooo.', '.oooooooooo.', '.oooooooooo.', 'oooooooooooo', 'ooo......ooo', '............', '............', '............', '............'],
 'body':   ['............', '..ooo..ooo..', '.oooooooooo.', 'oooooooooooo', 'ooo.oooo.ooo', '...oooooo...', '...oooooo...', '...oooooo...', '...oooooo...', '...oooooo...', '............', '............'],
 'feet':   ['............', '..ooo.......', '..ooo.......', '..ooo...ooo.', '..ooo...ooo.', '..oooo..ooo.', '.ooooo..oooo', '.ooooo.ooooo', '.......ooooo', '............', '............', '............'],
 'hand':   ['............', '.oooooooooo.', '.oooooooooo.', '.oooooooooo.', '.oooooooooo.', '.oooooooooo.', '..oooooooo..', '..oooooooo..', '...oooooo...', '....oooo....', '.....oo.....', '............'],
 'charm':  ['............', '....oooo....', '.....oo.....', '...oooooo...', '..oo....oo..', '.oo......oo.', '.oo......oo.', '.oo......oo.', '..oo....oo..', '...oooooo...', '............', '............'],
 'weapon': ['.........ooo', '........oooo', '.......oooo.', '......oooo..', '.....oooo...', '..o.oooo....', '..ooooo.....', '...ooo......', '..ooooo.....', '.oo..oo.....', 'oo..........', '............'],
}
def glyph(n):
    im = canvas(12, 12); art(im, 0, 0, GLYPHS[n], {'o': CR4}); return im
P = {}
sheet = canvas(256, 128); x = y = 0; rowh = 0
def put(name, im, slice_=None):
    global x, y, rowh
    if x + im.width > sheet.width: x = 0; y += rowh + 2; rowh = 0
    sheet.alpha_composite(im, (x, y)); P[name] = [x, y, im.width, im.height] + ([slice_] if slice_ else []); x += im.width + 2; rowh = max(rowh, im.height)

put('panel', frame(48, 48), 16)
put('inset', inset(24, 24), 8)
put('inset_dark', inset(24, 24, CR3, WM, CR4), 8)
put('slot', slot()); put('slot_sel', slot(INK, GO2)); put('slot_uncommon', slot(INK, L3)); put('slot_rare', slot(INK, B1))
put('slot_epic', slot(INK, P1)); put('slot_legend', slot(INK, GO3)); put('slot_no', slot(INK2, CR4))
put('btn', button(CR2, CR, CR4), 5); put('btn_dn', button(CR2, CR, CR4, down=True), 5)
put('btn_go', button(G3, G4, G1), 5); put('btn_go_dn', button(G3, G4, G1, down=True), 5)
put('btn_off', button(CR3, CR2, CR4), 5)
put('tab', tab(False)); put('tab_on', tab(True))
put('x', close_btn()); put('x_dn', close_btn(True))
put('plaque', plaque(), 6)
put('sprig', sprig()); put('sprig_r', sprig(True)); put('sprig_bl', sprig(False, True)); put('sprig_br', sprig(True, True))
put('podium', podium()); put('ground', ground())
put('al', arrow(True)); put('ar', arrow(False)); put('plus', plus())
put('star', star(True)); put('star_off', star(False))
for n in GLYPHS: put('g_' + n, glyph(n))
sheet = sheet.crop((0, 0, 256, y + rowh))
out = os.path.join(ROOT, 'art', 'ui_kit')
sheet.save(os.path.join(out, 'menu_kit.png')); json.dump(P, open(os.path.join(out, 'menu_pieces.json'), 'w'), indent=0)
print(sheet.size, len(P))
