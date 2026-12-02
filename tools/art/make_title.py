"""Title screen from the user's 'Beneath the Bloom' menu GIFs (2 Dec 2026): the closed book (still), the opening
(frames 1-22, animated WebP, 50 ms a frame) and the open book with a blank right page (the menu buttons are drawn
by the game in its own font). Writes art/title/{L,P}_{still,anim,open}.webp."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T = os.path.join(ROOT, 'art', 'title')
for tag, src in (('L', 'bloom_menu_landscape.gif'), ('P', 'bloom_menu_portrait.gif')):
    im = Image.open(os.path.join(T, src)); fr = []
    for i in range(23): im.seek(i); fr.append(im.convert('RGB').copy())
    fr[0].save(os.path.join(T, tag + '_still.webp'), quality=88, method=6)
    fr[22].save(os.path.join(T, tag + '_open.webp'), quality=88, method=6)
    fr[1].save(os.path.join(T, tag + '_anim.webp'), save_all=True, append_images=fr[2:23], duration=50, loop=1, quality=82, method=6, minimize_size=True)
