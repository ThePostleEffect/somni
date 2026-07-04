import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { BinauralSettings } from '../domain/types';
import { renderBinauralWav } from './binauralRenderer';

const webSources = new Map<string, string>();
const nativeRetainedSources = new Map<string, number>();
const RENDERED_TONE_CACHE_PREFIX = 'somni-binaural-';
const RENDERED_TONE_CACHE_EXTENSION = '.wav';
export const MAX_RENDERED_TONE_CACHE_FILES = 12;

export interface RenderedToneCacheEntry {
  uri: string;
  name: string;
  modifiedAt: number;
  file?: Pick<File, 'delete'>;
}

export interface RenderedToneCachePolicy {
  maxFiles?: number;
  protectedUris?: Set<string>;
}

function settingsKey(settings: BinauralSettings) {
  return [settings.baseHz, settings.beatHz, settings.stereoSeparation, settings.leftVolume, settings.rightVolume, settings.masterVolume, settings.organicMode, settings.driftAmount, settings.driftSpeed, settings.randomization, settings.waveType ?? 'sine', settings.pulseShape ?? 'steady', settings.blend ?? 0.35, settings.warmth ?? 0.45].join('-');
}

function hashKey(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16);
}

function isRenderedToneFileName(name: string) {
  return name.startsWith(RENDERED_TONE_CACHE_PREFIX) && name.endsWith(RENDERED_TONE_CACHE_EXTENSION);
}

function retainedToneUris() {
  return new Set(nativeRetainedSources.keys());
}

function isStringToneSource(source: unknown): source is string {
  return typeof source === 'string' && source.includes(RENDERED_TONE_CACHE_PREFIX) && source.endsWith(RENDERED_TONE_CACHE_EXTENSION);
}

export function retainRenderedToneSource(source: unknown) {
  if (!isStringToneSource(source)) return;
  nativeRetainedSources.set(source, (nativeRetainedSources.get(source) ?? 0) + 1);
}

export function releaseRenderedToneSource(source: unknown) {
  if (!isStringToneSource(source)) return;
  const nextCount = (nativeRetainedSources.get(source) ?? 0) - 1;
  if (nextCount > 0) nativeRetainedSources.set(source, nextCount);
  else nativeRetainedSources.delete(source);
}

export function getRenderedToneCacheEvictions(entries: RenderedToneCacheEntry[], policy: RenderedToneCachePolicy = {}) {
  const maxFiles = policy.maxFiles ?? MAX_RENDERED_TONE_CACHE_FILES;
  const protectedUris = policy.protectedUris ?? new Set<string>();
  const toneEntries = entries
    .filter((entry) => isRenderedToneFileName(entry.name))
    .sort((left, right) => right.modifiedAt - left.modifiedAt);
  const retained = new Set<string>();

  toneEntries.forEach((entry) => {
    if (protectedUris.has(entry.uri)) retained.add(entry.uri);
  });

  toneEntries.forEach((entry) => {
    if (retained.size < maxFiles) retained.add(entry.uri);
  });

  return toneEntries.filter((entry) => !retained.has(entry.uri)).sort((left, right) => left.modifiedAt - right.modifiedAt);
}

export function pruneRenderedToneCache(protectedUris = retainedToneUris()) {
  if (Platform.OS === 'web') return;
  try {
    const cache = new Directory(Paths.cache);
    const entries = cache.list()
      .filter((item): item is File => item instanceof File && isRenderedToneFileName(item.name))
      .map((file) => {
        const info = file.info?.();
        return {
          uri: file.uri,
          name: file.name,
          modifiedAt: info?.modificationTime ?? info?.creationTime ?? 0,
          file,
        };
      });
    getRenderedToneCacheEvictions(entries, { protectedUris }).forEach((entry) => {
      if (!protectedUris.has(entry.uri)) entry.file?.delete();
    });
  } catch {
    // Cache pruning is opportunistic; playback should not fail because cleanup failed.
  }
}

export function createRenderedToneSource(settings: BinauralSettings): string {
  const key = settingsKey(settings);
  if (Platform.OS === 'web') {
    const cached = webSources.get(key);
    if (cached) return cached;
    const bytes = renderBinauralWav(settings, { durationSeconds: 20, sampleRate: 22050 });
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
    webSources.set(key, url);
    return url;
  }
  const file = new File(Paths.cache, `somni-binaural-${hashKey(key)}.wav`);
  if (!file.exists) {
    file.create({ overwrite: true });
    file.write(renderBinauralWav(settings, { durationSeconds: 20, sampleRate: 22050 }));
  }
  pruneRenderedToneCache(new Set([...retainedToneUris(), file.uri]));
  return file.uri;
}
