# AURA Icons

Place the following icon files in this directory before building:

- `icon.png` — 1024x1024 PNG (master icon)
- `icon.ico` — Windows ICO (multi-size: 16, 32, 48, 64, 128, 256)
- `32x32.png` — 32x32 PNG
- `128x128.png` — 128x128 PNG
- `128x128@2x.png` — 256x256 PNG (retina)

## Generating icons from master PNG

After placing `icon.png`, run:
```bash
npm run tauri icon src-tauri/icons/icon.png
```

This generates all required icon formats automatically via the Tauri CLI.

## Design Notes
The AURA icon should feature:
- Deep navy/dark background
- Electric blue (#0A84FF) glowing "A" or HUD circle element
- Subtle particle/glow effect around the icon
