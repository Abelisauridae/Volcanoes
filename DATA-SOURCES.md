# Data Sources And Provenance

This atlas ships with a generated data bundle:

- `data/volcanoes-of-earth-atlas.json`
- `data/volcanoes-of-earth-atlas.js`

Those files are built by `scripts/build_volcano_atlas.py` from cached raw inputs in `data/raw/`.

## Upstream datasets

The build currently pulls from:

- Smithsonian Global Volcanism Program Holocene volcano inventory
- Smithsonian Global Volcanism Program Pleistocene volcano inventory
- Smithsonian Global Volcanism Program Holocene eruptions inventory
- Natural Earth 1:110m land polygons

## Atlas-derived fields

Some fields in the published bundle are derived for browseability and consistency across the atlas:

- `status`
- `eruption_style`
- `historical_bucket`
- `elevation_bucket`
- `vei_bucket`
- `prominence_score`

These derived fields are atlas heuristics layered on top of the upstream records rather than canonical classifications published by every source.

## Publishing note

The generated atlas bundle is based on third-party public datasets. Before relicensing, redistributing, or commercially reusing the bundled data files, review the current terms, attribution expectations, and usage guidance for each upstream source.
