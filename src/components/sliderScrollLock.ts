export function shouldEnableScroll(sliderDragging: boolean) {
  return !sliderDragging;
}

export function createSliderScrollLockHandlers(setSliderDragging: (dragging: boolean) => void) {
  return {
    onSlidingStart: () => setSliderDragging(true),
    onSlidingComplete: () => setSliderDragging(false),
  };
}
