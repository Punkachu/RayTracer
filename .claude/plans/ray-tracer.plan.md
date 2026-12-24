# Milestone 1 plan: rendering proven

**Selected milestone:** 1, rendering proven

**Complexity:** Medium. There is little code, but the main dependency is new and unstable.

Put one fixed scene on a public link, render it at three realism levels, and time it on real devices. The result is a go or no-go decision for the rest of the project. There is no login, database, editor or upload in this milestone.

## Check before writing code

Done on 24 December 2026: the renderer’s [simple shapes demo](https://gkjohnson.github.io/three-gpu-pathtracer/primitives.html) runs smoothly on Ju’s laptop and phone.

## Technology decisions

| Part | Choice | Reason |
| --- | --- | --- |
| Ray tracing | three-gpu-pathtracer 0.0.31, WebGPU version | It already covers bounces, glass, dispersion, fog and depth of field. Writing our own renderer would be a separate project. |
| 3D library | three 0.187.0, not the newest 0.188.0 | The renderer’s own 0.0.31 release is developed against 0.187. |
| Page | Vite and TypeScript | A static site is enough. |
| React | Wait until milestone 2 | One scene and three buttons do not need it. The editor’s panels will. |
| Login and data | Supabase, in milestone 3 | It combines login, Postgres and file storage. Nothing in milestone 1 needs it. |

**WebGL is no longer a safe alternative.** The renderer deprecated its WebGL version in [release 0.0.25](https://www.github.com/gkjohnson/three-gpu-pathtracer/releases), and the 0.0.31 package no longer contains it. Version 0.0.24 still has it, but building on that means using a frozen dependency.

**The WebGPU version has its own warning.** Its [README](https://github.com/gkjohnson/three-gpu-pathtracer) says it is “not yet stable” and advises locking the version of three-mesh-bvh, a library it depends on. Pin exact versions of all three packages.

**Supabase’s free plan suits development, not launch.** It [pauses a project after one week of inactivity and has no backups](https://supabase.com/pricing.md). Paid plans start at $25 a month.

## Browser support

This is what the [WebGPU status page](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) showed in a copy from 13 November 2026.

| Platform | On by default |
| --- | --- |
| Safari on Mac, iPhone and iPad | From version 26 |
| Firefox on Windows | From version 141 |
| Firefox on Mac | From version 147; from 145 on Apple Silicon with macOS 26 |
| Chrome on Android | Android 12 or later on common chips; not all devices |
| Chrome on Linux | Only some Intel and NVIDIA setups |
| Firefox on Linux and Android | No |

Visitors without WebGPU can still get a simpler preview, because three.js [falls back to WebGL 2](https://threejs.org/manual/pages/webgpurenderer) for ordinary rendering. That preview is not ray traced, and the page must say so.

## Patterns to mirror

None. There is no repository yet, so this milestone sets the first conventions.

## Files to change

| File | Action | Why |
| --- | --- | --- |
| `.claude/prds/ray-tracer.prd.md` | CREATE | Requirements, where ECC’s `/plan` expects it |
| `.claude/plans/ray-tracer.plan.md` | CREATE | This plan |
| `package.json`, `index.html`, `tsconfig.json` | CREATE | Project setup with exact versions |
| `src/levels.ts` | CREATE | Settings for the three levels |
| `src/scene.ts` | CREATE | The fixed test scene |
| `src/main.ts` | CREATE | Support check, rendering, level buttons, timings |
| `src/levels.test.ts` | CREATE | Checks the level settings |
| `docs/benchmarks.md` | CREATE | Device results and the go or no-go decision |

## Tasks

### Task 1: Set up the project

- **Action:** create a private repository, add both documents, and set up Vite with exact dependency versions.
- **Mirror:** none, first code.
- **Validate:** `npm ci && npx tsc --noEmit && npx vite build`

### Task 2: Handle unsupported devices

- **Action:** check for WebGPU before loading the ray tracer. If it is missing, show the reason and the simpler preview.
- **Mirror:** none.
- **Validate:** open the page in a browser with WebGPU disabled. The message and preview appear, with no blank canvas.

### Task 3: Build the test scene

- **Action:** make a small room with coloured walls, one area light, and matte, metal and glass objects. Use only standard and physical materials, because the renderer supports no other classic types.
- **Mirror:** the renderer’s simple shapes demo.
- **Validate:** the scene looks right in the ordinary preview.

### Task 4: Add the three levels

- **Action:** define each level as data, using the starting values below. Switching levels restarts the image.
- **Mirror:** none.
- **Validate:** `npx vitest run`, then compare the three images by eye.

| Setting | Basic | Realistic | Physical |
| --- | --- | --- | --- |
| Maximum bounces | 1 | 5 | 15 |
| Materials | Matte only | Matte and metal | Adds glass and dispersion |
| Camera | Pinhole | Pinhole | Lens with depth of field |
| Samples per pixel | 64 | 256 | 1,024 |

These numbers are starting guesses to tune on real devices. Fifteen bounces is the renderer’s default. Check whether one bounce gives direct light only, and adjust it if not.

### Task 5: Measure it

- **Action:** show time to first image, time to finish, samples completed and the graphics adapter name. Use the renderer’s own progress and complete events.
- **Mirror:** none.
- **Validate:** timings appear for all three levels and reset when the level changes.

### Task 6: Publish and decide

- **Action:** deploy to a static host with HTTPS, which WebGPU requires. Test on your laptop, one weaker laptop and one phone, then record results in `docs/benchmarks.md`.
- **Mirror:** none.
- **Validate:** three devices are recorded and the decision is written down.

## Go or no-go

| Result on the mid-range laptop | Decision |
| --- | --- |
| First image under 5 seconds and level 3 clean under 60 seconds | Go to milestone 2 |
| Levels 1 and 2 pass, level 3 is slow | Add the renderer’s denoiser and measure again. If still slow, label level 3 as a slow final render. |
| Level 2 also fails | Stop. Try Rayzee on the same scene before changing the product. |

## Validation

```bash
npm ci
npx tsc --noEmit
npx vitest run
npx vite build
```

These commands cannot prove that the image is right or fast. Hosted test machines often have no graphics chip, so the device tests in task 6 are the real proof.

## Using ECC here

Milestone 1 needs two pieces: `/plan` for changes to this plan, and the `code-reviewer` agent once task 6 is done. Skip the `tdd-workflow` skill for this milestone, because its 80% coverage target rewards testing the parts that carry no risk. Bring in `security-reviewer` for milestone 3, when accounts and database access rules arrive.

## Risks

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| A renderer update breaks the project | High | Exact versions; upgrade only on purpose |
| The page freezes while preparing large models | Medium in milestone 2 | Use the renderer’s background worker option when detailed models arrive |
| Glass patterns of focused light stay noisy | High at level 3 | Judge glass by its refraction; do not promise clean caustics |
| Tuning the look replaces deciding | Medium | One scene only, and the decision table above ends the milestone |

## Acceptance

- [ ] One public link shows the same scene at three visibly different levels
- [ ] Unsupported browsers get an explanation and a preview
- [ ] Three devices are measured and recorded
- [ ] A go or no-go decision is written down

## What was checked

The pinned renderer, three.js and three-mesh-bvh versions resolve together in npm without conflicts. The feature claims come from reading the published 0.0.31 package. Speed on real devices is still unknown.

*Status: in progress. Tasks 1 to 5 are written; task 6 needs a public host and real devices.*
