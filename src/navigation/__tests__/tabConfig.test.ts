import { mainTabs } from '../tabConfig';

describe('mainTabs', () => {
  it('combines sound layering into Journey instead of exposing Layers as a main tab', () => {
    expect(mainTabs.map((tab) => tab.name)).toEqual(['index', 'binaural', 'journey', 'asmr', 'favorites']);
    expect(mainTabs.some((tab) => tab.name === 'layers')).toBe(false);
  });
});
