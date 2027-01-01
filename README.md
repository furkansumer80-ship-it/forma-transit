# KONFORA — Akıllı Kapsül Koltuk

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
- `models/karton-koltuk.glb` is the supplied product model used in the hero and interactive viewer.
- `assets/` contains the KONFORA logo and browser icon.
- `model.js` provides the local fallback geometry for devices where WebGL or the GLB cannot load.
- `vendor/` contains Three.js 0.182, OrbitControls and the matching GLTFLoader under the included MIT license.
- `studies/` contains local fallback illustrations for the product and feature views.
- `render-studies.js` regenerates the illustrations with `node render-studies.js`.

## Verification and limitations

Run `npm run check` for JavaScript syntax checks. The interactive 3D view requires WebGL. A static illustration is provided when WebGL is unavailable.

The prototype section is labeled as a digital study. The charging and air-channel features are presented as concepts without performance or safety claims.
