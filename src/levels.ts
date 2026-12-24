export type LevelId = 'basic' | 'realistic' | 'physical';

export interface Level {
  id: LevelId;
  name: string;
  description: string;
  /** 1 means direct light only. */
  maxBounces: number;
  /** Samples per pixel at which the image counts as finished. */
  maxSamples: number;
  /** Lens opening in millimetres. 0 is a pinhole, so everything is in focus. */
  bokehSize: number;
}

// Starting values, to be tuned with the results in docs/benchmarks.md.
export const LEVELS: readonly Level[] = [
  {
    id: 'basic',
    name: '1. Basic',
    description: 'Direct light only. Rock, chrome and glass are flat matte colours.',
    maxBounces: 1,
    maxSamples: 64,
    bokehSize: 0,
  },
  {
    id: 'realistic',
    name: '2. Realistic',
    description: 'Light bounces between objects. Rock gains its texture and chrome reflects the room.',
    maxBounces: 5,
    maxSamples: 256,
    bokehSize: 0,
  },
  {
    id: 'physical',
    name: '3. Physical',
    description: 'More bounces. Glass bends and splits light, and the lens blurs what is out of focus.',
    maxBounces: 15,
    maxSamples: 1024,
    bokehSize: 80,
  },
];
