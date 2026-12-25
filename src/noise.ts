import type { Vector3 } from 'three/webgpu';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';

const noise = new ImprovedNoise();

/** Layered noise, roughly -1 to 1. */
export function fractalNoise(p: Vector3, frequency: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise.noise(p.x * frequency, p.y * frequency, p.z * frequency);
    frequency *= 2;
    amplitude /= 2;
  }
  return sum;
}
