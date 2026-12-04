# Pete's Sweet Treat Trip

A holiday mobile web game for ages 10 and up. Pete runs a dessert café at the North Pole and
travels to Southeast Asia to collect treats. Players spin a 3D globe, learn about each country's
dessert, and win treats for Pete by answering quizzes.

This is **draft 1**: the gameplay prototype with placeholder art (emoji for Pete and the treats).

## Game loop (wireframes v0.2 + dessert detail v0.3)

The trip has 3 legs:

1. **The islands**: Philippines, Indonesia, Timor-Leste
2. **The peninsula**: Thailand, Malaysia, Singapore, Brunei
3. **The mainland**: Myanmar, Laos, Cambodia, Vietnam

In each leg the player visits every country. Each country shows **2 treats**, rotated from its
pool, so a new trip shows the next pair. On phones a country opens a sheet, then a full-page treat
view (pager dots, map button, locator map, pinned bottom bar, "Fly to <next>" or "Quiz time!" on
the last country). On desktop and landscape tablets the same content sits in a 400px side panel
with the globe re-centered beside it. The browser's back button (or a back swipe) closes the page.

After the leg, **Quiz time** mixes 2 questions per country: one multiple choice about the treats
the player saw, and one tap-the-map. A country's treat is won once both are answered. Wrong
answers give a hint and another try, never a game over.

**Resume trip** appears on the intro when a saved trip exists. Only finished legs are saved, so a
resumed trip starts at the beginning of the current leg.

## Run it

```bash
npm install
npm run dev      # opens on your network too, so you can try it on a phone
npm run build    # static site in dist/
```

## Edit the content

- `src/data/countries.json`: countries, taglines, tap-the-map hints, and each country's treat pool
  (name, kid line, 2 facts, sources). Treats and facts come only from the verified treat doc.
  Rows marked "Check" there are left out, except Timor-Leste's 2 treats, which carry
  `"check": true` and are in for playtesting by the designer's call.
- `src/data/legs.json`: which countries are in each leg, and where the camera points.
- `npm run geo` rebuilds `src/data/world.json` (country shapes from Natural Earth via `world-atlas`).

## Swap in the art

All art is placeholder. See `src/art/index.js`: set Pete's images there, and set `"image"` on a
treat in `countries.json` (a path under `public/`, such as `treats/halo-halo.png`). Any empty
slot falls back to the placeholder.

## Stack

Vite, React, [react-globe.gl](https://github.com/vasturiano/react-globe.gl) (three.js), Natural Earth
country shapes. No API keys or map servers.
