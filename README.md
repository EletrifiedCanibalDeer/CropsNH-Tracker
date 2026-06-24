# CropsNH Tracker

A crop completion tracker for the **CropsNH** system in [GregTech: New Horizons](https://gtnewhorizons.com/) 2.9.

Track which crops you've bred to **31/31/31** (max Growth / Gain / Resistance stats). Progress is saved automatically in your browser's local storage.

## Live App

👉 **[Open Tracker](https://EletrifiedCanibalDeer.github.io/CropsNH-Tracker/)**

## Features

- 8 categories: Food, Industrial, Flowers & Dyes, Bonsai, Stone & Lily, Ore & Gem, Nether & Special, Magic
- Filter by category, tier, or done/todo status
- Full-text search across crop name, output, and soil type
- Export / import progress as JSON
- Share progress as a PNG image
- Auto-saves in browser — no account needed

## File Structure

```
index.html      — markup and layout
styles.css      — dark theme, CSS custom properties for tab and soil colours
crops-data.js   — RAW_DATA array, one entry per crop
app.js          — all application logic
build.js        — optional: bundles all files into a single standalone .html
```

## Running Locally

Just open `index.html` in a browser. No server or npm install needed.

To build a single-file standalone version:

```bash
node build.js
```

This outputs `cropsnh-tracker-v1.0.html` one level up.

## Data

Crop data is in `crops-data.js`. Each entry:

```js
{
  tab:    'food',          // food | industrial | flowers | bonsai | stone | ore | nether | magic
  c:      'Food',          // section label
  tier:   4,               // tier 1–16
  n:      'Sticky Cane',   // crop name (used as key for export/import)
  soil:   'Sand+Dirt',     // soil type
  output: 'Sticky Resin',  // what the crop produces
  req:    'Light ≥9',      // special requirement, empty string if none
}
```

## Hosting

Deployed via GitHub Pages from the `main` branch root.
