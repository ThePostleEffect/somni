# Somni Live Audio Updates Design

**Date:** 2026-06-22
**Status:** Approved for implementation

## Goal

Make in-session audio controls feel continuous. Moving a slider must not restart a sound, snap the volume back to zero, or create an abrupt tonal jump. Ambient loops should be less jarring where code can help, and source files that need replacement should be clearly identified.

## Current Problem

Layer Studio and player controls route most edits through `somniAudioEngine.play(...)`. The engine re-applies fade rules every time, so an already playing layer with `fade: true` can be set back to `0` volume and ramp up again while the listener is only trying to adjust volume.

Binaural tone controls are rendered to cached WAV files. Changing beat or carrier frequency swaps to a different rendered file. Replacing the current source in place produces a sudden tonal change.

The bundled ambient files loop directly. A loop boundary will still be audible if the audio file is short or not seamless. Code can avoid extra restarts and soften source transitions, but it cannot make a badly looped source truly seamless.

## Design

The audio engine remains the single playback boundary. Its `play(session)` behavior becomes live-update aware:

- an already active player with the same source keeps its playback position;
- volume changes ramp from current volume to target volume over a short duration;
- fade-in only applies when a source is newly introduced or replaced, not when the user nudges a slider;
- disabled or removed sources fade down before pausing;
- binaural tone source changes crossfade to a second tone player instead of replacing the active player abruptly;
- imported layers use the same live-update behavior as built-in layers.

The store can keep calling the existing playback path for now. Once the engine no longer restarts retained sources, Layer Studio slider edits become smooth without a broad UI rewrite. A future oscillator-based tone engine can replace rendered WAV crossfades later.

## Loop Harshness

First release code changes should:

- avoid accidental restarts during slider edits;
- crossfade layer source changes such as stereo position or movement where practical;
- keep fade-in/out transitions short and smooth.

Asset quality still matters. The implementation should add an audit document listing current ambient file sizes and the recommendation to replace short or non-seamless loops with longer 60-180 second seamless recordings for release polish.

## Testing

Unit tests should prove:

- volume updates on an already playing layer do not call `replace`, `seekTo`, or create another player;
- retained sources ramp toward the new volume instead of resetting to zero;
- disabled sources fade out before pause;
- changing binaural tone settings creates a second tone player and crossfades instead of replacing the active tone source;
- imported sources follow the same retained-player volume behavior.

Full verification should run Jest, TypeScript, and web export.

## Out Of Scope

- true realtime oscillator synthesis;
- DSP loop repair for bad source files;
- replacing bundled ambient audio files in this pass;
- waveform editing or loop-point authoring tools.
