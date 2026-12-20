# amgence.com

The public site for **Amgence**, an independent game studio, and for **WristPlay**, its first
title: a game hub for Apple Watch whose first game is Tile Merge.

Published with GitHub Pages from the `main` branch and served at
<https://amgence.com/>.

## Pages

| File | What it is |
|---|---|
| `index.html` | The studio site: hero, a playable Tile Merge demo, the game, the studio, support |
| `privacy.html` | The privacy policy — the App Store privacy URL |
| `CNAME` | Binds the site to `amgence.com` — currently removed while GitHub re-verifies the domain; it comes back once the custom domain is confirmed in Settings → Pages |

## Assets

| File | What it is |
|---|---|
| `assets/styles.css` | The design system: colour, type, layout, motion |
| `assets/game.js` | The Tile Merge engine, shared by the playable board and the watch demo |
| `assets/site.js` | Navigation, scroll reveal, scrollspy, accordion, modal, records |
| `assets/icon-*.png` | The app icon, in the sizes a browser and a phone ask for |
| `assets/og.png` | The Open Graph image for link previews |
| `assets/shot-*.png` | App Store screenshots of the watch build |

## The playable demo

`assets/game.js` is the browser build of the same rules as the watch app: 4×4, 5×5 and 6×6
boards from one engine, a 4 spawning 10% of the time, 2048 as the target, and five undos.
Best scores are kept in `localStorage`, one key per board size, and never leave the browser.

The watch in the hero is the same engine running on its own, so it plays itself.

## Publishing a change

1. Edit `index.html`, `privacy.html` or the files in `assets/`, then commit.
2. `git push origin main`
3. GitHub Pages rebuilds the site, usually within a minute.

## The domain

`CNAME` holds `amgence.com`. For the domain to serve the site, point it at GitHub Pages:

- **A** records for `amgence.com` → `185.199.108.153`, `185.199.109.153`,
  `185.199.110.153`, `185.199.111.153`
- **AAAA** records for `amgence.com` → `2606:50c0:8000::153`, `2606:50c0:8001::153`,
  `2606:50c0:8002::153`, `2606:50c0:8003::153`
- **CNAME** for `www` → `amgence26.github.io`

Then turn on `Enforce HTTPS` under Settings → Pages. The old GitHub Pages address,
<https://amgence26.github.io/wplay-site/>, keeps working as a fallback.

## Contact

<amgence@gmail.com>
