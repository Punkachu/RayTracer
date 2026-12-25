import { expect, test } from 'vitest';
import type { MeshPhysicalMaterial } from 'three/webgpu';
import { LEVELS } from './levels';
import { DEFAULT_PROJECT } from './project';
import { createStage } from './stage';

test('each level does strictly more work than the one before', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    expect(LEVELS[i].maxBounces).toBeGreaterThan(LEVELS[i - 1].maxBounces);
    expect(LEVELS[i].maxSamples).toBeGreaterThan(LEVELS[i - 1].maxSamples);
  }
});

test('chrome appears from level 2 and see-through glass only at level 3', () => {
  const stage = createStage();
  const seen = LEVELS.map(({ id }) => {
    stage.apply(DEFAULT_PROJECT, id);
    const materials = stage.meshes().map((mesh) => mesh.material as MeshPhysicalMaterial);
    return {
      chrome: materials.some((m) => m.metalness === 1),
      glass: materials.some((m) => (m.transmission ?? 0) > 0),
    };
  });
  expect(seen).toEqual([
    { chrome: false, glass: false },
    { chrome: true, glass: false },
    { chrome: true, glass: true },
  ]);
});
