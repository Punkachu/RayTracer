import {
  CircleGeometry,
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  IcosahedronGeometry,
  LinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RectAreaLight,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three/webgpu';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';
import type { LevelId } from './levels';

export const LAMP = { color: 0xfff1dc, intensity: 14, size: 2, position: new Vector3(0, 3.98, 0) };

const noise = new ImprovedNoise();

/** Layered noise, roughly -1 to 1. */
function fractalNoise(p: Vector3, frequency: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise.noise(p.x * frequency, p.y * frequency, p.z * frequency);
    frequency *= 2;
    amplitude /= 2;
  }
  return sum;
}

function rockGeometry(radius: number): BufferGeometry {
  const geometry = new SphereGeometry(radius, 192, 96);
  const position = geometry.attributes.position;
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).divideScalar(radius);
    const height = 1 + 0.55 * fractalNoise(p, 1.3, 6);
    position.setXYZ(i, p.x * radius * height, p.y * radius * height * 0.8, p.z * radius * height);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Colour is sampled on the sphere's surface, so the texture has no seam. */
function rockTexture(): DataTexture {
  const width = 512;
  const height = 256;
  const data = new Uint8Array(width * height * 4);
  const p = new Vector3();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x / width) * Math.PI * 2;
      const v = (1 - (y + 0.5) / height) * Math.PI;
      p.set(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v));
      const shade = 0.5 + 0.7 * fractalNoise(p, 4, 6);
      const i = (y * width + x) * 4;
      data[i] = 70 + 110 * shade;
      data[i + 1] = 62 + 98 * shade;
      data[i + 2] = 55 + 82 * shade;
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// The studio around the room: a soft glow that is brightest overhead.
export const HORIZON = new Color(0.21, 0.19, 0.17);
const OVERHEAD = 2.75; // times the horizon
// The share of light the floor reflects that makes it exactly as bright as the horizon, so no edge shows.
const FLOOR_REFLECTANCE = 1 / (1 + (OVERHEAD - 1) * (2 / 3));

function studioGlow(): DataTexture {
  const width = 16;
  const height = 128;
  const data = new Uint16Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const up = Math.max(0, Math.sin(((y + 0.5) / height - 0.5) * Math.PI));
    const glow = 1 + (OVERHEAD - 1) * up;
    const pixel = [HORIZON.r * glow, HORIZON.g * glow, HORIZON.b * glow, 1].map((v) => DataUtils.toHalfFloat(v));
    for (let x = 0; x < width; x++) data.set(pixel, (y * width + x) * 4);
  }
  const texture = new DataTexture(data, width, height);
  texture.type = HalfFloatType;
  texture.mapping = EquirectangularReflectionMapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const matte = (color: number) => new MeshStandardMaterial({ color, roughness: 1 });

export function createTestScene() {
  const scene = new Scene();
  scene.background = scene.environment = studioGlow();

  const add = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };

  const white = matte(0xd8d4cc);
  const studioFloor = matte(0xffffff);
  studioFloor.color.setScalar(FLOOR_REFLECTANCE);
  const ground = add(new CircleGeometry(60, 64), studioFloor, 0, -0.02, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.name = 'studio floor';

  const square = new PlaneGeometry(6, 6);
  const wall = new PlaneGeometry(6, 4);
  // Planes only show their inner face, so a wall never hides the room from a camera behind it.
  add(square, white, 0, 0, 0).rotation.x = -Math.PI / 2;
  add(square, white, 0, 4, 0).rotation.x = Math.PI / 2;
  add(wall, white, 0, 2, -3);
  add(wall, matte(0xb8322a), -3, 2, 0).rotation.y = Math.PI / 2;
  add(wall, matte(0x2f7d4a), 3, 2, 0).rotation.y = -Math.PI / 2;

  const light = new RectAreaLight(LAMP.color, LAMP.intensity, LAMP.size, LAMP.size);
  light.position.copy(LAMP.position);
  light.lookAt(0, 0, 0);
  scene.add(light);

  const rock = add(rockGeometry(0.85), matte(0x857868), -1.7, 0.6, -0.9);
  const chrome = add(new SphereGeometry(0.85, 128, 64), matte(0xa9adb3), 0.35, 0.85, -1.2);
  chrome.name = 'chrome';
  const glass = add(new IcosahedronGeometry(0.62, 0), matte(0x9cc4d4), 1.1, 0.5, 0.75);

  const rockTextured = new MeshStandardMaterial({ map: rockTexture(), roughness: 0.95 });
  const chromeMirror = new MeshStandardMaterial({ color: 0xe8eaec, metalness: 1, roughness: 0.03 });

  // Each level swaps in the materials it can show.
  const materials: Record<LevelId, [Material, Material, Material]> = {
    basic: [rock.material as Material, chrome.material as Material, glass.material as Material],
    realistic: [
      rockTextured,
      chromeMirror,
      new MeshStandardMaterial({ color: 0x9cc4d4, roughness: 0.15 }),
    ],
    physical: [
      rockTextured,
      chromeMirror,
      new MeshPhysicalMaterial({ roughness: 0, transmission: 1, thickness: 1, ior: 1.6, dispersion: 4 }),
    ],
  };

  return {
    scene,
    focus: glass.position,
    applyMaterials(level: LevelId) {
      [rock.material, chrome.material, glass.material] = materials[level];
    },
  };
}
