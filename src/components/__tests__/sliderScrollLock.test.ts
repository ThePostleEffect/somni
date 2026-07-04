import { createSliderScrollLockHandlers, shouldEnableScroll } from '../sliderScrollLock';

describe('slider scroll lock', () => {
  it('disables screen scrolling while a slider is being dragged', () => {
    expect(shouldEnableScroll(false)).toBe(true);
    expect(shouldEnableScroll(true)).toBe(false);
  });

  it('creates slider handlers that track active slider dragging', () => {
    const setSliding = jest.fn();
    const handlers = createSliderScrollLockHandlers(setSliding);

    handlers.onSlidingStart();
    handlers.onSlidingComplete();

    expect(setSliding).toHaveBeenNthCalledWith(1, true);
    expect(setSliding).toHaveBeenNthCalledWith(2, false);
  });
});
