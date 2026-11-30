# Working on Fablemon: Wild Roots

## Art: read the Art Bible first (essential, every time)
**Before any art work** (making prompts, cutting, cleaning, resizing, importing, or replacing any picture, sprite, tile, icon, UI or portrait), read `art/ART_BIBLE.md` and follow it. Check every new asset against its rules and its acceptance steps (section 7) before it goes into the game. Anything that breaks it does not ship; say so instead.

- Style reference: LimeZu **Modern Farm v1.3** at native 16×16. The old painted high-detail art is being replaced, not matched.
- ChatGPT prompts for new art must start from the master prompt in the Art Bible (section 6), with the reference image attached.
- Palette: `art/fablemon_sampled_palette.gpl`. Brief template: `art/ASSET_REQUEST_TEMPLATE.md`.
- The LimeZu pack is licensed for use in the game but **must never be committed** (this repo is public). Keep it in `art_private/` (git-ignored) or outside the repo.
- Credit LimeZu (limezu.itch.io) in the game's credits.

## Standing rules from the developer
- Ask before balance changes. Old saves must never break.
- Everything must work the same in portrait and landscape.
- One font everywhere (Lora / "Fable").
- Battles: real-time only (turn-based is being removed in the rebuild).
- Push to main when done, and send the itch zip (`docs/downloads/Fablemon_itch.zip`).
