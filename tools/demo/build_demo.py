"""Build the Modern Farm test demo -> docs/demo/index.html (one self-contained file).
Reads the LimeZu pack from art_private/ (never committed) and packs only the pieces the demo uses."""
import base64, io, json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'art_private', 'modern_farm', '16x16')
SF = os.path.join(P, 'Single_Files_16x16')
ICO = os.path.join(ROOT, 'art_private', 'modern_farm', 'Icons', 'Icons_16x16', 'Icons_16x16_Singles')

def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def L(p): return Image.open(p).convert('RGBA')

A = {}
A['terrain'] = uri(L(f'{P}/1_Terrains_16x16.png'))
# pickaxe swing: the user's ChatGPT edit of the axe swing, snapped to native pixels (art_private/pilot/pickaxe_native.png)
A['farmer_mine'] = uri(L(os.path.join(ROOT, 'art_private', 'pilot', 'pickaxe_native.png')))
A['farmer'] = uri(L(f'{P}/Characters_16x16/Farmer_1_16x16.png').crop((0, 0, 56 * 48, 10 * 64)))
A['cow'] = uri(L(f'{P}/Animals_16x16/Cows/Cow_16x16.png'))
A['henW'] = uri(L(f'{P}/Animals_16x16/Chickens_and_Roosters/Chicken_White_16x16.png'))
A['henB'] = uri(L(f'{P}/Animals_16x16/Chickens_and_Roosters/Chicken_Brown_16x16.png'))
CROP_ROWS = ('Turnip', 'Carrot', 'Tomato', 'Corn', 'Pumpkin')
crops = Image.new('RGBA', (112, 32 * len(CROP_ROWS)))
for r, n in enumerate(CROP_ROWS):
    s = L(f'{P}/Crops_Growth_16x16/{n}_Growth_Stages_16x16.png'); h = 32 if s.height >= 64 else 16
    crops.paste(s.crop((0, 0, 112, h)), (0, r * 32 + 32 - h))
A['crops'] = uri(crops)
for k, f in {'house': 'Props_and_Buildings_16x16/Farmer_House_1', 'chest': 'Props_and_Buildings_16x16/Trunk_Closed_1',
             'well': 'Props_and_Buildings_16x16/Well_Usable', 'scarecrow': 'Props_and_Buildings_16x16/Scarecrow',
             'rock': 'Props_and_Buildings_16x16/Rock_Medium', 'treeA': 'Trees_16x16/Tree_Oak_Brown_Big',
             'treeB': 'Trees_16x16/Tree_Birch_Green_Medium', 'treeC': 'Trees_16x16/Tree_Oak_Blue_Green_Big',
             'hay': 'Props_and_Buildings_16x16/Hay_Fresh_Pile', 'stand': 'Props_and_Buildings_16x16/Market_Stand_Green_Small',
             'pebble': 'Props_and_Buildings_16x16/Rock_Small', 'rocks': 'Props_and_Buildings_16x16/Rock_Medium', 'boulder': 'Props_and_Buildings_16x16/Rock_Big',
             'oak': 'Trees_16x16/Tree_Oak_Green_Medium', 'pine': 'Trees_16x16/Tree_Pine_Green_Medium', 'birch': 'Trees_16x16/Tree_Birch_Green_Medium',
             'bush': 'Trees_16x16/Tree_Oak_Green_Small', 'stump_oak': 'Trees_16x16/Tree_Trunk_Oak_Medium', 'stump_pine': 'Trees_16x16/Tree_Trunk_Pine_Medium',
             'stump_birch': 'Trees_16x16/Tree_Trunk_Birch_Medium', 'stump': 'Trees_16x16/Tree_Trunk_Oak_Small', 'treeP': 'Trees_16x16/Tree_Pine_Dark_Green_Big',
             'i_wood': 'Props_and_Buildings_16x16/Wood_Board_Load'}.items():
    A[k] = uri(L(f'{SF}/{f}_16x16.png'))
for i in range(1, 12): A[f'tuft{i}'] = uri(L(f'{SF}/Props_and_Buildings_16x16/Grass_Tufts_Flowers_{i}.png'))
for k, f in {'i_shovel': 'Tools_Shovel', 'i_can': 'Tools_Watering_Can', 'i_s_carrot': 'Seed_Bags_Carrot', 'i_s_tomato': 'Seed_Bags_Tomato',
             'i_s_pumpkin': 'Seed_Bags_Pumpkin', 'i_carrot': 'Crops_ Carrot', 'i_tomato': 'Crops_Tomato', 'i_pumpkin': 'Crops_Pumpkin',
             'i_axe': 'Tools_Axe', 'i_bag': 'Tools_Bag', 'i_s_turnip': 'Seed_Bags_turnip', 'i_s_corn': 'Seed_Bags_Corn', 'i_turnip': 'Crops_Turnip', 'i_corn': 'Crops_ Corn',
             'i_fiber': 'Resources_Wool_Yellow', 'i_seeds': 'Seed_Bags_Empty'}.items():
    A[k] = uri(L(f'{ICO}/Icons_16x16_{f}.png'))
# hand-placed 16x16 pixel icons in the project palette (the pack has no pickaxe, scythe or stone icon)
INK, D, M, Lt, W1, W2, ST1, ST2, ST3 = (58, 58, 80), (86, 89, 114), (139, 139, 171), (198, 189, 213), (181, 117, 77), (218, 164, 99), (113, 100, 103), (151, 128, 114), (195, 172, 144)
def pix(rows, pal):
    im = Image.new('RGBA', (16, 16))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: im.putpixel((x, y), pal[ch] + (255,))
    return im
