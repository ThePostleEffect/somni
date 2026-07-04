jest.mock('expo-file-system', () => ({
  Directory: class {},
  File: class {},
  Paths: { cache: 'file:///cache/' },
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

import { getRenderedToneCacheEvictions } from '../renderedToneSource';

describe('rendered tone source cache policy', () => {
  it('evicts the oldest rendered tone files above the cache limit while protecting active URIs', () => {
    const entries = [
      { uri: 'file:///cache/somni-binaural-a.wav', name: 'somni-binaural-a.wav', modifiedAt: 100 },
      { uri: 'file:///cache/somni-binaural-b.wav', name: 'somni-binaural-b.wav', modifiedAt: 200 },
      { uri: 'file:///cache/somni-binaural-c.wav', name: 'somni-binaural-c.wav', modifiedAt: 300 },
      { uri: 'file:///cache/somni-binaural-d.wav', name: 'somni-binaural-d.wav', modifiedAt: 400 },
    ];

    expect(getRenderedToneCacheEvictions(entries, {
      maxFiles: 2,
      protectedUris: new Set(['file:///cache/somni-binaural-a.wav']),
    }).map((entry) => entry.uri)).toEqual([
      'file:///cache/somni-binaural-b.wav',
      'file:///cache/somni-binaural-c.wav',
    ]);
  });

  it('ignores non-tone files and never evicts protected active tone files', () => {
    const entries = [
      { uri: 'file:///cache/somni-binaural-a.wav', name: 'somni-binaural-a.wav', modifiedAt: 100 },
      { uri: 'file:///cache/other.wav', name: 'other.wav', modifiedAt: 50 },
      { uri: 'file:///cache/somni-binaural-b.wav', name: 'somni-binaural-b.wav', modifiedAt: 200 },
      { uri: 'file:///cache/somni-binaural-c.wav', name: 'somni-binaural-c.wav', modifiedAt: 300 },
    ];

    expect(getRenderedToneCacheEvictions(entries, {
      maxFiles: 1,
      protectedUris: new Set([
        'file:///cache/somni-binaural-a.wav',
        'file:///cache/somni-binaural-b.wav',
        'file:///cache/somni-binaural-c.wav',
      ]),
    })).toEqual([]);
  });
});
