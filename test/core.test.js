import assert from 'node:assert/strict';
import {
  C_MAJOR_ONE_OCTAVE,
  DEFAULT_LOW_PHRASE,
  DEFAULT_SMOOTHING_MODES,
  airNoteForIndex,
  distance,
  midiToFrequency,
  phraseNoteForIndex,
  pickRandomNote,
  shouldTriggerNote,
  smoothPoint,
} from '../src/index.js';

assert.equal(midiToFrequency(69), 440);
assert.equal(Math.round(midiToFrequency(60) * 100) / 100, 261.63);

assert.deepEqual(smoothPoint(null, { x: 10, y: 20, t: 1 }, 0.1), { x: 10, y: 20, t: 1 });
assert.deepEqual(smoothPoint({ x: 0, y: 0, t: 0 }, { x: 100, y: 50, t: 10 }, 0.1), { x: 10, y: 5, t: 10 });
assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);

assert.equal(shouldTriggerNote(DEFAULT_SMOOTHING_MODES.point, 9), false);
assert.equal(shouldTriggerNote(DEFAULT_SMOOTHING_MODES.point, 10), true);
assert.equal(shouldTriggerNote(DEFAULT_SMOOTHING_MODES.drag, 6), true);
assert.equal(shouldTriggerNote(DEFAULT_SMOOTHING_MODES.clocked, 1), true);
assert.equal(shouldTriggerNote(DEFAULT_SMOOTHING_MODES.point, 1, true), true);

assert.equal(phraseNoteForIndex(1, DEFAULT_LOW_PHRASE, 10).name, 'F2');
assert.equal(phraseNoteForIndex(10, DEFAULT_LOW_PHRASE, 10).name, 'F2');
assert.equal(phraseNoteForIndex(11, DEFAULT_LOW_PHRASE, 10).name, 'C3');
assert.equal(phraseNoteForIndex(21, DEFAULT_LOW_PHRASE, 10).name, 'A2');
assert.equal(phraseNoteForIndex(31, DEFAULT_LOW_PHRASE, 10).name, 'F2');
assert.equal(phraseNoteForIndex(41, DEFAULT_LOW_PHRASE, 10).name, 'F2');
assert.equal(airNoteForIndex(40, DEFAULT_LOW_PHRASE, 10), null);
assert.equal(airNoteForIndex(41, DEFAULT_LOW_PHRASE, 10).name, 'A5');
assert.equal(airNoteForIndex(50, DEFAULT_LOW_PHRASE, 10).name, 'A5');
assert.equal(airNoteForIndex(51, DEFAULT_LOW_PHRASE, 10).name, 'G5');
assert.equal(airNoteForIndex(80, DEFAULT_LOW_PHRASE, 10).name, 'G5');
assert.equal(airNoteForIndex(81, DEFAULT_LOW_PHRASE, 10).name, 'E5');
assert.equal(airNoteForIndex(81, DEFAULT_LOW_PHRASE, 10).gain, 1);
assert.equal(airNoteForIndex(100, DEFAULT_LOW_PHRASE, 10).name, 'E5');
assert.equal(airNoteForIndex(100, DEFAULT_LOW_PHRASE, 10).gain, 0);
assert.equal(airNoteForIndex(101, DEFAULT_LOW_PHRASE, 10), null);
assert.equal(airNoteForIndex(120, DEFAULT_LOW_PHRASE, 10), null);
assert.equal(airNoteForIndex(121, DEFAULT_LOW_PHRASE, 10).name, 'A5');
assert.equal(airNoteForIndex(160, DEFAULT_LOW_PHRASE, 10).name, 'G5');
assert.equal(airNoteForIndex(161, DEFAULT_LOW_PHRASE, 10).name, 'E5');
assert.equal(airNoteForIndex(180, DEFAULT_LOW_PHRASE, 10).gain, 0);
assert.equal(airNoteForIndex(181, DEFAULT_LOW_PHRASE, 10), null);
assert.equal(airNoteForIndex(201, DEFAULT_LOW_PHRASE, 10).name, 'A5');

assert.equal(pickRandomNote(C_MAJOR_ONE_OCTAVE, () => 0).name, 'C4');
assert.equal(pickRandomNote(C_MAJOR_ONE_OCTAVE, () => 0.999).name, 'C5');

console.log('core tests passed');
