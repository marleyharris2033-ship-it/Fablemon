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
A['farmer'] = uri(L(f'{P}/Characters_16x16/Farmer_1_16x16.png').crop((0, 0, 56 * 48, 10 * 64)))
A['cow'] = uri(L(f'{P}/Animals_16x16/Cows/Cow_16x16.png'))
A['henW'] = uri(L(f'{P}/Animals_16x16/Chickens_and_Roosters/Chicken_White_16x16.png'))
A['henB'] = uri(L(f'{P}/Animals_16x16/Chickens_and_Roosters/Chicken_Brown_16x16.png'))
crops = Image.new('RGBA', (112, 96))
for r, n in enumerate(('Carrot', 'Tomato', 'Pumpkin')):
    s = L(f'{P}/Crops_Growth_16x16/{n}_Growth_Stages_16x16.png'); h = 32 if s.height >= 64 else 16
    crops.paste(s.crop((0, 0, 112, h)), (0, r * 32 + 32 - h))
A['crops'] = uri(crops)
for k, f in {'house': 'Props_and_Buildings_16x16/Farmer_House_1', 'chest': 'Props_and_Buildings_16x16/Trunk_Closed_1',
             'well': 'Props_and_Buildings_16x16/Well_Usable', 'scarecrow': 'Props_and_Buildings_16x16/Scarecrow',
             'rock': 'Props_and_Buildings_16x16/Rock_Medium', 'treeA': 'Trees_16x16/Tree_Oak_Brown_Big',
             'treeB': 'Trees_16x16/Tree_Birch_Green_Medium', 'treeC': 'Trees_16x16/Tree_Oak_Blue_Green_Big',
             'hay': 'Props_and_Buildings_16x16/Hay_Fresh_Pile'}.items():
    A[k] = uri(L(f'{SF}/{f}_16x16.png'))
for i in range(1, 12): A[f'tuft{i}'] = uri(L(f'{SF}/Props_and_Buildings_16x16/Grass_Tufts_Flowers_{i}.png'))
for k, f in {'i_shovel': 'Tools_Shovel', 'i_can': 'Tools_Watering_Can', 'i_s_carrot': 'Seed_Bags_Carrot', 'i_s_tomato': 'Seed_Bags_Tomato',
             'i_s_pumpkin': 'Seed_Bags_Pumpkin', 'i_carrot': 'Crops_ Carrot', 'i_tomato': 'Crops_Tomato', 'i_pumpkin': 'Crops_Pumpkin'}.items():
    A[k] = uri(L(f'{ICO}/Icons_16x16_{f}.png'))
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
