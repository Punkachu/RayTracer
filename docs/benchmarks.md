# Benchmarks

The page always renders at 1280 × 720, so results from different devices can be compared.

How to measure:

1. Reload the page and note **First image**. On a page load this includes the download.
2. Press each level in turn, wait for **Finished**, and copy the values. Do not move the camera, because that restarts the image.

| Date | Device and browser | Level | First image | Finished | Notes |
|---|---|---|---|---|---|
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 1. Basic | 0.4 s | 1.4 s | Switched level on an open page |
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 2. Realistic | 0.2 s | 11.0 s | Switched level on an open page |
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 2. Realistic | 3.3 s | 25.1 s | Page load; the browser pane was hidden and slowed the page |
| 2026-12-24 | Ju's Mac (Apple GPU), Chrome 156 engine | 3. Physical | 0.8 s | 49.8 s | Switched level on an open page; clean image |

The runs with a switched level used a simulated 60 frames per second, because the browser pane was hidden and ran at about 3. A visible window should give similar results, but that has not been checked.

## Decision

Pending: the Mac meets both targets, and the phone and a weaker laptop are not measured yet. Milestone 1 passes when a mid-range laptop shows a first image in under 5 seconds and finishes level 3 in under 60 seconds.
