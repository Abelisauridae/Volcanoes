# Volcanoes of Earth Atlas

Static atlas for browsing Earth's volcanoes in a map-first interface with a rotatable 3D globe, a whole-Earth reference map, and detail cards tied to public volcano data.

This first pass combines Smithsonian Global Volcanism Program volcano inventories and Holocene eruption records with Natural Earth land polygons so you can browse by:

- tectonic setting
- eruption style
- elevation
- maximum VEI
- historical eruption record
- atlas-derived active / dormant / extinct status

## GitHub manual upload

This project is a static site, so it can be uploaded directly to a GitHub repository with no build step required for viewing.

Recommended upload set:

- `index.html`
- `app.js`
- `styles.css`
- `data/volcanoes-of-earth-atlas.js`
- `data/volcanoes-of-earth-atlas.json`
- `scripts/build_volcano_atlas.py`
- `README.md`
- `DATA-SOURCES.md`
- `.gitignore`
- `.nojekyll`

Do not upload local cache files from `data/raw/` or Python cache files such as `__pycache__/`.

## GitHub Pages

This atlas is already structured for GitHub Pages:

- all site assets are referenced with relative paths
- the published site can run from the repository root
- `.nojekyll` is included so GitHub Pages will serve the static files directly

After upload:

1. Open the repository on GitHub.
2. Go to `Settings` -> `Pages`.
3. Set the source to `Deploy from a branch`.
4. Choose your default branch and the `/(root)` folder.
5. Save and wait for the Pages URL to appear.

## Open the atlas

Open `index.html` in a browser, or serve the folder locally:

```bash
cd volcanoes-of-earth-atlas
python3 -m http.server 8772
```

Then visit `http://127.0.0.1:8772/`.

## Rebuild the data bundle

If the raw cache already exists:

```bash
python3 scripts/build_volcano_atlas.py
```

If you want to refresh the raw cache first:

```bash
python3 scripts/build_volcano_atlas.py --refresh
```

The builder writes:

- `data/volcanoes-of-earth-atlas.json`
- `data/volcanoes-of-earth-atlas.js`

## Raw inputs

The builder pulls from:

- Smithsonian GVP Holocene volcano WFS
- Smithsonian GVP Pleistocene volcano WFS
- Smithsonian GVP Holocene eruptions WFS
- Natural Earth 1:110m land polygons

The raw files are cached in `data/raw/`.

More source and provenance notes live in `DATA-SOURCES.md`.

## Atlas-specific derived fields

Some browse lenses are derived so the whole catalog can be explored consistently:

- `status`: `Active` = observed or unrest Holocene volcano, `Dormant` = other Holocene volcano, `Extinct` = Pleistocene-only volcano
- `eruption_style`: heuristic classification using volcano type, landform, and VEI profile
- `historical eruptions`: separates observed eruptions from dated-but-unobserved Holocene activity

## Source notes

- Smithsonian Global Volcanism Program is the authoritative source for volcano identity, tectonic setting, summaries, photos, and eruption histories in this build.
- Natural Earth provides the low-resolution land backdrop used for the globe outline and flat map.

## Repository note

No project license file has been added yet. If you plan to make the repository public, choose a license for the site code and review the upstream data terms before applying one to the full repo.
