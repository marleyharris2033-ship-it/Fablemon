# Fablemon: Wild Roots

A cosy farming and creature-collecting adventure. Restore an overgrown farm, bring the sleepy town of Smallroot back to life, befriend wild Fablemon across meadows and misty bogs, and challenge the Wardens for their Crests.

**Play:** https://marleyharris2033-ship-it.github.io/Fablemon/

On iPhone, open the link in Safari, tap **Share → Add to Home Screen**, and Fablemon installs like an app with its own icon. It runs full screen and works offline after the first visit.

## Saves

Saves live on the device and browser you play on. A Home Screen copy keeps its own saves, separate from Safari's. To keep a save safe or move it between devices, use **Menu → Back up to a file**: copy the save code or download the file, then restore it with **Load game** on the title screen.

## What's in here

| Folder | Contents |
|---|---|
| `src/` | The game: code (`game.js`, `villagers.js`, `hearth.js`, `moves.js`, `brookholt.js`, `social.js`), the page template, and all the art |
| `docs/` | The built web app GitHub Pages serves, plus ready-made downloads |
| `docs/downloads/` | `Fablemon_Wild_Roots.html` (the whole game in one file) and `Fablemon_itch.zip` (upload to itch.io) |
| `tools/` | `build_web.py` (builds `docs/`), and the generators for the menu root frames and wetland crop art |

## Building

Needs Python 3 with Pillow.

```
cd tools
python3 build_web.py
```

This rebuilds everything in `docs/`. Commit and push, and GitHub Pages updates within a minute or two.

To update itch.io, upload `docs/downloads/Fablemon_itch.zip` (kind: HTML, *played in the browser*) and delete the old file. Players keep their saves.

## Credits

Game engine: [Phaser](https://phaser.io) 4 (MIT licence). Beneath the Bloom demo valley plants and the Rootgate's trees: Pixel Crawler by Anokolisa (anokolisa.itch.io), recoloured to the Art Bible palette (`art/pixel_crawler/`). Rootwood expedition: forest trees, bushes, rocks and crystals from Pixel Crawler by Anokolisa (recoloured, `art/pixel_crawler/`); goblin, orc and knight enemies from Cute Fantasy Characters by Kenmi (kenmi-art.itch.io); forest animals from Minifolks Forest Animals by LYASeeK; slimes from the ASSET v1.0 monster pack; characters (Hollis, Bram) made with the LimeZu Character Generator (limezu.itch.io). The enemy and character source sheets are licensed for use in the game but not for redistribution, so they are kept out of this repo (`art_private/`). Art was made with ChatGPT image generation and edited for the game; code written with Claude.
