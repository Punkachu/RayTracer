export const PICTURE_SIZES = {
  fast: { name: 'Fast', width: 1280, height: 720 },
  sharp: { name: 'Sharp', width: 2560, height: 1440 },
  print: { name: 'Print', width: 3840, height: 2160 },
} as const;

export type PictureSize = keyof typeof PICTURE_SIZES;

const KEY = 'raytracer.size';

export const isLargeScreen = () => matchMedia('(min-width: 1024px)').matches;

export function loadSize(): PictureSize {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'fast' || saved === 'sharp') return saved;
  } catch {
    // Storage is blocked.
  }
  return isLargeScreen() ? 'sharp' : 'fast';
}

export function saveSize(size: PictureSize) {
  // Print can be too much for a graphics chip, and reopening the page with it would fail again.
  if (size === 'print') return;
  try {
    localStorage.setItem(KEY, size);
  } catch {
    // Storage is blocked, so the choice lasts until the page closes.
  }
}

export function download(picture: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(picture);
  link.download = name;
  link.click();
  // Safari starts reading the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
