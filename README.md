# Mimamori Sun

**見守り · Watching over every solar panel.** Know which solar panel failed, before the lights go out.

Mimamori Sun monitors each solar panel of a home, shop or clinic, keeps essential loads on when power drops, and alerts the owner and the installer before the outage. The project was presented at KIEC 2026 (Kobe Institute of Computing).

## What is in this repository

| Path | Content |
|---|---|
| [`index.html`](index.html) | Showcase site, rebuilt from the KIEC 2026 deck (v7): story, problem, solution, hardware in 3D, software, prototype, market, model, roadmap, team |
| [`assets/hardware3d.js`](assets/hardware3d.js) | Interactive 3D models of the Panel Hub and the Load Manager (three.js) |
| [`assets/img/`](assets/img/) | Images and illustrations from the deck |
| [`dashboard/`](dashboard/) | Interactive prototype of the three dashboards (owner, installer, Mimamori Sun team) |
| [`assets/style.css`](assets/style.css) | Shared styles, using the deck palette (#062F2B, #0E4540, #1F5C55, #3C8D83, #B5CCC7, #E8F1EF, #F2B705) |

The dashboard prototype uses **example data only**. Click "Simulate a fault on Panel 4" to see one fault travel through the three views: the owner gets an SMS and keeps the fridge on, the installer sees the site at the top of the list, and the team console logs the alert.

## Hardware in 3D

The two devices are modelled in code with three.js, from the deck renders: yellow lid, dark base, MC4 inputs and antenna on the Panel Hub, display, relays and 2G modem on the Load Manager. Visitors can rotate, zoom, open each unit to see the board, and download it as a `.glb` file. Links can open a given view:

- `?model=lm` opens on the Load Manager
- `?open=1` shows the unit opened
- `?spin=0` stops the auto-rotation

The models are design concepts, not engineering drawings.

## Run locally

The site is static HTML, CSS and JavaScript, with no build step. The 3D viewer loads three.js from a CDN and uses ES modules, so serve the folder rather than opening the file directly:

```bash
npx serve .
```

## Deployment

The site is published with GitHub Pages from the `main` branch, root folder. Every push to `main` updates it.

## Team

- **Merscial Raymond**: product and hardware
- **Joel Assiakwa**: software and cloud
- **Ntshiuwa Lenyehelo**: management and entrepreneurship

## Notes on figures

Field figures come from the team's installations in Benin, Senegal and Rwanda. Market figures cite their public sources on the site. Financials are a planning case, before personnel, assembly, duties, certification, warranty and acquisition costs, converted at about ¥160 per US dollar.
