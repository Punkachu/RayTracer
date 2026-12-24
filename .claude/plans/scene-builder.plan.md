# Milestone 2 plan: scene builder

**Outcome:** a visitor builds a scene from library objects, and it survives a page refresh. No account is needed.

## In scope

- Add an object from the library, then select, move, turn, raise, resize, copy or delete it, by dragging in the image or with controls that also work from a keyboard.
- Material (matte, rock, chrome, glass) and colour for each object. Brightness and colour for the lamp.
- Undo, redo and start over.
- The scene is kept in the browser after every change.
- All three levels work on any scene. Browsers without WebGPU can still build, with the simpler preview.

## Out of scope

- Login and online projects (milestone 3), own files (milestone 4), animation and collisions.
- Downloaded models. The "detailed textured models" tier in the requirements waits until each model's licence is checked. The library starts with objects made in code.

## Design

| Part | File | Reason |
| --- | --- | --- |
| Project data: plain, versioned, checked on load | `src/project.ts` | Milestone 3 saves the same data to the database |
| Shapes and their sizes | `src/library.ts` | One list drives the buttons, the scene and the limits |
| Project to 3D scene | `src/stage.ts` | Changes only what differs |
| Drawing, picking and dragging | `src/engine.ts` | The page never touches 3D objects |
| Undo and saving | `src/use-project.ts` | |
| Controls | `src/components/editor.tsx` | |

Editing shows the instant preview. Rays are traced 250 ms after the last change. Moving an object only updates its position in the ray tracer. Adding or deleting one rebuilds the scene, and waits for any shader compile to end, because rebuilding during one breaks the renderer.

## Limits

- 24 objects, a proposal until large scenes are timed.
- Objects stay inside the room.
- Stored data is checked field by field. Anything invalid is dropped, so an old or damaged save cannot break the page.

## Checks

- Tests: loading good, damaged and old data; limits; undo; every shape is closed and stands on the floor.
- By hand: every control with mouse and keyboard, at desktop and phone size, with and without WebGPU.
- Timing on Ju's Mac after publishing.
