# Filming the Indian themes' openings

The opening's frames (`public/themes/bazaar/rahasya/opening/`) are rendered from 3D models with three.js in a browser.

1. Put the models in `assets-src/bazaar/` (they are not committed).
2. Run `node docs/themes/indian/film/server.cjs`. It serves this folder on port 3999 and writes what the page saves into `out/` beside it.
3. Open http://localhost:3999/scene.html, and in the browser console run:

   ```js
   const { init } = await import("/init.js"); await init(T);
   await T.F.stills(T, 1280, 720, 208);
   ```

4. Copy `out/f000.webp` to `out/f207.webp` into `public/themes/bazaar/rahasya/opening/`.

- `build.js` builds the scene: track, station, signal, masts, lamps, the engine and coaches.
- `film.js` says where everything is at each moment, and renders frames with motion blur.
- `rain.js` is the rain, lit only where lamps fall on it.
- `board.js` repaints the station's name board and wall to read Rahasya Nagar.
- `sheet.cjs` puts a few frames side by side, for checking.

## Old India: the temple walk

Its frames are in `public/themes/pichwai/opening/`. The models go in `assets-src/pichwai/`. With the server running, open http://localhost:3999/scene.html and run:

```js
const { initPW } = await import("/pw-init.js"); await initPW(T);
await T.P.stillsPW(T, 1280, 720, 210);
```

Then copy `out/pw000.webp` to `out/pw209.webp` into `public/themes/pichwai/opening/`.

- `pw-load.js` loads the models, and puts back the colours of the ones in the old spec-gloss format (the banyan, the diya).
- `pw-build.js` lays out the banyan, the gateway, the two ponds, the temple, the peacock and the sea.
- `pw-dress.js` adds the earth, lotuses, diyas and dusk light.
- `pw-finish.js` sets the dusk levels, fog and water.
- `pw-film.js` is the walk and the falling peepal leaves.
