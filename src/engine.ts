import { ACESFilmicToneMapping, HemisphereLight, WebGPURenderer } from 'three/webgpu';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { LEVELS, type Level } from './levels';
import { createTestScene } from './scene';

// Fixed, so timings from different devices can be compared.
const WIDTH = 1280;
const HEIGHT = 720;

export interface Status {
  mode: 'starting' | 'tracing' | 'preview' | 'failed';
  stage: 'loading' | 'building' | 'compiling' | 'rendering' | 'denoising' | 'finished';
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
  notice: null,
  samples: 0,
  firstImageMs: null,
  finishedMs: null,
  gpu: '',
};

type Report = (change: Partial<Status>) => void;
export type SelectLevel = (level: Level) => void;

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
  controls.update();
  return { camera, controls };
}

/** Ordinary rendering for browsers that cannot trace rays. */
async function startPreview(canvas: HTMLCanvasElement, report: Report) {
  const [{ RectAreaLightNode }, { RectAreaLightTexturesLib }] = await Promise.all([
    import('three/webgpu'),
    import('three/examples/jsm/lights/RectAreaLightTexturesLib.js'),
  ]);
  RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
  const { scene, applyMaterials } = createTestScene();
  scene.add(new HemisphereLight(0xffffff, 0x8a8078, 1.2)); // stands in for bounced light
  applyMaterials('basic'); // chrome and glass need traced rays to look right
  const renderer = await createRenderer(canvas, true);
  const { camera, controls } = createView(canvas);
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener('change', draw);
  draw();
  report({
    mode: 'preview',
    notice:
      'This browser or device does not offer WebGPU, which ray tracing needs here. You are seeing a simpler preview without ray tracing.',
  });
}

async function startPathTracer(
  canvas: HTMLCanvasElement,
  adapter: GPUAdapter,
  initialLevel: Level,
  report: Report,
): Promise<SelectLevel> {
  const { WebGPUPathTracer } = await import('three-gpu-pathtracer/webgpu');
  const renderer = await createRenderer(canvas, false);
  // Not renderer.onDeviceLost: three.js skips it when the browser's graphics process crashes.
  const { device } = renderer.backend as unknown as { device: GPUDevice };
  void device.lost.then(() => {
    renderer.setAnimationLoop(null);
    report({ mode: 'failed', notice: 'The graphics device stopped responding. Reload the page to try again.' });
  });

  const { scene, focus, applyMaterials } = createTestScene();
  const { camera, controls } = createView(canvas);
  const pathTracer = new WebGPUPathTracer(renderer);
  const { vendor, architecture, description } = adapter.info;
  report({ gpu: description || [vendor, architecture].filter(Boolean).join(' ') || 'Unknown' });

  // The first run counts from navigation, so it includes the download.
  let startedAt = 0;
  let hasFirstImage = false;

  const restart = () => {
    startedAt = performance.now();
    hasFirstImage = false;
    report({ samples: 0, firstImageMs: null, finishedMs: null, stage: 'rendering' });
  };

  pathTracer.addEventListener('progress', ({ stage, samples }) => {
    const change: Partial<Status> = { stage };
    if (samples) {
      change.samples = Math.floor(samples.avg);
      if (!hasFirstImage && samples.min >= 1) {
        hasFirstImage = true;
        change.firstImageMs = performance.now() - startedAt;
      }
    }
    report(change);
  });
  pathTracer.addEventListener('complete', () => {
    report({ stage: 'finished', samples: pathTracer.maxSamples, finishedMs: performance.now() - startedAt });
  });

  const focusOnGlass = () => {
    camera.updateMatrixWorld();
    camera.focusDistance = -focus.clone().applyMatrix4(camera.matrixWorldInverse).z;
  };

  const applyLevel = (level: Level) => {
    applyMaterials(level.id);
    camera.bokehSize = level.bokehSize;
    focusOnGlass();
    pathTracer.maxBounces = level.maxBounces;
    pathTracer.maxSamples = level.maxSamples;
  };

  applyLevel(initialLevel);
  await pathTracer.setScene(scene, camera);

  controls.addEventListener('change', () => {
    focusOnGlass();
    pathTracer.updateCamera();
    restart();
  });

  renderer.setAnimationLoop(() => pathTracer.renderSample());
  report({ mode: 'tracing' });

  return (level) => {
    applyLevel(level);
    // Not setScene: replacing the scene while shaders compile breaks the path tracer.
    pathTracer.updateMaterials();
    pathTracer.updateCamera();
    restart();
  };
}

/** Draws into the canvas. Resolves to a level switch, or null when rays cannot be traced. */
export async function startEngine(canvas: HTMLCanvasElement, report: Report): Promise<SelectLevel | null> {
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    if (adapter) return await startPathTracer(canvas, adapter, INITIAL_LEVEL, report);
    await startPreview(canvas, report);
  } catch (error) {
    console.error(error);
    report({
      mode: 'failed',
      notice: 'The scene could not be drawn on this device. Try a current version of Chrome, Edge or Safari.',
    });
  }
  return null;
}

export const INITIAL_LEVEL = LEVELS[1];
