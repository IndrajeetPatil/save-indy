# hextools

This folder contains the script that renders the `save-indy` hex sticker
logo.

## Generating the logo

The sticker artwork is `data.svg`, a pixel-for-pixel composition of the
game's own sprites from `src/scene/art.ts`: the snake, the explorer, and the
golden idol on its pedestal, standing on a strip of temple floor. `sticker.py`
is a self-contained [uv script](https://docs.astral.sh/uv/guides/scripts/):
its dependencies are declared inline, and it downloads the Rubik and Aller
fonts on first run. Regenerate the logo from the repository root with:

```bash
./hextools/sticker.py
```

The logo is written to `docs/images/logo.png`.
