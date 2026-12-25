import { shape, SHAPE_IDS, type ShapeId } from './library';

export const ROOM = { width: 6, height: 4 };
export const MAX_ITEMS = 24;
export const SIZE = { min: 0.3, max: 2 };
export const BRIGHTNESS = { min: 0.1, max: 2 };

export const MATERIALS = {
  matte: { name: 'Matte', color: '#d8d4cc' },
  rock: { name: 'Rock', color: '#c2b29c' },
  chrome: { name: 'Chrome', color: '#e8eaec' },
  glass: { name: 'Glass', color: '#9cc4d4' },
} as const;

export type MaterialId = keyof typeof MATERIALS;

export interface Item {
  id: string;
  shape: ShapeId;
  material: MaterialId;
  /** #rrggbb */
  color: string;
  x: number;
  z: number;
  /** Height above the floor. */
  lift: number;
  /** Degrees around the upright axis. */
  turn: number;
  size: number;
}

/** Plain data, so it can be stored anywhere. Raise the version when old data needs converting. */
export interface Project {
  version: 1;
  items: Item[];
  lamp: { color: string; brightness: number };
  /** `blur` runs from 0 (all sharp) to 1. `focus` is the item that stays sharp; null is the middle of the room. */
  lens: { blur: number; focus: string | null };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The largest size at which the shape still fits in the room. */
export function maxSize(id: ShapeId) {
  const { radius, height } = shape(id);
  return Math.min(SIZE.max, ROOM.height / height, ROOM.width / 2 / radius);
}

/** How far the item can go from the middle of the room, and up. */
export function reach(item: Item) {
  const { radius, height } = shape(item.shape);
  return {
    side: Math.max(0, ROOM.width / 2 - radius * item.size),
    lift: Math.max(0, ROOM.height - height * item.size),
  };
}

export function keepInRoom(item: Item): Item {
  const sized = { ...item, size: clamp(item.size, SIZE.min, maxSize(item.shape)) };
  const { side, lift } = reach(sized);
  return {
    ...sized,
    x: clamp(item.x, -side, side),
    z: clamp(item.z, -side, side),
    lift: clamp(item.lift, 0, lift),
    turn: ((item.turn % 360) + 360) % 360,
  };
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** Puts the item in the emptiest spot on the floor, preferring the front. */
function placeFreely(item: Item, others: readonly Item[]): Item {
  const { side } = reach(item);
  let best = item;
  let bestGap = -Infinity;
  for (let row = 0; row <= 4; row++) {
    for (let column = 0; column <= 6; column++) {
      const x = side * (column / 3 - 1);
      const z = side * (1 - row / 2);
      const gaps = others.map((o) => Math.hypot(o.x - x, o.z - z) - shape(o.shape).radius * o.size);
      // Enough room is enough: past that, nearer the middle is better.
      const gap = Math.min(shape(item.shape).radius * item.size + 0.15, ...gaps) - 0.02 * Math.hypot(x, z - 1);
      if (gap > bestGap) {
        bestGap = gap;
        best = { ...item, x, z };
      }
    }
  }
  return best;
}

export function createItem(id: ShapeId, others: readonly Item[]): Item {
  const material = id === 'rock' ? 'rock' : 'matte';
  const { color } = MATERIALS[material];
  return placeFreely({ id: newId(), shape: id, material, color, x: 0, z: 0, lift: 0, turn: 0, size: 1 }, others);
}

export const copyItem = (item: Item, others: readonly Item[]) => placeFreely({ ...item, id: newId() }, others);

export const DEFAULT_PROJECT: Project = {
  version: 1,
  items: [
    { id: 'rock', shape: 'rock', material: 'rock', color: MATERIALS.rock.color, x: -1.7, z: -0.9, lift: 0, turn: 0, size: 1 },
    { id: 'ball', shape: 'ball', material: 'chrome', color: MATERIALS.chrome.color, x: 0.35, z: -1.2, lift: 0, turn: 0, size: 1.4 },
    { id: 'gem', shape: 'gem', material: 'glass', color: MATERIALS.glass.color, x: 1.1, z: 0.75, lift: 0, turn: 0, size: 1 },
  ],
  lamp: { color: '#fff1dc', brightness: 1 },
  lens: { blur: 0, focus: null },
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function parseItem(value: unknown): Item | null {
  if (!isRecord(value)) return null;
  const { id, shape, material, color, x, z, lift, turn, size } = value;
  if (typeof id !== 'string' || !id || id.length > 40) return null;
  if (!SHAPE_IDS.includes(shape as ShapeId) || !Object.hasOwn(MATERIALS, material as string) || !isColor(color)) return null;
  if (!isNumber(x) || !isNumber(z) || !isNumber(lift) || !isNumber(turn) || !isNumber(size)) return null;
  return keepInRoom({ id, shape: shape as ShapeId, material: material as MaterialId, color, x, z, lift, turn, size });
}

/** Reads stored data, which may be old or damaged. Drops items it cannot read; null if it is not a project. */
export function parseProject(value: unknown): Project | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.items)) return null;
  const items = new Map<string, Item>();
  for (const candidate of value.items) {
    const item = parseItem(candidate);
    if (item && !items.has(item.id) && items.size < MAX_ITEMS) items.set(item.id, item);
  }
  const lamp = isRecord(value.lamp) ? value.lamp : {};
  const lens = isRecord(value.lens) ? value.lens : {}; // missing from scenes saved before the lens could blur
  return {
    version: 1,
    items: [...items.values()],
    lamp: {
      color: isColor(lamp.color) ? lamp.color : DEFAULT_PROJECT.lamp.color,
      brightness: isNumber(lamp.brightness)
        ? clamp(lamp.brightness, BRIGHTNESS.min, BRIGHTNESS.max)
        : DEFAULT_PROJECT.lamp.brightness,
    },
    lens: {
      blur: isNumber(lens.blur) ? clamp(lens.blur, 0, 1) : 0,
      focus: typeof lens.focus === 'string' && items.has(lens.focus) ? lens.focus : null,
    },
  };
}
