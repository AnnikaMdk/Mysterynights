# Filming the Rahasya Nagar opening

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
