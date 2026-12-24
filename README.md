# RayTracer

A browser ray tracer that shows one scene at three levels of realism.

Milestone 1 is a test of rendering on real devices. It has no scene editor, accounts or file upload yet.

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
- `src/scene.ts`: the test scene and its materials
- `src/engine.ts`: WebGPU check, rendering and timings
- `src/preview.ts`: the instant view shown while the scene is moved or cannot be traced
- `src/App.tsx`: the page, built with React and Tailwind
- `src/components/`: interface parts adapted from VengeanceUI (MIT, see `THIRD_PARTY_LICENSES.md`)
- `docs/benchmarks.md`: device results and the go or no-go decision
- `.claude/prds` and `.claude/plans`: requirements and milestone plan
