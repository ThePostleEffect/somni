export const somniWebGestureStyleId = 'somni-web-gesture-guards';

export const somniWebGestureCss = `
html,
body,
#root {
  overscroll-behavior-x: none;
  overflow-x: hidden;
}

body {
  touch-action: pan-y;
}

input[type="range"],
[role="slider"] {
  touch-action: none;
  user-select: none;
}
`;
