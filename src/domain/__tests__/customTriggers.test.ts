import { customTriggerFromAsset } from '../customTriggers';

describe('customTriggerFromAsset', () => {
  it('creates playable local trigger metadata from a selected audio file', () => {
    expect(customTriggerFromAsset({ name: 'Soft Brushes.m4a', uri: 'file:///cache/brushes.m4a' }, 2, 42)).toEqual({
      id: 'custom-42',
      name: 'Soft Brushes',
      category: 'Imported audio',
      uri: 'file:///cache/brushes.m4a',
      volume: 0.5,
      stereo: 'center',
      loopable: true,
    });
  });
});
