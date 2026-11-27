// ES module entry: load instruments on demand as Tone.Sampler objects.
import { Sampler, type SamplerOptions } from 'tone';
import { noteUrls, type InstrumentName, type UrlOptions } from './maps.js';

export * from './maps.js';

export interface LoadOptions extends UrlOptions, Partial<Omit<SamplerOptions, 'urls' | 'baseUrl' | 'onload' | 'onerror'>> {
  /** Where the samples folder is served, e.g. '/samples/' or 'https://cdn.example.com/samples/'. Each instrument is in its own subfolder. */
  baseUrl: string;
}

/**
 * Loads one instrument and resolves with a ready-to-play Tone.Sampler (not connected to anything yet).
 * Nothing is downloaded until you call this, so you can load each instrument only when it is first needed.
 * Rejects if any sample fails to load.
 */
export function loadInstrument(name: InstrumentName, options: LoadOptions): Promise<Sampler> {
  const { baseUrl, ext, minify, range, ...samplerOptions } = options;
  const urls = noteUrls(name, { ext, minify, range });
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  return new Promise((resolve, reject) => {
    let failed = false;
    const sampler: Sampler = new Sampler({
      ...samplerOptions,
      urls,
      baseUrl: `${base}${name}/`,
      onload: () => { if (!failed) resolve(sampler); },
      // called once per file that fails; reject (and free the sampler) on the first one
      onerror: (error: Error) => {
        if (failed) return;
        failed = true;
        reject(error);
        queueMicrotask(() => sampler.dispose());
      },
    });
  });
}

/** Loads several instruments in parallel; resolves with an object keyed by instrument name. */
export async function loadInstruments<N extends InstrumentName>(names: readonly N[], options: LoadOptions): Promise<Record<N, Sampler>> {
  const samplers = await Promise.all(names.map((n) => loadInstrument(n, options)));
  return Object.fromEntries(names.map((n, i) => [n, samplers[i]])) as Record<N, Sampler>;
}
