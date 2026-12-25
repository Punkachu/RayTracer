export type LevelId = 'basic' | 'realistic' | 'physical';

export interface Level {
  id: LevelId;
  name: string;
  description: string;
  /** 1 means direct light only. */
  maxBounces: number;
  /** Samples per pixel before the remaining noise is removed. */
  maxSamples: number;
}

// Starting values, to be tuned with the results in docs/benchmarks.md.
export const LEVELS: readonly Level[] = [
  {
    id: 'basic',
    name: 'Basic',
    description: 'Direct light only. Rock, chrome and glass are flat matte colours.',
    maxBounces: 1,
    maxSamples: 64,
  },
  {
    id: 'realistic',
    name: 'Realistic',
    description: 'Light bounces between objects. Rock gains its texture and chrome reflects the room.',
    maxBounces: 5,
    maxSamples: 128,
  },
  {
    id: 'physical',
    name: 'Physical',
    description: 'More bounces. Glass bends light and splits it into colours.',
    maxBounces: 15,
    maxSamples: 256,
  },
];
