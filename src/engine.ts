import {
  ACESFilmicToneMapping,
  Box3,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  WebGPURenderer,
  type PerspectiveCamera,
} from 'three/webgpu';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { LEVELS, type Level } from './levels';
import { createPreview } from './preview';
import type { Project } from './project';
import { createStage, type Changes, type Stage } from './stage';

// Fixed, so timings from different devices can be compared.
const WIDTH = 1280;
const HEIGHT = 720;

// Tracing waits for this pause after the last change: a scroll or a slider has no clear end.
const SETTLE_MS = 250;

// A press that moves less than this is a click.
const CLICK_PIXELS = 4;

export const INITIAL_LEVEL = LEVELS[1];

export interface Status {
  mode: 'starting' | 'previewing' | 'tracing' | 'preview' | 'failed';
  stage: 'loading' | 'building' | 'compiling' | 'rendering' | 'denoising' | 'finished';
  /** The view or the scene is changing, so tracing waits. */
  moving: boolean;
  /** Why there is no ray tracing, or why it stopped. */
  notice: string | null;
  samples: number;
  firstImageMs: number | null;
  finishedMs: number | null;
  gpu: string;
}

export const INITIAL_STATUS: Status = {
  mode: 'starting',
  stage: 'loading',
  moving: false,
  notice: null,
  samples: 0,
  firstImageMs: null,
  finishedMs: null,
  gpu: '',
};

type Report = (change: Partial<Status>) => void;

export interface Engine {
  setProject(project: Project): void;
  setLevel(level: Level): void;
  select(id: string | null): void;
}

export interface Options {
  canvas: HTMLCanvasElement;
  /** Placed around the selected object. */
  marker: HTMLElement;
  project: Project;
  report: Report;
  onSelect(id: string | null): void;
  /** `drag` numbers the drag, so all its steps can be undone together. */
  onDrag(id: string, x: number, z: number, drag: number): void;
}

async function createRenderer(canvas: HTMLCanvasElement, forceWebGL: boolean) {
  const renderer = new WebGPURenderer({
    canvas,
    antialias: forceWebGL,
    forceWebGL,
    // The path tracer reads GPU timings to keep each frame short.
    trackTimestamp: !forceWebGL,
  });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setSize(WIDTH, HEIGHT, false);
  await renderer.init();
  return renderer;
}

function createView(canvas: HTMLCanvasElement) {
  const camera = new PhysicalCamera(40, WIDTH / HEIGHT, 0.1, 50);
  camera.position.set(0, 1.9, 7.2);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.4, 0);
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 9;
  controls.maxPolarAngle = Math.PI / 2; // stay above the floor
  controls.update();
  return { camera, controls };
}

/** Where the image sits in the canvas, which crops it to fill its box (`object-fit: cover`). */
function imageBox(canvas: HTMLCanvasElement) {
  const box = canvas.getBoundingClientRect();
  const scale = Math.max(box.width / WIDTH, box.height / HEIGHT);
  const [x, y] = getComputedStyle(canvas).objectPosition.split(' ').map((part) => parseFloat(part) / 100);
  const width = WIDTH * scale;
  const height = HEIGHT * scale;
  return { box, width, height, left: (box.width - width) * x, top: (box.height - height) * y };
}

