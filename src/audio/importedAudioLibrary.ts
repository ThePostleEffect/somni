import type { DocumentPickerAsset } from 'expo-document-picker';
import type { ManagedAudioAsset } from '../domain/types';

type PickerAudioAsset = Pick<DocumentPickerAsset, 'name' | 'uri' | 'mimeType' | 'size' | 'file'>;

export interface ImportedAudioLibraryDeps {
  now(): number;
  createId(): string;
  platform: 'native' | 'web';
  copyToLibrary(sourceUri: string, assetId: string, name: string): Promise<string>;
  saveWebBlob(assetId: string, asset: PickerAudioAsset): Promise<string | null>;
}

function isAudioAsset(asset: Pick<DocumentPickerAsset, 'name' | 'mimeType'>): boolean {
  const mimeType = asset.mimeType ?? '';
  const name = asset.name.toLowerCase();
  return mimeType.startsWith('audio/') || /\.(m4a|mp3|wav|aac|ogg|flac)$/i.test(name);
}

export function createImportedAudioLibrary(deps: ImportedAudioLibraryDeps) {
  return {
    async importAudio(asset: PickerAudioAsset): Promise<ManagedAudioAsset> {
      if (!isAudioAsset(asset)) throw new Error('Please choose an audio file.');
      const id = deps.createId();
      if (deps.platform === 'web') {
        const previewUri = await deps.saveWebBlob(id, asset);
        const uri = previewUri ?? asset.uri;
        return {
          id,
          name: asset.name,
          uri,
          mimeType: asset.mimeType,
          size: asset.size,
          createdAt: deps.now(),
          temporary: true,
        };
      }
      const uri = await deps.copyToLibrary(asset.uri, id, asset.name);
      return { id, name: asset.name, uri, mimeType: asset.mimeType, size: asset.size, createdAt: deps.now(), temporary: false };
    },
  };
}

function extensionFor(name: string): string {
  const match = name.match(/\.[a-z0-9]+$/i);
  return match?.[0] ?? '.m4a';
}

async function copyToLibrary(sourceUri: string, assetId: string, name: string): Promise<string> {
  const FileSystem = require('expo-file-system/legacy') as typeof import('expo-file-system/legacy');
  const root = FileSystem.documentDirectory;
  if (!root) throw new Error('Somni audio storage is unavailable on this platform.');
  const directory = `${root}somni/imported-audio/`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  const destination = `${directory}${assetId}${extensionFor(name)}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destination });
  return destination;
}

const webBlobs = new Map<string, string>();

async function saveWebBlob(assetId: string, asset: PickerAudioAsset): Promise<string | null> {
  if (!asset.file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  const url = URL.createObjectURL(asset.file);
  webBlobs.set(assetId, url);
  return url;
}

export const importedAudioLibrary = createImportedAudioLibrary({
  now: () => Date.now(),
  createId: () => `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  platform: typeof document === 'undefined' ? 'native' : 'web',
  copyToLibrary,
  saveWebBlob,
});
