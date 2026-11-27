// Pure helpers (no Tone.js import): which files to load for an instrument.
import { INSTRUMENTS, type InstrumentName } from './instruments.js';

export { INSTRUMENTS, type InstrumentName };

/** Every instrument name, in alphabetical order. */
export const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as InstrumentName[];

/** A sample file format. Every instrument has all three. */
export type Ext = 'mp3' | 'ogg' | 'wav';

export interface UrlOptions {
  /** File format, or several to try in order (the first one the browser can play wins). Default ['mp3', 'ogg']. */
  ext?: Ext | Ext[];
  /**
   * Load fewer samples; Tone.Sampler pitch-shifts the nearest one to fill the gaps.
   * true = same rule as the classic script (every 2nd note above 16 samples, every 4th above 32, every 6th above 48);
   * a number n = keep every n-th note. The lowest and highest notes are always kept.
   */
  minify?: boolean | number;
  /** Only keep samples within this range of notes, e.g. ['C3', 'C6'] (plus the nearest sample outside each end, so the edges still sound right). */
  range?: [lowest: string, highest: string];
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** MIDI number of a note name like 'C4', 'F#2' or 'Bb3'. */
export function toMidi(note: string): number {
  const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(note);
  if (!m) throw new Error(`tonejs-instruments: not a note name: "${note}"`);
  const base = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]!.toLowerCase() as 'c'];
  return base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}

/** Note name of a MIDI number, with sharps: 61 → 'C#4'. */
export const toNote = (midi: number) => `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;

function check(name: string): asserts name is InstrumentName {
  if (!Object.prototype.hasOwnProperty.call(INSTRUMENTS, name)) {
    throw new Error(`tonejs-instruments: unknown instrument "${name}". Known: ${INSTRUMENT_NAMES.join(', ')}`);
  }
}

/** The lowest and highest note that has a real sample. */
export function noteRange(name: InstrumentName): { lowest: string; highest: string } {
  check(name);
  const notes = INSTRUMENTS[name];
  return { lowest: notes[0], highest: notes[notes.length - 1]! };
}

/** The extension to use: the first of `ext` the browser can play (outside a browser, the first one). */
export function pickExt(ext: Ext | Ext[] = ['mp3', 'ogg']): Ext {
  const options = Array.isArray(ext) ? ext : [ext];
  if (!options.length) throw new Error('tonejs-instruments: ext is empty');
  if (typeof document === 'undefined') return options[0]!;
  const audio = document.createElement('audio');
  const types: Record<Ext, string> = { mp3: 'audio/mpeg', ogg: 'audio/ogg; codecs="vorbis"', wav: 'audio/wav' };
  return options.find((e) => audio.canPlayType(types[e]) !== '') ?? options[0]!;
}

/** The note → file name map for one instrument, ready for `new Tone.Sampler({ urls, baseUrl })`. */
export function noteUrls(name: InstrumentName, options: UrlOptions = {}): Record<string, string> {
  check(name);
  let notes: string[] = [...INSTRUMENTS[name]];
  if (options.range) {
    const lo = toMidi(options.range[0]), hi = toMidi(options.range[1]);
    if (lo > hi) throw new Error('tonejs-instruments: range is upside down');
    const first = Math.max(0, notes.findLastIndex((n) => toMidi(n) <= lo));
    let last = notes.findIndex((n) => toMidi(n) >= hi);
    if (last === -1) last = notes.length - 1;
    notes = notes.slice(first, last + 1);
  }
  const every = options.minify === true
    ? (notes.length >= 49 ? 6 : notes.length >= 33 ? 4 : notes.length >= 17 ? 2 : 1)
    : typeof options.minify === 'number' ? Math.max(1, Math.floor(options.minify)) : 1;
  if (every > 1) notes = notes.filter((_, i) => i % every === 0 || i === notes.length - 1);
  const ext = pickExt(options.ext);
  return Object.fromEntries(notes.map((n) => [n, `${n.replace('#', 's')}.${ext}`]));
}
