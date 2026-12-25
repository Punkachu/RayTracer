import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  TorusKnotGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three/webgpu';
import { fractalNoise } from './noise';

function rock(): BufferGeometry {
  const radius = 0.85;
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

/** Spins a closed outline, listed from the bottom centre up the outside, then down the inside. */
const spin = (outline: [number, number][]) =>
  new LatheGeometry(
    outline.map(([x, y]) => new Vector2(x, y)),
    96,
  );

const SHAPES = {
  ball: { name: 'Ball', make: () => new SphereGeometry(0.6, 128, 64) },
  cube: { name: 'Cube', make: () => new BoxGeometry(1, 1, 1) },
  gem: { name: 'Gem', make: () => new IcosahedronGeometry(0.62, 0) },
  cylinder: { name: 'Cylinder', make: () => new CylinderGeometry(0.45, 0.45, 1.1, 96) },
  cone: { name: 'Cone', make: () => new ConeGeometry(0.6, 1.2, 96) },
  ring: { name: 'Ring', make: () => new TorusGeometry(0.5, 0.18, 48, 128) },
  knot: { name: 'Knot', make: () => new TorusKnotGeometry(0.42, 0.13, 256, 32) },
  rock: { name: 'Rock', make: rock },
  column: {
    name: 'Column',
    make: () =>
      spin([
        [0, 0], [0.42, 0], [0.42, 0.12], [0.34, 0.16], [0.3, 0.24], [0.27, 1.1],
        [0.25, 1.9], [0.3, 1.98], [0.38, 2.06], [0.38, 2.18], [0, 2.18],
      ]),
  },
  vase: {
    name: 'Vase',
    make: () =>
      spin([
        [0, 0], [0.24, 0], [0.3, 0.06], [0.42, 0.25], [0.48, 0.45], [0.44, 0.68], [0.3, 0.88], [0.19, 1.02],
        [0.18, 1.12], [0.26, 1.26], [0.22, 1.26], [0.14, 1.12], [0.15, 1.02], [0.26, 0.86], [0.39, 0.67],
        [0.43, 0.45], [0.37, 0.27], [0.25, 0.1], [0, 0.06],
      ]),
  },
  bowl: {
    name: 'Bowl',
    make: () =>
      spin([
        [0, 0], [0.26, 0], [0.28, 0.06], [0.48, 0.16], [0.63, 0.32], [0.7, 0.52], [0.65, 0.52], [0.58, 0.34],
        [0.45, 0.21], [0.25, 0.12], [0, 0.1],
      ]),
  },
  goblet: {
    name: 'Goblet',
    make: () =>
      spin([
        [0, 0], [0.34, 0], [0.34, 0.03], [0.1, 0.07], [0.05, 0.14], [0.05, 0.5], [0.12, 0.58], [0.3, 0.7],
        [0.38, 0.9], [0.36, 1.2], [0.33, 1.2], [0.345, 0.9], [0.27, 0.74], [0.1, 0.64], [0, 0.62],
      ]),
  },
} as const;

export type ShapeId = keyof typeof SHAPES;

export const SHAPE_IDS = Object.keys(SHAPES) as ShapeId[];

export const shapeName = (id: ShapeId) => SHAPES[id].name;

interface Shape {
  geometry: BufferGeometry;
  /** Furthest distance from the shape's upright axis. */
  radius: number;
  height: number;
}

const built = new Map<ShapeId, Shape>();

/** Every shape stands on y = 0, centred. All objects of one shape share it. */
export function shape(id: ShapeId): Shape {
  let result = built.get(id);
  if (!result) {
    const geometry = SHAPES[id].make();
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    geometry.translate(0, -min.y, 0);
    const { position } = geometry.attributes;
    let radius = 0;
    for (let i = 0; i < position.count; i++) radius = Math.max(radius, Math.hypot(position.getX(i), position.getZ(i)));
    result = { geometry, radius, height: max.y - min.y };
    built.set(id, result);
  }
  return result;
}
