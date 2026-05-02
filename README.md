# ChewGum Time Chime

A small browser harness for comparing stroke smoothing algorithms through
timed chimes.

Version 0.1.0.

## What This Is

ChewGum Time Chime turns pointer motion into a visible smoothed path and a
small musical response. It is meant for listening to how different smoothing
contracts feel:

- `1/10 Point` — exponential smoothing with a chime every tenth smoothed point.
- `Clocked Bands` — smoothing on a fixed 100 ms tick, so fast strokes create
  visible and audible bands.
- `Heavy Drag` — slower smoothing with louder, longer note events.

The shipped example uses random C-major high chimes over a lower F / C / A / F
held-note channel. After one full low-phrase loop (40 note events), a faint
A5 air layer fades in above the random chimes. After one low-note bar it
moves to G5, holds for three bars, then drops to E5 and fades out over two
bars. The air phrase rests until the next low-phrase loop boundary, then
starts again. Pointer samples remain in the page runtime only; this is not a
recorded stroke dataset.

## Public Lab Pages

The canonical public tool note is here:

https://shanecurry.com/lab/tools/chewgum-time-chime/

The live toy is here:

https://shanecurry.com/lab/toys/chewgum-time-chime/

The tool note is the repo-backed citation surface. The toy is the experiential
surface. This repo is the small reusable extraction.

## Install

This is dependency-free ESM with no build step.

```sh
npm install @chewgum/time-chime
```

For now, clone the repo or copy `src/` directly.

## Example

Run the browser drawing example from the repo root:

```sh
python3 -m http.server 5173
```

Then open:

http://localhost:5173/examples/browser-drawing/

The example caps rendered raw/smoothed path history so long continuous strokes
do not grow the canvas workload without bound.

## Module Shape

- `src/smoothing.js` — smoothing modes, smoothing math, clamping, distance.
- `src/scheduler.js` — point-count and clocked trigger helpers.
- `src/pitch.js` — MIDI conversion, C-major scale, low phrase selection.
- `src/audio.js` — browser Web Audio chimes, low drone, faint air layer, and
  output limiter.

Basic usage:

```js
import {
  DEFAULT_SMOOTHING_MODES,
  TimeChimeAudio,
  phraseNoteForIndex,
  pickRandomNote,
  smoothPoint,
} from '@chewgum/time-chime';

const audio = new TimeChimeAudio();
const mode = DEFAULT_SMOOTHING_MODES.point;
const highNote = pickRandomNote();
const lowNote = phraseNoteForIndex(1);
```

## What Is Not In v0

- No private ChewGum Animation internals.
- No stroke dataset.
- No storage or upload behavior.
- No claim that these three smoothing modes are exhaustive.
- No framework wrapper.

## Verification

```sh
npm test
```

## License

MIT. Attributed to Shane Curry / ChewGum Labs.
