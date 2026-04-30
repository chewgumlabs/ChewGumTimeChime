export const C_MAJOR_ONE_OCTAVE = Object.freeze([
  Object.freeze({ name: 'C4', midi: 60 }),
  Object.freeze({ name: 'D4', midi: 62 }),
  Object.freeze({ name: 'E4', midi: 64 }),
  Object.freeze({ name: 'F4', midi: 65 }),
  Object.freeze({ name: 'G4', midi: 67 }),
  Object.freeze({ name: 'A4', midi: 69 }),
  Object.freeze({ name: 'B4', midi: 71 }),
  Object.freeze({ name: 'C5', midi: 72 }),
]);

export const DEFAULT_LOW_PHRASE = Object.freeze([
  Object.freeze({ name: 'F2', midi: 41 }),
  Object.freeze({ name: 'C3', midi: 48 }),
  Object.freeze({ name: 'A2', midi: 45 }),
  Object.freeze({ name: 'F2', midi: 41 }),
]);

export const DEFAULT_AIR_NOTES = Object.freeze({
  entry: Object.freeze({ name: 'A5', midi: 81 }),
  sustain: Object.freeze({ name: 'G5', midi: 79 }),
  exit: Object.freeze({ name: 'E5', midi: 76 }),
});

export function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function phraseNoteForIndex(index, phrase = DEFAULT_LOW_PHRASE, blockSize = 10) {
  const block = Math.floor(Math.max(0, index - 1) / blockSize) % phrase.length;
  return { ...phrase[block], block };
}

export function pickRandomNote(scale = C_MAJOR_ONE_OCTAVE, rng = Math.random) {
  return scale[Math.floor(rng() * scale.length)];
}

export function airNoteForIndex(
  index,
  phrase = DEFAULT_LOW_PHRASE,
  blockSize = 10,
  airNotes = DEFAULT_AIR_NOTES,
) {
  const lowLoopLength = phrase.length * blockSize;
  const entryIndex = lowLoopLength + 1;
  const entryLength = blockSize;
  const sustainLength = blockSize * 3;
  const exitLength = blockSize * 2;
  const phraseLength = entryLength + sustainLength + exitLength;
  const cycleLength = Math.ceil(phraseLength / lowLoopLength) * lowLoopLength;

  if (index < entryIndex) return null;
  const cycleOffset = (index - entryIndex) % cycleLength;
  if (cycleOffset < entryLength) return { ...airNotes.entry, gain: 1 };
  if (cycleOffset < entryLength + sustainLength) return { ...airNotes.sustain, gain: 1 };
  if (cycleOffset < phraseLength) {
    const fadeProgress = (cycleOffset - entryLength - sustainLength) / (exitLength - 1);
    return { ...airNotes.exit, gain: Math.max(0, 1 - fadeProgress) };
  }
  return null;
}
