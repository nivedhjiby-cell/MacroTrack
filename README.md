# MacroTrack

A mobile-first, offline-first calorie and macro tracking PWA. Built with Vite, React, TypeScript, Tailwind CSS, IndexedDB, and `vite-plugin-pwa`.

## Features

- **Today dashboard** — calorie progress ring, protein/carb/fat bars, meal groups (Breakfast, Lunch, Dinner, Snacks), date switcher, tap-to-edit and swipe-to-delete entries.
- **Barcode logging** — rear-camera scanning with `html5-qrcode` plus a manual UPC fallback. Looks up [Open Food Facts](https://world.openfoodfacts.org/) and shows macros per 100 g and per serving. Adjust servings or exact gram weight before logging.
- **Whole-food weighing** — [USDA FoodData Central](https://fdc.nal.usda.gov/) search with Foundation and SR Legacy results prioritized. Enter an exact weight in grams and macros are calculated from per-100 g nutrient data.
- **Saved meals & custom foods** — save any entry as a reusable food, or build multi-ingredient presets and log them in one tap. Quick manual macro entry for one-off items.
- **Settings & backup** — editable daily targets for calories, protein, carbs, and fat; one-click JSON export and import (replace or merge).
- **Offline & private** — all data lives in IndexedDB on your device. No account, no backend, no telemetry.

## Quick start

```bash
npm install
cp .env.example .env   # optional: add your own USDA API key
npm run dev
```

Open the printed local URL. For camera access, use `localhost` or an HTTPS deployment.

## Environment

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_USDA_API_KEY` | `DEMO_KEY` | USDA FoodData Central API key. Get a free one at <https://fdc.nal.usda.gov/api-key-signup.html>. |

`DEMO_KEY` works but is heavily rate limited; set your own key for reliable whole-food search.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build locally
- `npm run generate:icons` — regenerate the PWA PNG icons and favicon

## Deployment

The production build is a static site in `dist/`. Both platforms need no server configuration.

### Vercel

1. Push this repo to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Add `VITE_USDA_API_KEY` under **Environment Variables** if you have your own key.
5. Deploy. Vercel serves over HTTPS with the correct headers for service workers and camera access.

### Netlify

1. In Netlify, choose **Add new site → Import an existing project** and select the repository.
2. Build command: `npm run build`. Publish directory: `dist`.
3. Add `VITE_USDA_API_KEY` under **Site configuration → Environment variables** if needed.
4. Deploy. Netlify's default HTTPS setup is sufficient for installation and camera access.

### Install on iPhone

Open the deployed site in **Safari**, tap **Share**, then **Add to Home Screen**. It launches in standalone mode and works offline after the first load.

## Data & backup

Data is stored in IndexedDB under the key `macrotrack:data:v1`. Use **Settings → Export JSON** to download a backup and **Import JSON** to restore it on any device. Imports can either replace all data or merge entries and saved meals while keeping your current targets.

## Tech stack

Vite · React · TypeScript · Tailwind CSS · idb-keyval · html5-qrcode · vite-plugin-pwa
