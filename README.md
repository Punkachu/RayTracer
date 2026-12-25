# RayTracer

Build a scene in the browser and see it ray traced at three levels of realism.

Pick objects from a library, arrange them, and choose their material, colour and light. Set the picture size and the lens blur, then download the picture as a PNG. The scene is saved in your browser. There are no accounts or file uploads yet.

## Run it

```bash
npm ci
npm run dev
```

Ray tracing needs a browser with WebGPU, and a page served from `localhost` or over HTTPS. Other browsers get a simpler preview without ray tracing.

```bash
npm test        # unit tests
npm run build   # type check and production build in dist/
```

Every push to `main` publishes the page to GitHub Pages.

## How it is built

Path tracing comes from [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer), on top of [three.js](https://threejs.org). Its WebGPU version is marked "not yet stable", so all dependency versions are exact. Upgrade them on purpose, and compare the images afterwards.

- `src/levels.ts`: the settings for each level
- `src/project.ts`: what a scene consists of, its limits, and how saved data is checked
- `src/library.ts`: the shapes in the library
- `src/stage.ts`: turns a project into a 3D scene, with materials for each level
- `src/engine.ts`: WebGPU check, rendering, timings, selecting and dragging
- `src/picture.ts`: picture sizes and the download
- `src/denoiser/`: the model that removes the last noise from a finished picture
- `src/preview.ts`: the instant view shown while the scene is moved or cannot be traced
- `src/App.tsx`: the page, built with React and Tailwind
- `src/use-project.ts`: undo, redo and saving in the browser
- `src/components/`: the editor, and interface parts adapted from VengeanceUI (MIT, see `THIRD_PARTY_LICENSES.md`)
- `tools/thumbnails.html`: draws the library pictures
- `docs/benchmarks.md`: device results and the go or no-go decision
- `.claude/prds` and `.claude/plans`: requirements and milestone plan
