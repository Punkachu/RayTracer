import { expect, test } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { shape, SHAPE_IDS } from './library';
import { copyItem, createItem, DEFAULT_PROJECT, keepInRoom, MAX_ITEMS, parseProject, reach, type Item } from './project';
import { createStage } from './stage';
import { change, redo, undo, type History } from './use-project';

const roundTrip = (value: unknown) => parseProject(JSON.parse(JSON.stringify(value)));

test('a saved project reopens identically', () => {
  const items: Item[] = [];
  for (const id of SHAPE_IDS) items.push(createItem(id, items));
  items.push(copyItem({ ...items[0], material: 'glass', color: '#123456', lift: 1, turn: 90, size: 0.5 }, items));
  const project = { ...DEFAULT_PROJECT, items, lamp: { color: '#ff0000', brightness: 0.5 }, lens: { blur: 0.4, focus: items[1].id } };
  expect(roundTrip(project)).toEqual(project);
  expect(roundTrip(DEFAULT_PROJECT)).toEqual(DEFAULT_PROJECT);
});

test('damaged data is dropped, not loaded', () => {
  for (const value of [null, 3, 'x', [], {}, { version: 2, items: [] }, { version: 1, items: {} }]) {
    expect(parseProject(value)).toBeNull();
  }
  const good = DEFAULT_PROJECT.items[0];
  const bad = [null, { ...good, id: 'a', shape: 'toString' }, { ...good, id: 'b', material: 'toString' },
    { ...good, id: 'c', color: 'red' }, { ...good, id: 'd', x: null }, { ...good }];
  expect(parseProject({ version: 1, items: [good, ...bad] })).toEqual({ ...DEFAULT_PROJECT, items: [good] });
  const many = Array.from({ length: 100 }, (_, i) => ({ ...good, id: `${i}` }));
  expect(parseProject({ version: 1, items: many })!.items).toHaveLength(MAX_ITEMS);
});

test('scenes saved before the lens could blur open sharp', () => {
  const { lens, ...old } = DEFAULT_PROJECT;
  expect(parseProject(old)!.lens).toEqual({ blur: 0, focus: null });
  expect(parseProject({ ...old, lens: { blur: 9, focus: 'gone' } })!.lens).toEqual({ blur: 1, focus: null });
});

test('objects stay inside the room at any size', () => {
  for (const id of SHAPE_IDS) {
    const item = keepInRoom({ ...createItem(id, []), x: 99, z: -99, lift: 99, size: 99, turn: -90 });
    const { radius, height } = shape(id);
    expect(item.x + radius * item.size).toBeLessThanOrEqual(3.0001);
    expect(item.z - radius * item.size).toBeGreaterThanOrEqual(-3.0001);
    expect(item.lift + height * item.size).toBeLessThanOrEqual(4.0001);
    expect(item.turn).toBe(270);
    expect(reach(item).side).toBeGreaterThanOrEqual(0);
  }
});

test.each(SHAPE_IDS)('%s stands on the floor and its faces point outwards', (id) => {
  const { geometry } = shape(id);
  geometry.computeBoundingBox();
  expect(geometry.boundingBox!.min.y).toBeCloseTo(0);
  // Glass needs this: light has to know whether it enters or leaves.
  const { position } = geometry.attributes;
  const corner = (i: number) => new Vector3().fromBufferAttribute(position, geometry.index ? geometry.index.getX(i) : i);
  let volume = 0;
  const count = geometry.index?.count ?? position.count;
  for (let i = 0; i < count; i += 3) volume += corner(i).dot(corner(i + 1).cross(corner(i + 2))) / 6;
  expect(volume).toBeGreaterThan(0.01);
});

test('the scene reports only what changed', () => {
  const stage = createStage();
  const none = { objects: false, transforms: false, materials: false, lamp: false };
  stage.apply(DEFAULT_PROJECT, 'basic');
  expect(stage.apply(DEFAULT_PROJECT, 'basic')).toEqual(none);
  const [first, ...rest] = DEFAULT_PROJECT.items;
  const moved = { ...DEFAULT_PROJECT, items: [{ ...first, x: 0 }, ...rest] };
  expect(stage.apply(moved, 'basic')).toEqual({ ...none, transforms: true });
  expect(stage.apply({ ...moved, items: rest }, 'basic')).toEqual({ ...none, objects: true });
  expect(stage.meshes()).toHaveLength(rest.length);
});

test('one drag is one step to undo', () => {
  const at = (brightness: number) => ({ ...DEFAULT_PROJECT, lamp: { color: '#ffffff', brightness } });
  let history: History = { past: [], present: at(1), future: [], gesture: null };
  history = change(history, at(1.1), 'a');
  history = change(history, at(1.2), 'a');
  history = change(history, at(1.3), 'b');
  expect(undo(history).present).toEqual(at(1.2));
  expect(undo(undo(history)).present).toEqual(at(1));
  expect(undo(undo(undo(history))).present).toEqual(at(1));
  expect(redo(undo(history)).present).toEqual(at(1.3));
});
