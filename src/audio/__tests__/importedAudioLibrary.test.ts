import { createImportedAudioLibrary } from '../importedAudioLibrary';

describe('importedAudioLibrary', () => {
  it('rejects non-audio picker assets', async () => {
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'native',
      copyToLibrary: jest.fn(),
      saveWebBlob: jest.fn(),
    });

    await expect(library.importAudio({ name: 'notes.txt', uri: 'file:///notes.txt', mimeType: 'text/plain' })).rejects.toThrow('audio file');
  });

  it('copies native audio imports into Somni-owned storage', async () => {
    const copyToLibrary = jest.fn(async () => 'file:///somni/audio/asset-1.m4a');
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'native',
      copyToLibrary,
      saveWebBlob: jest.fn(),
    });

    const asset = await library.importAudio({ name: 'rain.m4a', uri: 'file:///cache/rain.m4a', mimeType: 'audio/mp4', size: 2048 });

    expect(copyToLibrary).toHaveBeenCalledWith('file:///cache/rain.m4a', 'asset-1', 'rain.m4a');
    expect(asset).toEqual({ id: 'asset-1', name: 'rain.m4a', uri: 'file:///somni/audio/asset-1.m4a', mimeType: 'audio/mp4', size: 2048, createdAt: 123, temporary: false });
  });

  it('marks web imports temporary when durable blob storage is unavailable', async () => {
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'web',
      copyToLibrary: jest.fn(),
      saveWebBlob: jest.fn(async () => null),
    });

    const asset = await library.importAudio({ name: 'piano.mp3', uri: 'blob:local', mimeType: 'audio/mpeg' });

    expect(asset.temporary).toBe(true);
    expect(asset.uri).toBe('blob:local');
  });

  it('marks web object URL imports temporary even when a preview URL is created', async () => {
    const library = createImportedAudioLibrary({
      now: () => 123,
      createId: () => 'asset-1',
      platform: 'web',
      copyToLibrary: jest.fn(),
      saveWebBlob: jest.fn(async () => 'blob:preview-url'),
    });

    const asset = await library.importAudio({ name: 'piano.mp3', uri: 'file://picker/piano.mp3', mimeType: 'audio/mpeg' });

    expect(asset).toMatchObject({ id: 'asset-1', uri: 'blob:preview-url', temporary: true });
  });
});
