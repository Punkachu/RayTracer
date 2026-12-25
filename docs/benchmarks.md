# Benchmarks

Results can only be compared at the same picture size. Until 2026-12-25 every picture was 1280 × 720 with 1024 samples in Physical and 256 in Realistic. Now computers start at Sharp (2560 × 1440) with 256 and 128 samples, followed by noise removal.

How to measure:

1. Reload the page and note **First image**. On a page load this includes the download.
2. Press each level in turn, wait for **Finished**, and copy the values. Do not move the camera, because that restarts the image.

| Date | Device and browser | Level | First image | Finished | Notes |
|---|---|---|---|---|---|
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 1. Basic | 0.4 s | 1.4 s | Switched level on an open page |
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 2. Realistic | 0.2 s | 11.0 s | Switched level on an open page |
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 2. Realistic | 3.3 s | 25.1 s | Page load; the browser pane was hidden and slowed the page |
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 3. Physical | 0.8 s | 49.8 s | Switched level on an open page; clean image |
| 2026-12-25 | Ju's Mac (Apple M5 Pro), Chrome 156 engine | 3. Physical | 0.4 s | 49.8 s and 51.9 s | Sharp, 256 samples, noise removal |
| 2026-12-25 | Ju's Mac (Apple M5 Pro), Chrome 156 engine | 3. Physical | 0.8 s | 112.3 s and 112.9 s | Print, 256 samples, noise removal |
| 2026-12-25 | Ju's Mac (Apple M5 Pro), Blender 5.3.1 Cycles | Same scene | | 26.8 s | Sharp size, 256 samples, hardware ray tracing on. The first render took 128.2 s |

The runs with a switched level used a simulated 60 frames per second, because the browser pane was hidden and ran at about 3. A visible window should give similar results, but that has not been checked.

## Decision

Pending: the Mac meets both targets, and the phone and a weaker laptop are not measured yet. Milestone 1 passes when a mid-range laptop shows a first image in under 5 seconds and finishes level 3 in under 60 seconds.
