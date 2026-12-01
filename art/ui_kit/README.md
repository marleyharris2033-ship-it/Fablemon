# Inventory UI kit (the user's ChatGPT art, 1 Dec 2026)

- `inventory_kit.png`: 288×240 native, every piece at the box given in `pieces.json`. 9-slice pieces: panel (16 px corners), tray (8 px), plaque and gold bar (4 px ends).
- `satchel_open.png`: the satchel opening in 6 frames of 60×60 (closed → open), bottom-aligned, snapped to native pixels (block 7.5) with its own 16 browns and golds.

The game builds the backpack screen from these in `demo/game.js` (`openBag`).
