declare const __dirname: string;
declare function require(moduleName: string): any;

const { createHash } = require('crypto') as any;
const { existsSync, readdirSync, readFileSync, statSync } = require('fs') as any;
const { basename, extname, join, relative, resolve } = require('path') as any;

const projectRoot = resolve(__dirname, '../../..');
const audioAssetsRoot = join(projectRoot, 'assets', 'audio');
const ambientRoot = join(audioAssetsRoot, 'ambient');

function walkFiles(root: string): string[] {
  if (!existsSync(root)) return [];

  return readdirSync(root).flatMap((entry: string) => {
    const path = join(root, entry);
    return statSync(path).isDirectory() ? walkFiles(path) : [path];
  });
}

function releaseAudioReferences(): string[] {
  const sourceRoots = [join(projectRoot, 'src'), join(projectRoot, 'app')];
  const sourceFiles = sourceRoots.flatMap(walkFiles).filter((file) => /\.(ts|tsx)$/.test(file));
  const pattern = /['"](?:\.\.\/)*assets\/audio\/([^'"]+)['"]/g;

  return sourceFiles.flatMap((file) => {
    const source = readFileSync(file, 'utf8');
    return [...source.matchAll(pattern)].map((match) => join(audioAssetsRoot, match[1]));
  });
}

function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

describe('release audio footprint', () => {
  it('keeps source-only MP3 files out of app assets', () => {
    const sourceOnlyMp3s = walkFiles(join(projectRoot, 'assets', 'audio-long-clips'))
      .concat(walkFiles(audioAssetsRoot).filter((file) => extname(file).toLowerCase() === '.mp3'));

    expect(sourceOnlyMp3s.map((file) => relative(projectRoot, file))).toEqual([]);
  });

  it('does not keep duplicate ambient audio files in release assets', () => {
    const byHash = new Map<string, string[]>();

    for (const file of walkFiles(ambientRoot)) {
      if (extname(file).toLowerCase() !== '.m4a') continue;
      const hash = sha256(file);
      byHash.set(hash, [...(byHash.get(hash) ?? []), basename(file)]);
    }

    const duplicates = [...byHash.values()]
      .filter((files) => files.length > 1)
      .map((files) => files.sort());

    expect(duplicates).toEqual([]);
  });

  it('does not bundle unreachable built-in ambience spatial variants', () => {
    const variantFiles = walkFiles(ambientRoot)
      .filter((file) => extname(file).toLowerCase() === '.m4a')
      .map((file) => basename(file))
      .filter((name) => /-(left|right|move)\.m4a$/i.test(name))
      .sort();

    expect(variantFiles).toEqual([]);
  });

  it('does not statically reference built-in ambience spatial variants', () => {
    const variantReferences = releaseAudioReferences()
      .map((file) => relative(projectRoot, file))
      .filter((file) => /-(left|right|move)\.m4a$/i.test(file))
      .sort();

    expect(variantReferences).toEqual([]);
  });

  it('only references bundled audio files that exist', () => {
    const missing = releaseAudioReferences()
      .filter((file) => !existsSync(file))
      .map((file) => relative(projectRoot, file));

    expect(missing).toEqual([]);
  });
});
