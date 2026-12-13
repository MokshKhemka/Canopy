# Canopy / Veridian

Canopy is the team. Veridian is our project for the Conrad Challenge: small AI sensors that listen to the forest and detect early when a threatened species starts declining. The site includes the scroll-driven 3D product story, an interactive explanation of species monitoring, field and impact content, a business overview, and our anonymous global team globe.

## Run locally

Requires Node.js 20 or later and Python 3.

```sh
npm ci
npm run build
npm start
```

Open [http://127.0.0.1:4174/](http://127.0.0.1:4174/). After an edit, run `npm run build` and reload. Stop the server with Ctrl+C.

## Files

| Location | Purpose |
| --- | --- |
| `src/home.html` | Homepage markup |
| `src/site-pages.mjs`, `src/hub-content.mjs` | Shared page templates and inner-page content |
| `src/site-content.mjs` | Confirmed product description, team locations, and story |
| `src/site.js` | Navigation, smooth scrolling, and inner-page interactions |
| `src/styles/` | Home, navigation, and content styles, bundled into one stylesheet |
| `src/home-entry.js`, `src/scene.js` | Lightweight loading handoff and 3D scene |
| `src/motion.js`, `src/render-utils.js` | Shared animation and rendering helpers |
| `src/product-model.js`, `src/device-detail.js`, `src/product-exterior.js` | Build-time product geometry and materials |
| `src/globe.js`, `src/world-points.json` | Team globe and land geometry |
| `public/assets/` | Original images, fonts, logo, prepared studio lighting, and downloadable project overview |
| `scripts/build.mjs` | Generates pages, bundles scripts, and prepares the complete product model |
| `dist/` | Generated website. Recreated by the build and excluded from Git |

The build preserves the stylesheet order and keeps the heavy 3D renderer separate from the initial page load. Edit `src/` and `public/`; changes made directly in `dist/` are overwritten.

The complete 13-part product model is generated as `dist/assets/veridian.glb.gz`. Studio lighting is stored in `public/assets/studio-light.bin.gz`. The browser decompresses these assets and restores the text and surface textures, avoiding geometry construction and environment-map generation during the first scroll. The scroll poses and exploded assembly animation remain live Three.js code.

To recapture the studio lighting, build the site, run `node scripts/bake-lighting.mjs`, then open `/bake-lighting.html` on the local server. Save the generated download to `public/assets/studio-light.bin.gz` and rebuild. The capture page is excluded from the normal website build.

## Routes

Home, Technology, Field & impact, Business, and Team are in the main navigation. Project resources remain at `media.html`, linked from the footer. `impact.html` redirects to `fieldwork.html#why-it-matters` for existing links.

The site is static and can be served from `dist/` at the root of a domain. No backend, API keys, or sign-in is required. Root-relative links assume a root deployment rather than a GitHub Pages project subdirectory.

For Vercel, import this repository with the root directory left at the repository root. `vercel.json` selects the static-site preset, installs with `npm ci`, runs `npm run build`, and serves `dist/`. The source `public/` folder contains assets only and is not the finished website.

## Project resources

The checked-in overview PDF is ready to serve. To regenerate it after editing its content, install ReportLab, run `python3 scripts/create-overview.py`, then rebuild. ReportLab is only needed for this optional step.

Research sources, asset provenance, and content guidance are recorded in `src/content-references.json`. Team names, test results, deployments, endorsements, and financial forecasts should only be added when confirmed. Reduced-motion preferences are respected throughout the site.