/** Selecting, dragging along the floor, and the marker around the selected object. */
function createPointer(
  { canvas, marker, onSelect, onDrag }: Options,
  { meshes }: Stage,
  camera: PerspectiveCamera,
  isHeld: (held: boolean) => void,
) {
  const raycaster = new Raycaster();
  const floor = new Plane();
  const point = new Vector3();
  let selected: string | null = null;
  let press: { x: number; y: number; id: string | null; grip: Vector3 | null; moved: boolean } | null = null;
  let drags = 0;

  const aim = (event: PointerEvent) => {
    const { box, width, height, left, top } = imageBox(canvas);
    const x = ((event.clientX - box.left - left) / width) * 2 - 1;
    const y = 1 - ((event.clientY - box.top - top) / height) * 2;
    camera.updateMatrixWorld();
    raycaster.setFromCamera(new Vector2(x, y), camera);
  };

  const placeMarker = () => {
    const mesh = meshes().find(({ name }) => name === selected);
    marker.hidden = !mesh;
    if (!mesh) return;
    const { min, max } = new Box3().setFromObject(mesh);
    const { width, height, left, top } = imageBox(canvas);
    camera.updateMatrixWorld();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let corner = 0; corner < 8; corner++) {
      point.set(corner & 1 ? max.x : min.x, corner & 2 ? max.y : min.y, corner & 4 ? max.z : min.z).project(camera);
      const x = left + ((point.x + 1) / 2) * width;
      const y = top + ((1 - point.y) / 2) * height;
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    marker.style.transform = `translate(${x0}px, ${y0}px)`;
    marker.style.width = `${x1 - x0}px`;
    marker.style.height = `${y1 - y0}px`;
  };

  // Capturing, so a press on an object is handled before the camera controls see it.
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      aim(event);
      const hit = raycaster.intersectObjects(meshes(), false)[0];
      press = { x: event.clientX, y: event.clientY, id: hit?.object.name ?? null, grip: null, moved: false };
      if (!hit) return;
      event.stopImmediatePropagation();
      canvas.setPointerCapture(event.pointerId);
      // Drag on the level plane through the touched point, so the object stays under the pointer.
      floor.set(new Vector3(0, 1, 0), -hit.point.y);
      press.grip = hit.object.position.clone().sub(hit.point);
      drags++;
      isHeld(true);
      onSelect(press.id);
    },
    { capture: true },
  );
  canvas.addEventListener('pointermove', (event) => {
    if (!press || !event.isPrimary) return;
    press.moved ||= Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK_PIXELS;
    if (!press.moved || !press.grip) return;
    aim(event);
    if (raycaster.ray.intersectPlane(floor, point)) {
      point.add(press.grip);
      onDrag(press.id!, point.x, point.z, drags);
    }
  });
  const release = (event: PointerEvent) => {
    if (!press || !event.isPrimary) return;
    if (press.grip) isHeld(false);
    else if (!press.moved && event.type === 'pointerup') onSelect(null);
    press = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  new ResizeObserver(placeMarker).observe(canvas);

  return {
    placeMarker,
    select(id: string | null) {
      selected = id;
      placeMarker();
    },
  };
}

/** Traces the stage's rays into the canvas. */
async function createTracer(
  { report }: Options,
  renderer: WebGPURenderer,
  adapter: GPUAdapter,
  stage: Stage,
  camera: PhysicalCamera,
) {
  const { WebGPUPathTracer } = await import('three-gpu-pathtracer/webgpu');
  const pathTracer = new WebGPUPathTracer(renderer);
  const { vendor, architecture, description } = adapter.info;
  report({ gpu: description || [vendor, architecture].filter(Boolean).join(' ') || 'Unknown' });

  // The first run counts from navigation, so it includes the download.
  let startedAt = 0;
  let hasFirstImage = false;
  let paused = false;
  let building = false;
  let hasScene = false;
  let pending: Changes = { objects: true, transforms: false, materials: false, lamp: false };
  // Until the first traced image, the canvas keeps what it shows.
  pathTracer.renderToCanvas = false;

  pathTracer.addEventListener('progress', ({ stage, samples }) => {
    if (paused || pending.objects) return; // a late reading of the image from before the change
    const change: Partial<Status> = { stage };
    if (samples) {
      change.samples = Math.floor(samples.avg);
      if (!hasFirstImage && samples.min >= 1) {
        hasFirstImage = true;
        pathTracer.renderToCanvas = true;
        change.firstImageMs = performance.now() - startedAt;
      }
    }
    report(change);
  });
  pathTracer.addEventListener('complete', () => {
    if (pending.objects) return;
    report({ stage: 'finished', samples: pathTracer.maxSamples, finishedMs: performance.now() - startedAt });
  });

  const aim = () => {
    camera.updateMatrixWorld();
    const focus = stage.centerOf('glass') ?? new Vector3(0, 1, 0);
    // The lens needs something in front of it to focus on.
    camera.focusDistance = Math.max(0.5, -focus.applyMatrix4(camera.matrixWorldInverse).z);
  };

  const restart = () => {
    startedAt = performance.now();
    hasFirstImage = false;
    pathTracer.renderToCanvas = false;
    report({ samples: 0, firstImageMs: null, finishedMs: null, stage: pending.objects ? 'building' : 'rendering' });
  };

  const build = async () => {
    building = true;
    pending = { objects: false, transforms: false, materials: false, lamp: false };
    try {
      aim();
      await pathTracer.setScene(stage.scene, camera);
      hasScene = true;
      report({ mode: 'tracing' });
      // The camera may have moved while the scene was built.
      aim();
      pathTracer.updateCamera();
    } catch (error) {
      console.error(error);
      renderer.setAnimationLoop(null);
      report({ mode: 'failed', notice: 'The scene could not be ray traced. Reload the page to try again.' });
    }
    building = false;
  };

  return {
    setLevel(level: Level) {
      camera.bokehSize = level.bokehSize;
      pathTracer.maxBounces = level.maxBounces;
      pathTracer.maxSamples = level.maxSamples;
    },
    change(changes: Changes) {
      pending.objects ||= changes.objects;
      pending.transforms ||= changes.transforms;
      pending.materials ||= changes.materials;
      pending.lamp ||= changes.lamp;
    },
    pause() {
      paused = true;
    },
    /** Starts a new image of the scene as it is now. */
    resume() {
      paused = false;
      restart();
      if (!hasScene || building || pending.objects) return; // `frame` or `build` picks these up
      if (pending.materials) pathTracer.updateMaterials();
      if (pending.transforms) pathTracer.updateTransforms();
      if (pending.lamp) pathTracer.updateLights();
      pending = { objects: false, transforms: false, materials: false, lamp: false };
      aim();
      pathTracer.updateCamera();
    },
    frame() {
      if (paused || building) return;
      // Replacing the scene while shaders compile breaks the path tracer, so let them finish first.
      if (pending.objects && !(hasScene && pathTracer.compiling)) void build();
      else if (!pending.objects && (pending.materials || pending.transforms || pending.lamp)) this.resume();
      else pathTracer.renderSample();
    },
  };
}

