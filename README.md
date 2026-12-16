# Mimamori Sun

**見守り · Watching over every solar panel.** Know which solar panel failed, before the lights go out.

Mimamori Sun monitors each solar panel of a home, shop or clinic, keeps essential loads on when power drops, and alerts the owner and the installer before the outage. The project was presented at KIEC 2026 (Kobe Institute of Computing).

## What is in this repository

| Path | Content |
|---|---|
| [`index.html`](index.html) | Showcase site: problem, solution, market, business model, roadmap, team |
| [`dashboard/`](dashboard/) | Interactive prototype of the three dashboards (owner, installer, Mimamori Sun team) |
| [`assets/style.css`](assets/style.css) | Shared styles |

The dashboard prototype uses **example data only**. Click "Simulate a fault on Panel 4" to see one fault travel through the three views: the owner gets an SMS and keeps the fridge on, the installer sees the site at the top of the list, and the team console logs the alert.

## Run locally

The site is static HTML, CSS and JavaScript, with no build step. Open `index.html` in a browser, or serve the folder:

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
