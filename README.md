# tonejs-instruments

> **Maintained fork** of [nbrosowsky/tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by N.P. Brosowsky, kept working with current Tone.js (14.7+ and 15.x) by [BRUTAL.NAN](https://github.com/BRUTAL-NAN).
> It adds an ES module with TypeScript types that loads each instrument only when you ask for it. The classic `SampleLibrary` script below still works as before.
> All credit for the samples and the original library goes to the original author. Changes are offered back upstream.

## ES module (this fork)

Not on npm yet (it will be `@brutal-nan/tonejs-instruments`). Until then, clone this repo, run `npm install && npm run build` and copy `dist/` into your project, or import `src/` directly if your app is built with TypeScript. Tone.js 14.7 or later is needed as a peer dependency.

The package contains the code only, not the 460 MB of samples. Copy the `samples/` folder (or just the instruments and formats you use) to your own server or CDN and point `baseUrl` at it.

```ts
import * as Tone from 'tone';
import { loadInstrument, loadInstruments, noteRange } from '@brutal-nan/tonejs-instruments';

// nothing is downloaded until you ask for an instrument
const violin = await loadInstrument('violin', { baseUrl: '/samples/', release: 1 });
violin.toDestination();

button.onclick = async () => {
  await Tone.start();                       // browsers need a click before audio starts
  violin.triggerAttackRelease('A4', '8n');
};

// fewer samples: every 2nd/4th/6th note, Tone.Sampler pitch-shifts to fill the gaps
const brass = await loadInstruments(['trumpet', 'trombone'], { baseUrl: '/samples/', minify: true });

// only the samples needed for a range of notes
const piano = await loadInstrument('piano', { baseUrl: '/samples/', range: ['C3', 'C5'] });

noteRange('cello'); // { lowest: 'C2', highest: 'C5' }
```

| Option | |
|---|---|
| `baseUrl` (required) | where the `samples/` folder is served; each instrument is a subfolder |
| `ext` | `'mp3'`, `'ogg'`, `'wav'`, or a list to try in order. Default `['mp3', 'ogg']` |
| `minify` | `true` (same rule as the classic script) or a number n = keep every n-th sample |
| `range` | `['C3', 'C5']`: only the samples needed for those notes |
| any `Tone.Sampler` option | `release`, `attack`, `volume`, `curve`… |

`loadInstrument` resolves with a loaded `Tone.Sampler` and rejects if a file fails to load. `INSTRUMENTS`, `INSTRUMENT_NAMES`, `noteUrls()` and `noteRange()` are also exported (from `@brutal-nan/tonejs-instruments/maps` without importing Tone), if you'd rather build the `Tone.Sampler` yourself.

### Changes in this fork

- Works with Tone.js 15.1+, which stopped resolving `.[mp3|ogg]` file names (every load failed with a 404)
- Fixed sample mappings: guitar-acoustic D#4 (played D#3), guitar-nylon G5 (played G3), piano C8 (was listed as a second C7)
- Added two unused samples: bass-electric C#5, violin G3 (the violin's lowest string)
- `minify` no longer removes notes from the shared maps on every call, and keeps notes evenly spread by pitch
- ES module + TypeScript types, load on demand, `range` option, tests (`npm test`)

## Classic script

I've been playing around with audio samples and [Tone.js](https://tonejs.github.io/) but was finding it tedious to keep writing code to load the same instrument samples.
So I decided to put together a little code that makes it easier for me to load the instruments and a repository for all the samples I'm using.

This code produces a SampleLibrary object with all the info about the samples and a quick load function.

##### [DEMO (all instruments)](https://nbrosowsky.github.io/tonejs-instruments/demo.html)
**Note: this demo loads all the samples from all the instruments and may be slow loading. If your internet connection is slow, I suggest the demo below, which loads four randomly chosen instruments.

##### [DEMO (four random instruments)](https://nbrosowsky.github.io/tonejs-instruments/demo-min.html)

## Compatibility

Works with Tone.js **14.7 and later, including 15.x** (tested with 14.7.77, 15.0.4 and 15.1.22).
Tone.js 15.1 no longer understands file names like `A4.[mp3|ogg]`, so the loader now picks the extension itself before handing the files to Tone.

## Basic Usage

You can load instrument samples by calling SampleLibrary.load() and passing an object with the settings. 
Only the "instrument" setting is necessary to load an instrument. By default, instruments are not automatically connected to the speakers.

```html
<script src="https://cdn.jsdelivr.net/npm/tone@15.1.22/build/Tone.js"></script>
<script src="Tonejs-Instruments.js"></script>
```

```javascript
// passing a single instrument name loads one instrument and returns a Tone.Sampler
var piano = SampleLibrary.load({
  instruments: "piano"
  });

// passing an array of instrument names will load all the instruments listed returning a new object, 
// each property a Tone.Sampler
var instruments = SampleLibrary.load({
  instruments: ["piano","harmonium","violin"]
  });

// waits for every sound file to load from /samples/
Tone.loaded().then(function() {
     instruments['piano'].toDestination();
     });

// browsers only start audio after a click or key press
document.querySelector('button').addEventListener('click', async function() {
     await Tone.start();
     instruments['piano'].triggerAttackRelease("A3", 1);
     });

```

Each instrument also accepts `onload` and `onerror` callbacks:

```javascript
var cello = SampleLibrary.load({
  instruments: "cello",
  onload: function() { console.log("cello ready") },
  onerror: function(e) { console.error(e) }
  });
```

## Optional arguments

File extension:
```javascript
// By default, the file extension for the samples is set to .mp3 with .ogg as a fallback. 
// You can change this by setting the "ext" when you load:
var piano = SampleLibrary.load({
  instruments: "piano",
  ext: ".wav"
  });

// follows the Tone.js formatting for fallbacks
var piano = SampleLibrary.load({
  instruments: "piano",
  ext: ".[wav|mp3|ogg]"
  });

```

Reduce the number of samples loaded
```javascript
// The number of samples per instrument varies quite a bit (a few have more than 60)
// To reduce the number loaded set "minify" to true
// If > 16 samples, it loads every second
// If > 32 samples, it loads every fourth
// If > 48 samples, it loads every sixth
// (counted from the lowest note up; the highest note is always kept, and Tone.Sampler
// pitch-shifts the nearest sample to fill the gaps)

var piano = SampleLibrary.load({
  instruments: "piano",
  minify: true
  });
  
```

## About the samples

These instrument samples come from a variety of public domain sources (see the sample-source-info.txt for more information)

All the samples have been edited for consistency: trimming silence, on/off ramp, volume-matching, normalizing, noise removal, and some pitch-correction where necessary.

Included instruments:
- bass-electric
- bassoon
- cello
- clarinet
- contrabass
- flute
- french-horn
- guitar-acoustic
- guitar-electric
- guitar-nylon
- harmonium
- harp
- organ
- piano
- saxophone
- trombone
- trumpet
- tuba
- violin
- xylophone

## To do:
- Add drumkits
- Add Synths

## LICENSE

Code: MIT License (see LICENSE.md)

Samples: [CC-by 3.0](https://creativecommons.org/licenses/by/3.0/)