/** Draws the project into the canvas. Resolves once the first preview shows; null when nothing can be drawn. */
export async function startEngine(options: Options): Promise<Engine | null> {
  const { canvas, report } = options;
  try {
    const adapter = (await navigator.gpu?.requestAdapter()) ?? null;
    const renderer = await createRenderer(canvas, !adapter);
    const stage = createStage();
    const { camera, controls } = createView(canvas);
    const preview = createPreview(renderer, stage);

    let project = options.project;
    // Without traced rays, chrome and glass do not look right, so they stay flat.
    let level: Level = adapter ? INITIAL_LEVEL : LEVELS[0];
    let tracer: Awaited<ReturnType<typeof createTracer>> | null = null;
    let moving = false;
    let held = false;
    let needsPreview = true;
    let needsReflection = false;
    let settle = 0;

    const waitForStill = () => {
      clearTimeout(settle);
      if (held || !moving) return;
      settle = window.setTimeout(() => {
        moving = false;
        report({ moving: false });
        if (needsReflection) preview.reflect();
        needsReflection = false;
        needsPreview = !tracer;
        tracer?.resume();
      }, SETTLE_MS);
    };
    const move = () => {
      needsPreview = true;
      if (!moving) {
        moving = true;
        tracer?.pause();
        report({ moving: true, samples: 0, firstImageMs: null, finishedMs: null });
      }
      waitForStill();
    };
    const hold = (value: boolean) => {
      held = value;
      waitForStill();
    };

    controls.addEventListener('start', () => hold(true));
    controls.addEventListener('end', () => hold(false));
    controls.addEventListener('change', move);
    const pointer = createPointer(options, stage, camera, hold);

    stage.apply(project, level.id);
    preview.reflect();
    renderer.setAnimationLoop(() => {
      if (needsPreview) {
        needsPreview = false;
        preview.draw(camera);
        pointer.placeMarker();
      } else if (!moving) tracer?.frame();
    });

    if (adapter) {
      report({ mode: 'previewing' });
      // Not renderer.onDeviceLost: three.js skips it when the browser's graphics process crashes.
      const { device } = renderer.backend as unknown as { device: GPUDevice };
      void device.lost.then(() => {
        renderer.setAnimationLoop(null);
        report({ mode: 'failed', notice: 'The graphics device stopped responding. Reload the page to try again.' });
      });
      createTracer(options, renderer, adapter, stage, camera).then(
        (created) => {
          tracer = created;
          tracer.setLevel(level);
          if (moving) tracer.pause();
        },
        (error) => {
          console.error(error);
          report({ mode: 'failed', notice: 'The ray tracer could not be loaded. Reload the page to try again.' });
        },
      );
    } else {
      report({
        mode: 'preview',
        notice:
          'This browser or device does not offer WebGPU, which ray tracing needs here. You can build a scene, but you are seeing a simpler preview without ray tracing.',
      });
    }

    return {
      setProject(next) {
        if (next === project) return;
        project = next;
        const changes = stage.apply(project, level.id);
        tracer?.change(changes);
        needsReflection = true;
        move();
      },
      setLevel(next) {
        level = next;
        tracer?.change(stage.apply(project, level.id));
        tracer?.setLevel(level);
        if (!moving) tracer?.resume();
      },
      select: pointer.select,
    };
  } catch (error) {
    console.error(error);
    report({
      mode: 'failed',
      notice: 'The scene could not be drawn on this device. Try a current version of Chrome, Edge or Safari.',
    });
    return null;
  }
}
