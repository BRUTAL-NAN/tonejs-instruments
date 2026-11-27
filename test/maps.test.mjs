import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { INSTRUMENTS, INSTRUMENT_NAMES, noteUrls, noteRange, toMidi, toNote, pickExt } from '../dist/maps.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const classic = (() => {
  const ctx = {};
  vm.runInNewContext(readFileSync(root + 'Tonejs-Instruments.js', 'utf8') + ';this.SL = SampleLibrary;', ctx);
  return ctx.SL;
})();

test('the ES module lists the same samples as the classic script', () => {
  assert.deepEqual(INSTRUMENT_NAMES, [...classic.list]);
  for (const name of INSTRUMENT_NAMES) {
    assert.deepEqual([...INSTRUMENTS[name]].sort(), Object.keys(classic[name]).sort(), name);
  }
});

test('every mapped sample exists in mp3, ogg and wav', () => {
  for (const name of INSTRUMENT_NAMES) {
    for (const ext of ['mp3', 'ogg', 'wav']) {
      for (const file of Object.values(noteUrls(name, { ext }))) {
        assert.ok(existsSync(`${root}samples/${name}/${file}`), `${name}/${file}`);
      }
    }
  }
});

test('the classic script maps each note to the file of the same name', () => {
  for (const name of classic.list) {
    for (const [note, file] of Object.entries(classic[name])) {
      assert.equal(file.split('.')[0], note.replace('#', 's'), `${name} ${note}`);
    }
  }
});

test('notes are sorted by pitch', () => {
  for (const name of INSTRUMENT_NAMES) {
    const m = INSTRUMENTS[name].map(toMidi);
    assert.deepEqual(m, [...m].sort((a, b) => a - b), name);
  }
});

test('noteUrls: file names, extension and default', () => {
  assert.equal(noteUrls('piano')['D#4'], 'Ds4.mp3');
  assert.equal(noteUrls('piano', { ext: 'ogg' })['C8'], 'C8.ogg');
  assert.equal(pickExt(['wav', 'mp3']), 'wav'); // outside a browser the first one is used
});

test('minify keeps the ends and spreads evenly, like the classic script', () => {
  for (const name of INSTRUMENT_NAMES) {
    const ours = Object.keys(noteUrls(name, { minify: true }));
    const theirs = Object.keys(classic._urls(name, '.mp3', true));
    assert.deepEqual(ours, theirs, name);
    const all = INSTRUMENTS[name];
    assert.equal(ours[0], all[0]);
    assert.equal(ours.at(-1), all.at(-1));
  }
  assert.equal(Object.keys(noteUrls('piano', { minify: true })).length, 15);
  assert.deepEqual(Object.keys(noteUrls('piano', { minify: 12 })), ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8']);
});

test('range keeps the samples needed to cover it', () => {
  const urls = Object.keys(noteUrls('piano', { range: ['C4', 'C5'] }));
  assert.equal(urls[0], 'C4');
  assert.equal(urls.at(-1), 'C5');
  const sparse = Object.keys(noteUrls('xylophone', { range: ['A4', 'D5'] }));
  assert.deepEqual(sparse, ['G4', 'C5', 'G5']);
  assert.throws(() => noteUrls('piano', { range: ['C5', 'C4'] }));
});

test('noteRange, toMidi, toNote', () => {
  assert.deepEqual(noteRange('violin'), { lowest: 'G3', highest: 'C7' });
  assert.equal(toMidi('A4'), 69);
  assert.equal(toMidi('Bb3'), toMidi('A#3'));
  assert.equal(toNote(61), 'C#4');
});

test('unknown instruments throw a helpful error', () => {
  assert.throws(() => noteUrls('banjo'), /unknown instrument "banjo"/);
  assert.throws(() => classic._urls('banjo', '.mp3', false), /unknown instrument/);
});
