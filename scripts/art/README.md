# Game art

Every 3D picture in `public/games` is drawn here with three.js. Each one is the average of about 200 renders with slightly moved lights, which gives the soft shadows.

## Redraw everything

1. `npm i --no-save playwright-core`
2. Put the two sets of public domain (CC0) drawings in place. They are not in this repository.
   - `scripts/art/court/`: the twelve "English pattern" court cards by Dmitry Fomin from Wikimedia Commons, named `king-hearts.svg` and so on.
   - `scripts/art/riichi/`: the `Regular` folder of github.com/FluffyStuff/riichi-mahjong-tiles.
3. `node scripts/art/build.mjs public src/components/apps/games/sheets.ts`
4. `node scripts/art/flat.mjs public`

Add a list to redraw only some of it: `node scripts/art/build.mjs public src/components/apps/games/sheets.ts town,icons`.

It uses the Chrome on your computer. Set `CHROME` to use another one. The flags are for a Mac.

## Files

- `studio.js`: the camera, lights and basic shapes
- `town.js`, `guest.js`, `cakes.js`, `tiles.js`, `things.js`: the models
- `sets.js`: sheets of small pictures
- `scenes.js`: full-size pictures and boards
