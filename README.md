# Pete's Sweet Treat Trip

A holiday mobile web game for ages 10 and up. Pete runs a dessert café at the North Pole and
travels to Southeast Asia to collect treats. Players spin a 3D globe, learn about each country's
dessert, and win treats for Pete by answering quizzes.

This is **draft 1**: the gameplay prototype with placeholder art (emoji for Pete and the treats).

## Game loop (wireframes v0.2)

The trip has 3 legs:

1. **The islands**: Philippines, Indonesia, Timor-Leste
2. **The peninsula**: Thailand, Malaysia, Singapore, Brunei
3. **The mainland**: Myanmar, Laos, Cambodia, Vietnam

In each leg the player visits every country (learn card, no quiz), then a **Quiz time** round mixes
2 questions per country (one multiple choice, one tap-the-map). A country's treat is won once both
of its questions are answered. Wrong answers give a hint and another try, never a game over.
Progress is saved in the browser.

## Run it

```bash
npm install
npm run dev      # opens on your network too, so you can try it on a phone
npm run build    # static site in dist/
```

## Edit the content

- `src/data/countries.json`: treats, fun facts, quiz questions and hints. No code changes needed.
- `src/data/legs.json`: which countries are in each leg, and where the camera points.
- `npm run geo` rebuilds `src/data/world.json` (country shapes from Natural Earth via `world-atlas`).

Content is a draft. The Timor-Leste treat (bibingka) still needs checking.

## Stack

Vite, React, [react-globe.gl](https://github.com/vasturiano/react-globe.gl) (three.js), Natural Earth
country shapes. No API keys or map servers.
