import { somniWebGestureCss } from '../webGestureGuards';

describe('web gesture guards', () => {
  it('disables browser horizontal overscroll while preserving vertical page movement', () => {
    expect(somniWebGestureCss).toContain('overscroll-behavior-x: none');
    expect(somniWebGestureCss).toContain('touch-action: pan-y');
  });

  it('prevents web sliders from triggering browser gestures while dragging', () => {
    expect(somniWebGestureCss).toContain('input[type="range"]');
    expect(somniWebGestureCss).toContain('[role="slider"]');
    expect(somniWebGestureCss).toContain('touch-action: none');
    expect(somniWebGestureCss).toContain('user-select: none');
  });
});
