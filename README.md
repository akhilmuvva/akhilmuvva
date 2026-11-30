# Akhil Muvva, portfolio

A single-screen archive: a graphite vault holds one card per project. Hover lifts a card, click flies it out and wipes into its case study.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

## Edit content

Text lives in two files, so you never touch the scene code to update it.

- `src/data/projects.js`: one entry per card, in vault order. `glyph` picks the engraving (escrow, shield, ballot, key, scan, gauge, graph).
- `src/data/profile.js`: name, statement, résumé, skills, links.

## How it's built

| Path | What it does |
|---|---|
| `src/three/VaultScene.js` | Three.js scene: studio lighting, the vault, cards, hover physics, raycasting, the card fly-out |
| `src/three/cardFace.js`, `glyphs.js` | Draws each card's printed face to a canvas texture |
| `src/motion/intro.js` | Theatre.js sequence for the opening shot (lid + camera) |
| `src/motion/wipe.js` | Anime.js page wipe and heading reveals |
| `src/components/` | Vue components: Preloader, Hud, Cursor, ProjectView (Swiper strip), ResumeView |

Routes are plain hashes: `#polylance`, `#dezk`, `#resume`, so every case study has a shareable link.

## Retime the intro in Theatre Studio

Run `npm run dev` and open `http://localhost:5173/#studio`. Drag the keyframes for `Vault / Intro`, then export the state from Studio and paste it over `state` in `src/motion/intro.js`. Studio is a dev dependency and never ships in the build.

## Deploy

- **Vercel / Netlify:** import the repo, build command `npm run build`, output `dist`.
- **GitHub Pages:** push `dist/` to a `gh-pages` branch, or use the Vite static deploy guide.

`vite.config.js` uses `base: './'`, so the build works from any sub-path.

## Accessibility

Every project is reachable from the index list with a keyboard, without WebGL. `prefers-reduced-motion` skips the preloader count, intro, parallax and wipes. The custom cursor only appears on devices with a fine pointer.