PAL = {'o': INK, 'd': D, 'm': M, 'l': Lt, 'w': W1, 'W': W2, 'a': ST1, 'b': ST2, 'c': ST3}
A['i_pickaxe'] = uri(pix([
 '................', '....oooooooo....', '..oolllmmmmdoo..', '.olmmoowwoodmmo.', '.olo..owWo..odo.', '.oo...owWo...oo.',
 '......owWo......', '......owWo......', '......owWo......', '......owWo......', '......owWo......', '......owWo......',
 '......owWo......', '......owwo......', '......oooo......', '................'], PAL))
A['i_scythe'] = uri(pix([
 '................', '..oooooooo......', '.ollllmmmdoo....', 'olmmoooooodwo...', 'oo.......owWo...', '.........owWo...',
 '..........owWo..', '..........owWo..', '..........owWo..', '...........owWo.', '...........owWo.', '...........owWo.',
 '............owWo', '............owwo', '............oooo', '................'], PAL))
A['i_stone'] = uri(pix([
 '................', '................', '................', '......oooo......', '....oocccboo....', '...ocllccbbao...',
 '..ocllcccbbbao..', '..occcccbbbaao..', '.ocbcccbbbbaao..', '.obbbbbbbbaaaao.', '.oabbbbbaaaaado.', '..oaaaaaaaaddo..',
 '...ooddddddoo...', '.....oooooo.....', '................', '................'], PAL))

# ---- farm buildings, placeables, animals' things (1 Dec 2026) ----
A['fences'] = uri(L(f'{P}/2_Fences_16x16.png'))
for k, f in {'barn': 'Barn_Small', 'coop': 'Chicken_Coop', 'bench': 'Woodwork_Crafting_Table', 'chest2': 'Trunk_Closed_2', 'sprinkler': 'Sprinkler',
             'manger_f': 'Hay_Manger_Horizontal_Full', 'manger_e': 'Hay_Manger_Horizontal_Empty', 'crate': 'Box_Single', 'animal_stand': 'Market_Stand_Yellow_Small',
             'sign': 'Sign_1', 'i_hay': 'Hay_Fresh_Pile_Small', 'compost': 'Crate_Dark_Brown_Empty', 'beehive': 'Wood_Box_Woodwork_Crafting_Table',
             'fishhut': 'Fish_Sign_Market_Stand', 'i_milk_can': 'Milk_Can_1', 'egg_big': 'Egg_Big'}.items():
    A[k] = uri(L(f'{SF}/Props_and_Buildings_16x16/{f}_16x16.png'))
for k, f in {'i_minnow': 'Blue_Fish', 'i_brook_trout': 'Green_Fish', 'i_silver_perch': 'Orange_Fish'}.items():
    A[k] = uri(L(f'{SF}/Pickup_Items_16x16/Pickup_Fishing_{f}_16x16.png'))
for k, f in {'sap_oak': 'Tree_Oak_Green_Small', 'sap_pine': 'Tree_Pine_Green_Small'}.items():
    A[k] = uri(L(f'{SF}/Trees_16x16/{f}_16x16.png'))
for k, f in {'i_egg': 'Food_Egg', 'i_milk': 'Tools_Bucket_Milk', 'i_fertiliser': 'Food_Grain_Bag'}.items():
    A[k] = uri(L(f'{ICO}/Icons_16x16_{f}.png'))
fs = L(f'{P}/2_Fences_16x16.png'); A['i_fence'] = uri(fs.crop((11 * 16, 3 * 16, 12 * 16, 4 * 16)))
A['i_path'] = uri(L(f'{P}/1_Terrains_16x16.png').crop((16, 16, 32, 32)))
# placeholder (no pack art): honey jar in the project palette
A['i_honey'] = uri(pix([
 '................', '................', '.....oooooo.....', '....owwWWwwo....', '.....oooooo.....', '....oYYYYYYo....',
 '...oYyyYYYYYo...', '...oYyYYYYYYo...', '...oYYYYYYYgo...', '...oYYYYYYggo...', '...oYYYYYgggo...', '....oggggggo....',
 '.....oooooo.....', '................', '................', '................'], dict(PAL, Y=(242, 178, 43), y=(255, 226, 120), g=(201, 130, 33))))
A['ember'] = uri(L(os.path.join(ROOT, 'art', 'fablemon', 'emberkin_sheet.png')))   # approved master (Art Bible s.7)

def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
html = open(os.path.join(ROOT, 'demo', 'template.html')).read()
html = html.replace('__PHASER__', open(os.path.join(ROOT, 'src', 'vendor', 'phaser.min.js')).read())
html = html.replace('__ASSETS__', json.dumps(A)).replace('__GAME__', open(os.path.join(ROOT, 'demo', 'game.js')).read())
html = html.replace('__F5__', 'data:font/woff;base64,' + b64(os.path.join(ROOT, 'src', 'ui', 'lora500.woff')))
html = html.replace('__F7__', 'data:font/woff;base64,' + b64(os.path.join(ROOT, 'src', 'ui', 'lora700.woff')))
os.makedirs(os.path.join(ROOT, 'docs', 'demo'), exist_ok=True)
open(os.path.join(ROOT, 'docs', 'demo', 'index.html'), 'w').write(html)
print('demo built', round(len(html) / 1e6, 2), 'MB')
