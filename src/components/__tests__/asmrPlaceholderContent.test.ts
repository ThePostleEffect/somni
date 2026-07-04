import { asmrPlaceholderContent } from '../asmrPlaceholderContent';

describe('ASMR placeholder content', () => {
  it('describes the future ASMR Generator without offering active generation', () => {
    expect(asmrPlaceholderContent.heading).toBe('ASMR Generator');
    expect(asmrPlaceholderContent.supportingLine).toBe('Coming in a future update.');
    expect(asmrPlaceholderContent.description).toContain('A future Somni update');
  });

  it('does not expose unfinished release actions', () => {
    expect(asmrPlaceholderContent.hiddenActionLabels).toEqual(expect.arrayContaining([
      'Create my session',
      'Save plan',
      'Import',
      'Import audio trigger',
    ]));
  });

  it('uses the source artwork ratio so the built-in coming-soon message is not cropped', () => {
    expect(asmrPlaceholderContent.heroResizeMode).toBe('cover');
    expect(asmrPlaceholderContent.heroAspectRatio).toBeCloseTo(941 / 1672, 4);
  });
});
