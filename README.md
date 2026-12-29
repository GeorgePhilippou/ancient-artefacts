# Ancient artefacts

A small museum in interactive 3D: the Antikythera mechanism, the Rosetta Stone and the Phaistos Disc. How each was made, what it means, and what we still don't know.

**Live:** https://georgephilippou.github.io/ancient-artefacts/

Built with AI (Claude). Each object has an Evidence tab that separates what is known from what is guessed.

## Credits and licences

- CT scan of Antikythera Fragment A, and the 13 gears cut from it: Ashkan Pakzad, [Zenodo 10284672](https://zenodo.org/records/10284672), CC BY 4.0. Changed here: mirrored to match the real fragment, simplified, compressed, and cut into pieces
- Rosetta Stone Greek text and line matching: The Rosetta Stone online, CC BY-SA. The English translation was made for this project with AI and has not been reviewed by a specialist
- Rosetta Stone lettering: "Rosetta Stone BW.jpeg", Wikimedia Commons, marked public domain
- Phaistos Disc outline, lines and sign shapes: D. Herdemerten, edited by Perhelion, [Discos Phaitos Umzeichnung](https://commons.wikimedia.org/wiki/File:Discos_Phaitos_Umzeichnung.png), CC BY-SA 3.0 DE. Changed here: split into signs, lines and worn areas, labels removed. `site/phaistos/map-a.png`, `map-b.png` and `trace.js` are shared under the same licence
- Lewis Chessmen scans: The British Museum, [Lewis Chess Set](https://sketchfab.com/3d-models/lewis-chess-set-eddbebab12424c8aa610a21b9b7e19e5), CC BY-NC 4.0 (no commercial use). Changed here: turned, resized to the museum's heights, brightened, compressed; tinted red for one side.
- Standard of Ur, all four sides: Glenn Gunhouse, [The "Standard" of Ur](https://sketchfab.com/3d-models/the-standard-of-ur-511ef3e917f94d40a01bcc2c2668c3fd), made with British Museum photographs, CC BY-NC-SA 4.0 (no commercial use). Changed here: straightened and resized by `tools/ur_bake.py`. `site/ur/*.webp` and `site/hall-ur.webp` are shared under the same licence
- [Three.js](https://threejs.org/): MIT ([licence](site/vendor/THREE-LICENSE.txt))
- Fonts from Google Fonts, Open Font Licence. Every other source is listed in the Evidence tabs

## How it is built

Static files in `site/`, no build step. `main.js` opens the gallery or a room by the address hash, and loads a room's code only when it is opened. Rooms live in `<template>`s in `index.html`.

To add an artefact: an entry in `objects.js` (this alone puts it on the timeline and writes its summary), a template with a `data-short` box, an entry in `ROOMS` (main.js), a link in the top bar and gallery, and a picture from `tests/hall.cjs` (all at one scale). Keep the same parts: today, rebuilt, hands-on, why it matters, evidence.

`node tests/pages.cjs <folder>` drives the timeline and the three "Side by side" pages.

`closer.js` is the zoom that every room shares: scroll or pinch goes to the point of the surface under the pointer, and dragging then slides along the surface. `node tests/closer.cjs <folder>` checks it in every room.

`node tests/back.cjs <folder>` checks that "‹ All artefacts" is always on screen and works, and that leaving a room before it loads does not break it.

## Rosetta Stone (`site/rosetta/`)

- `room.js` 3D stone, translation panel and script comparison; `decree.js` the full English text with its line numbers; `text.js` compared words and line positions; `crack.js` decode-a-name puzzle
- `greek.js` the Greek reading text, in the same 29 parts as `decree.js`
- `ink.jpg` and `shape.js` come from "Rosetta Stone BW.jpeg" (Wikimedia Commons, marked public domain), 1280 px version: `python3 -I tools/rosetta_bake.py <picture> site/rosetta`
- Greek text and line matching: The Rosetta Stone online (CC BY-SA, keep the credit). The English translation is our own, from the Greek
- `node tests/rosetta.cjs <folder>` drives the gallery and this room; `CS=dark` for the dark theme

## Phaistos Disc (`site/phaistos/`)

- `map-a.png`, `map-b.png`, `trace.js` come from the tracing above: `python3 -I tools/phaistos_trace.py <picture> site/phaistos` (numpy, scipy, scikit-image). `disc.js` turns them into relief
- `text.js` sign sequence; `sides.js` the group-by-group table and what it could say; `room.js` page
- `node tests/phaistos.cjs <folder>` drives this room

## Lewis Chessmen (`site/lewis/`)
`tools/lewis_bake.py` turns the museum's GLB into `mesh.js` and the `.webp` skins (`-s` is the light version). `pieces.js` holds the text for each piece, `moves.js` the old and new rules (tested), `model.js` the 3D, `room.js` the views. `node tests/lewis_pictures.cjs <folder>` makes the still pictures (`pic-*.png` and `hall-lewis.png`), to be saved as webp.

## Standard of Ur (`site/ur/`)

- `scenes.js` the 16 scenes, with their place on each panel and their text; `box.js` the 3D box and its pieces; `sides.js` picture beside meaning; `room.js` page
- `war`, `peace`, `end-left`, `end-right`: `/opt/anaconda3/bin/python -I tools/ur_bake.py <glb> <folder>`, then saved as webp
- `node tests/ur.cjs <folder>` drives this room

## Antikythera mechanism

- `model.js` gear teeth, axle positions, ratios; `sky.js` real Sun and Moon (Meeus); `start.js` start date and eclipse marks
- `words.js` Greek beside English for every inscription; `faces.js` engraved plates; `machine.js` 3D parts; `app.js` page
- `npm test` checks ratios, meshing, collisions and dates. `node tests/hands.cjs <folder>` and `node tests/shots.cjs <folder>` drive the page in WebKit.

## The scan

`site/fragment.js` comes from Ashkan Pakzad's CT surface model of Fragment A (https://zenodo.org/records/10284672, CC BY 4.0; keep the credit). The original goes in `scans/` (not in this repository, 105 MB; download it from Zenodo). Rebuild, with a scratch folder S: `tools/inspect_scan.py S`, `tools/level.py S`, `tools/prepare.py S`, Blender with `tools/decimate_blender.py -- S/main.npz S/dec.npz 150000`, then `tools/bake.py S/dec.npz`. The published scan is a mirror image; `prepare.py` flips it.

`site/fragment-fine.js` is the same scan at 900,000 triangles, loaded after the page opens when the screen's short side is at least 700 px (Mac, iPad). Phones keep the light one. Rebuild: Blender as above with `S/fine.npz 900000`, then `tools/bake.py S/fine.npz --fine`; `site/scan.js` unpacks it.

## The real gears

`site/recovered.js` holds 13 gears cut from the scan. With the scratch folder S: `tools/voxels.py S` fills the scan into a solid, `tools/extract_gears.py S` cuts each gear by axle, radius and depth, Blender's `decimate_blender.py` turns each `S/pieces/<gear>.npz` into `<gear>_s.npz`, `tools/count_teeth.py S` counts teeth on the metal, and `tools/bake_gears.py S` packs the lot. Only b3 and e1 (32 each) keep enough edge for a firm count.

Better source, once Harvard Dataverse is back (it expects the week of 4 January 2027): doi 10.7910/DVN/UCXZWU. Only "A 6 AV stack TIFF.zip" (2.27 GB unpacked) is needed; the rest of the 36.5 GB is raw projections.

## The covers

`site/covers.js` holds the cover text and builds both covers when the Covers view is first opened. Letters in `[brackets]` are restorations and are drawn in red. The back cover's Greek follows Bitsakis and Jones 2016 as reprinted in arXiv:2207.12009; the box and covers follow Freeth and Jones, ISAW Papers 4, 2012 (back cover written on the inside, held by sliding catches). The front cover shows only words reported in secondary sources, because the full edition was not available.

## Phaistos Disc (`site/phaistos/`)
- `text.js`: the full sign order by Evans number, and the angle where each group starts (judged by eye from two Commons photographs, not copied). `disc.js`: layout, clay textures and the 3D disc. `room.js`: views and the sign finder
- Signs are drawn with the web font Noto Sans Symbols 2 (U+101D0 to 101FC), mirrored to face right as on the clay
- Checks: 61 groups, 123 + 119 signs, 45 different, 18 strokes. `node tests/phaistos.cjs <folder>`

## Publishing

A push to `main` runs `npm test` and publishes `site/` to GitHub Pages. `app-update.js` and `sw.js` come from the app-update kit and keep installed copies up to date. The browser tests need Playwright's WebKit and a local path set for one computer.
