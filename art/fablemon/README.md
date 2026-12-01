# Approved Fablemon masters

Each sheet here has passed the Art Bible checks (section 7) and is the master that new frames and evolutions are built from.

| File | Creature | Layout |
|---|---|---|
| `emberkin_sheet.png` | Emberkin (ember starter, stage 1) — pilot | 32×32 cells, 4 columns. Rows: walk down, left, right, up (step, stand, step, stand); attack down, left, right, up; hit (2 frames); faint (4 frames). Feet on y = 29. |
| `cinderclaw_sheet.png` | Cinderclaw (Emberkin stage 2, level 20) | 40×40 cells, same rows. Feet on y = 36. |
| `blazeback_sheet.png` | Blazeback (Emberkin stage 3, level 40) | 40×40 cells, same rows. Feet on y = 36. |
| `whirlsprig_sheet.png` | Whirlsprig (Leaf starter, ranged, stage 1) | 40×40 cells, same rows. Feet on y = 36. Kept its own greens and yellows. |
| `leafskiff_sheet.png` | Leafskiff (stage 2, level 20) | 40×40 cells. |
| `bladebloom_sheet.png` | Bladebloom (stage 3, level 40) | 48×48 cells. Feet on y = 44. |
| `ribbonfin_sheet.png` | Ribbonfin (Tide starter, magic, stage 1) | 40×40 cells, repacked from the native 32px source in `source/` (which also has idle, work, happy and sleep rows). |
| `sailray_sheet.png` | Sailray (stage 2, level 20) | 40×40 cells. |
| `tidewyrm_sheet.png` | Tidewyrm (stage 3, level 40) | 40×40 cells. |
| `cobbleshell_sheet.png` | Cobbleshell (Stone, tank, wild) | 40×40 cells, same rows. Feet on y = 36. |
| `rippletail_sheet.png` | Rippletail (Tide, magic, wild) | 48×48 cells (wide water attack), same rows. Feet on y = 44. |
| `mossgrunt_sheet.png` | Mossgrunt (Wild, tank, wild) | 48×48 cells (long charge), same rows. Feet on y = 44. |
| `pipsprout_sheet.png` | Pipsprout (Leaf, ranged, wild) | 40×40 cells, same rows. Feet on y = 36. |
| `gloamfox_sheet.png` | Gloamfox (Shade, melee, wild) | 40×40 cells, same rows. Feet on y = 36. Kept its own purples (the project palette has none dark enough). |

Made from ChatGPT sheets, rebuilt on the true pixel grid and the project palette with `tools/art/pixel_snap.py`, and repacked to exact cells with `tools/art/pack_frames.py`.
