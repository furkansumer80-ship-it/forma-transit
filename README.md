# Forma Transit

An interactive product presentation for the supplied multifunctional cardboard bus-seat concept.

## Run

Install Node.js 20 or newer, then run

```sh
npm run dev
```

Open http://127.0.0.1:5173. No dependency installation is required because Three.js is bundled locally. On Windows, `npm.cmd run dev` also works.

## Files

- `index.html` contains the page sections and navigation.
- `style.css` contains the responsive layouts, typography and motion.
- `app.js` implements the interactive viewers, feature selection, controls and scroll behavior.
- `model.js` preserves the geometry from the supplied `karton-koltuk-3d (1).html`.
- `vendor/` contains Three.js 0.182 and OrbitControls under the included MIT license.
- `studies/` contains lightweight illustrations rendered from that geometry.
- `render-studies.js` regenerates the illustrations with `node render-studies.js`.

## Verification and limitations

Run `npm run check` for JavaScript syntax checks. The interactive 3D view requires WebGL. A static illustration is provided when WebGL is unavailable.

The supplied HTML contains a procedural 3D model. A separate STL and a physical prototype photograph were not present among the identified inputs. The prototype section therefore shows a labeled digital study. The charging and air-channel features are presented as concepts without performance or safety claims.
