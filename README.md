# Globesweeper

Minesweeper played on the surface of a sphere — an installable, offline-capable
PWA. A sphere can't be tiled with squares, so the game uses shapes that *do*
tile a sphere, and each shape changes the adjacency rule that mine counts follow.

Built with **Three.js** + **TypeScript** + **Vite**, deployed as a static site to
**GitHub Pages**.

## Board shapes

Both boards are derived from a single subdivided icosahedron (a geodesic sphere).

- **Hexagon** — the **Goldberg polyhedron** (the geometric dual of the geodesic
  sphere): mostly hexagons plus exactly **12 pentagons**, like a soccer ball.
  A tile's number counts mines on tiles that **share an edge** with it (classic
  Minesweeper adjacency: 5 or 6 neighbors).
- **Triangle** — the geodesic sphere's triangular faces directly. A tile's number
  counts mines on tiles that **share a corner** with it (~12 neighbors), so
  triangle numbers run much higher than in classic Minesweeper.

## Controls

- **Drag** — orbit the camera around the sphere. Pinch / scroll to zoom.
- **Tap** — the very first tap of a game reveals a tile (a safe opening: mines are
  placed *after* the first tap, avoiding it and its neighbors). Every later tap
  cycles a tile's mark: none → 🚩 flag → ❓ question → none.
- **Hold** (long-press) — reveals a tile, unless it is flagged or question-marked.

Revealing a tile with zero adjacent mines flood-fills its region. Reveal a mine and
you lose; reveal every safe tile and you win.

## Options

- **Size** — small → colossal (icosahedron subdivision frequency 4 → 13).
- **Mines** — low → insane (≈12% → 25% of tiles).
- **Generation** — *Classic* (pure random) or *Guaranteed-Solvable* (a logic solver
  verifies the board can be cleared without guessing before it's accepted).
- **Themes** — several free color palettes.
- **Statistics** — games, wins, win %, best time, and streaks, saved locally.

## Development

```bash
npm install
npm run dev        # dev server
npm test           # geometry + game-logic unit tests (vitest)
npm run build      # type-check + production build to dist/
npm run preview    # serve the production build

node scripts/gen-icons.mjs   # regenerate PWA PNG icons from favicon.svg (needs sharp)
```

## Architecture

```
src/
  geometry/   icosahedron → geodesic subdivision → Goldberg dual; buildBoard()
  game/       board model, reveal/flood/flag rules, logic solver, mine generator
  render/     three.js scene, single flat-shaded mesh w/ per-tile colors, labels, orbit + picking
  input/      pointer state machine (tap / hold / drag)
  ui/         HUD (mines + timer), settings/themes/stats modal
  theme/      color palettes
  storage.ts  localStorage for config + stats
```

The geometry layer has no rendering dependency and is unit-tested for topological
invariants (Euler's formula, exactly 12 pentagons, symmetric adjacency).

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the static site
and publishes it to GitHub Pages. Enable it once under **Settings → Pages → Build and
deployment → Source: GitHub Actions**. Vite's `base` is `/globesweeper/`, so the site
serves from `https://<owner>.github.io/globesweeper/`.
