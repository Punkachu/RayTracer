import {
  CircleGeometry,
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RectAreaLight,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
} from 'three/webgpu';
import type { LevelId } from './levels';
import { shape } from './library';
import { fractalNoise } from './noise';
import { ROOM, type Item, type MaterialId, type Project } from './project';

const LAMP = { intensity: 14, size: 2, height: 3.98 };

/** Average brightness of the rock texture, so flat rock is about as bright as textured rock. */
const ROCK_AVERAGE = 0.45;

/** Colour is sampled on a sphere's surface, so the texture has no seam on round shapes. */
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
      const shade = Math.min(1, Math.max(0, 0.5 + 0.7 * fractalNoise(p, 4, 6)));
      data.fill(100 + 155 * shade, (y * width + x) * 4, (y * width + x) * 4 + 3);
      data[(y * width + x) * 4 + 3] = 255;
    }
  }
  const texture = new DataTexture(data, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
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

const WHITE = new Color(1, 1, 1);
let sharedRock: DataTexture | undefined;

/** Each level shows as much of the material as its light can carry. */
export function createMaterial(id: MaterialId, color: string, level: LevelId): MeshStandardMaterial {
  const tint = new Color(color);
  if (id === 'matte') return new MeshStandardMaterial({ color: tint, roughness: 1 });
  if (id === 'rock') {
    if (level === 'basic') return new MeshStandardMaterial({ color: tint.multiplyScalar(ROCK_AVERAGE), roughness: 1 });
    return new MeshStandardMaterial({ color: tint, map: (sharedRock ??= rockTexture()), roughness: 0.95 });
  }
  if (id === 'chrome') {
    if (level === 'basic') return new MeshStandardMaterial({ color: tint.multiplyScalar(0.5), roughness: 1 });
    return new MeshStandardMaterial({ color: tint, metalness: 1, roughness: 0.03 });
  }
  if (level === 'basic') return new MeshStandardMaterial({ color: tint, roughness: 1 });
  if (level === 'realistic') return new MeshStandardMaterial({ color: tint, roughness: 0.15 });
  // Light is tinted on the way in and again on the way out, so the glass starts paler than its colour.
  const pale = tint.lerp(WHITE, 0.6);
  return new MeshPhysicalMaterial({ color: pale, roughness: 0, transmission: 1, thickness: 1, ior: 1.6, dispersion: 4 });
}

/** What the ray tracer has to read again. */
export interface Changes {
  objects: boolean;
  transforms: boolean;
  materials: boolean;
  lamp: boolean;
}

export type Stage = ReturnType<typeof createStage>;

export function createStage() {
  const scene = new Scene();
  scene.background = scene.environment = studioGlow();

  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };

  const studioFloor = matte(0xffffff);
  studioFloor.color.setScalar(FLOOR_REFLECTANCE);
  const floor: Mesh = add(new CircleGeometry(60, 64), studioFloor, 0, -0.02, 0);
  floor.rotation.x = -Math.PI / 2;

  const { width, height } = ROOM;
  const white = matte(0xd8d4cc);
  const square = new PlaneGeometry(width, width);
  const wall = new PlaneGeometry(width, height);
  // Planes only show their inner face, so a wall never hides the room from a camera behind it.
  add(square, white, 0, 0, 0).rotation.x = -Math.PI / 2;
  add(square, white, 0, height, 0).rotation.x = Math.PI / 2;
  add(wall, white, 0, height / 2, -width / 2);
  add(wall, matte(0xb8322a), -width / 2, height / 2, 0).rotation.y = Math.PI / 2;
  add(wall, matte(0x2f7d4a), width / 2, height / 2, 0).rotation.y = -Math.PI / 2;

  const lamp = new RectAreaLight(0xffffff, LAMP.intensity, LAMP.size, LAMP.size);
  lamp.position.set(0, LAMP.height, 0);
  lamp.lookAt(0, 0, 0);
  scene.add(lamp);

  const objects = new Map<string, { item: Item; level: LevelId; mesh: Mesh<BufferGeometry, MeshStandardMaterial> }>();

  /** Makes the scene match the project, touching only what differs. */
  function apply(project: Project, level: LevelId): Changes {
    const changes: Changes = { objects: false, transforms: false, materials: false, lamp: false };

    const kept = new Set(project.items.map((item) => item.id));
    for (const [id, { mesh }] of objects) {
      if (kept.has(id)) continue;
      scene.remove(mesh);
      mesh.material.dispose();
      objects.delete(id);
      changes.objects = true;
    }

    for (const item of project.items) {
      const current = objects.get(item.id);
      if (current && current.item === item && current.level === level) continue;
      let mesh = current?.mesh;
      if (!mesh) {
        mesh = new Mesh(shape(item.shape).geometry, createMaterial(item.material, item.color, level));
        mesh.name = item.id;
        scene.add(mesh);
        changes.objects = true;
      } else if (
        current!.level !== level ||
        current!.item.material !== item.material ||
        current!.item.color !== item.color
      ) {
        mesh.material.dispose();
        mesh.material = createMaterial(item.material, item.color, level);
        changes.materials = true;
      }
      mesh.position.set(item.x, item.lift, item.z);
      mesh.rotation.y = (item.turn * Math.PI) / 180;
      mesh.scale.setScalar(item.size);
      mesh.updateMatrixWorld();
      changes.transforms = true;
      objects.set(item.id, { item, level, mesh });
    }

    const color = new Color(project.lamp.color);
    const intensity = LAMP.intensity * project.lamp.brightness;
    if (!lamp.color.equals(color) || lamp.intensity !== intensity) {
      lamp.color.copy(color);
      lamp.intensity = intensity;
      changes.lamp = true;
    }
    return changes;
  }

  /** The middle of the first object made of the material. */
  function centerOf(material: MaterialId): Vector3 | null {
    for (const { item } of objects.values()) {
      if (item.material === material) {
        return new Vector3(item.x, item.lift + (shape(item.shape).height * item.size) / 2, item.z);
      }
    }
    return null;
  }

  return { scene, floor, lamp, apply, centerOf, meshes: () => [...objects.values()].map(({ mesh }) => mesh) };
}
