import { expect, test } from 'vitest';
import { MeshStandardMaterial, type Mesh } from 'three/webgpu';
import { LEVELS } from './levels';
import { createTestScene } from './scene';

test('each level does strictly more work than the one before', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    expect(LEVELS[i].maxBounces).toBeGreaterThan(LEVELS[i - 1].maxBounces);
    expect(LEVELS[i].maxSamples).toBeGreaterThan(LEVELS[i - 1].maxSamples);
  }
});

test('chrome appears from level 2 and see-through glass only at level 3', () => {
  const { scene, applyMaterials } = createTestScene();
  const seen = LEVELS.map(({ id }) => {
    applyMaterials(id);
    const materials = scene.children
      .filter((child): child is Mesh => 'isMesh' in child)
      .map((mesh) => mesh.material as MeshStandardMaterial & { transmission?: number });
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
