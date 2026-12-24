import { ACESFilmicToneMapping, HemisphereLight, WebGPURenderer } from 'three/webgpu';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { LEVELS, type Level } from './levels';
import { createTestScene } from './scene';

// Fixed, so timings from different devices can be compared.
const WIDTH = 1280;
const HEIGHT = 720;

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = element<HTMLCanvasElement>('view');
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

function showNotice(message: string) {
  element('notice').textContent = message;
  element('notice').hidden = false;
}

function reportFailure(error: unknown) {
  console.error(error);
  showNotice('The scene could not be drawn on this device. Try a current version of Chrome, Edge or Safari.');
}

const { scene, focus, applyMaterials } = createTestScene();
const camera = new PhysicalCamera(40, WIDTH / HEIGHT, 0.1, 50);
camera.position.set(0, 1.9, 7.2);

function createControls() {
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.4, 0);
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 9;
  controls.update();
  return controls;
}

async function createRenderer(forceWebGL: boolean) {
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

/** Ordinary rendering for browsers that cannot trace rays. */
async function startPreview(reason: string) {
  showNotice(`${reason} This is a simpler preview without ray tracing.`);
  element('description').textContent = '';
  const [{ RectAreaLightNode }, { RectAreaLightTexturesLib }] = await Promise.all([
    import('three/webgpu'),
    import('three/examples/jsm/lights/RectAreaLightTexturesLib.js'),
  ]);
  RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
  scene.add(new HemisphereLight(0xffffff, 0x8a8078, 1.2)); // stands in for bounced light
  applyMaterials('basic'); // chrome and glass need traced rays to look right
  const renderer = await createRenderer(true);
  const draw = () => renderer.render(scene, camera);
  createControls().addEventListener('change', draw);
  draw();
}

async function startPathTracer(adapter: GPUAdapter) {
  const { WebGPUPathTracer } = await import('three-gpu-pathtracer/webgpu');
  const renderer = await createRenderer(false);
  // Not renderer.onDeviceLost: three.js skips it when the browser's graphics process crashes.
  const { device } = renderer.backend as unknown as { device: GPUDevice };
  void device.lost.then(() => {
    renderer.setAnimationLoop(null);
    element('stage').textContent = 'Stopped';
    showNotice('The graphics device stopped responding. Reload the page to try again.');
  });

  const pathTracer = new WebGPUPathTracer(renderer);
  const { vendor, architecture, description } = adapter.info;
  element('gpu').textContent = description || [vendor, architecture].filter(Boolean).join(' ') || 'Unknown';
  element('stats').hidden = false;

  // The first run counts from navigation, so it includes the download.
  let startedAt = 0;
  let firstImageAt: number | null = null;

  const restartTimer = () => {
    startedAt = performance.now();
    firstImageAt = null;
    element('stage').textContent = 'Starting';
    element('first').textContent = '–';
    element('finished').textContent = '–';
    element('samples').textContent = '–';
  };

  pathTracer.addEventListener('progress', ({ stage, samples }) => {
    element('stage').textContent = stage[0].toUpperCase() + stage.slice(1);
    if (!samples) return;
    element('samples').textContent = `${Math.floor(samples.avg)} of ${pathTracer.maxSamples}`;
    if (firstImageAt === null && samples.min >= 1) {
      firstImageAt = performance.now();
      element('first').textContent = seconds(firstImageAt - startedAt);
    }
  });
  pathTracer.addEventListener('complete', () => {
    element('stage').textContent = 'Finished';
    element('finished').textContent = seconds(performance.now() - startedAt);
  });

  const markSelected = (level: Level) => {
    for (const button of element('levels').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.level === level.id));
    }
    element('description').textContent = level.description;
  };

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

  const controls = createControls();
  applyLevel(LEVELS[1]);
  await pathTracer.setScene(scene, camera);

  for (const level of LEVELS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.level = level.id;
    button.textContent = level.name;
    button.addEventListener('click', () => {
      restartTimer();
      markSelected(level);
      applyLevel(level);
      // Not setScene: replacing the scene while shaders compile breaks the path tracer.
      pathTracer.updateMaterials();
      pathTracer.updateCamera();
    });
    element('levels').append(button);
  }
  markSelected(LEVELS[1]);

  controls.addEventListener('change', () => {
    focusOnGlass();
    pathTracer.updateCamera();
    restartTimer();
  });

  renderer.setAnimationLoop(() => pathTracer.renderSample());
}

try {
  const adapter = await navigator.gpu?.requestAdapter();
  if (adapter) await startPathTracer(adapter);
  else await startPreview('This browser or device does not offer WebGPU, which ray tracing needs here.');
} catch (error) {
  reportFailure(error);
}
