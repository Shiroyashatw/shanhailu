# ATTRIBUTION — Chibi Samurai (route B trial)

| Item | Value |
|---|---|
| Model name | Chibi Samurai |
| Author | vinish.dev |
| Source page | https://vinish.dev/free-3d-models/chibi-characters |
| Direct file | https://vinish-models.pages.dev/chibi-characters/chibi-samurai.glb (sha256 `6c2defbe4136955b26fafc2b9ccc3dca42ddeb73ee8b1d9bbdc8d72501a0a7b9`, 2,022,216 bytes) |
| Licence | Creative Commons Attribution 4.0 International (CC BY 4.0) — https://creativecommons.org/licenses/by/4.0/ |
| Date read | 2026-12-06 (Taipei time) |

## What the licence says (as read on the source page, 2026-12-06)
"All models are made by vinish.dev and released under Creative Commons Attribution 4.0. You may use them in personal and commercial projects, change them and share them. The one condition is credit, for example in your game's credits, your app's about page or your video description: "Chibi Knight" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 … Each file carries its own credit line inside it (the glTF asset.copyright field)… If you change a model, say so after the credit, for example "recoloured"."

The GLB itself carries `asset.copyright` = `"Chibi Samurai" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0` and `extras.licenseUrl` = https://creativecommons.org/licenses/by/4.0/ (checked in the file).

CC BY 4.0 obligations covered here: author + title + source link + licence link + indication of changes. No endorsement by the author is implied.

Changes made: face parts removed (eyes, brows, mouth, blush, shine), hair split into front and back layers, rendered to pixel sprites (orthographic, toon-shaded, 4× then nearest-neighbour), palette quantised, hand-drawn face layers added. Also: katana removed; helmet optional (see TRIAL-SPEC.md).

## In-game credit line (use exactly)
```
"Chibi Samurai" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: face removed and redrawn by hand, hair split into layers, rendered to pixel sprites and recoloured.
```
Short form for tight spaces (must still sit in the credits screen): `"Chibi Samurai" by vinish.dev, CC BY 4.0 — changed (pixel-art render).`

## Where to put it
Game credits screen (and the repo's third-party notices file if one exists). The shipped build contains only 2D sprites, not the GLB; the credit is still required because the sprites are an adaptation of the model.

## Not legal advice
Read from the vendor's page on 2026-12-06; the vendor can change terms later. Keep a copy of `page.html` (saved beside this file) as the record of what was read.
