# Somni Ambient Loop Audit

**Date:** 2026-06-22

## Summary

The live audio update fix prevents avoidable restarts during slider edits, layer toggles, and binaural tone changes. That addresses the app-created part of the jarring sound shifts.

Loop harshness can still come from the source files themselves. If an ambient file is short, has a transient at the loop point, or does not begin and end at compatible amplitude/noise texture, the listener will still hear the repeat. Code cannot fully repair that without DSP loop authoring or replacing the source.

For first release polish, replace or extend the bundled ambience with seamless 60-180 second loops.

## Current Bundled Families

Each family currently has center, left, right, and movement variants:

| Family | Approx file sizes |
| --- | --- |
| Rain | 336-484 KB |
| Heavy Rain | 331-494 KB |
| Ocean Waves | 329-490 KB |
| Forest | 329-495 KB |
| Wind | 333-490 KB |
| River | 333-497 KB |
| Fireplace | 341-500 KB |
| Fan | 331-491 KB |
| Space Ambience | 482-516 KB |
| Distant Thunder | 330-489 KB |
| Brown Noise | 488-490 KB |
| Pink Noise | 488-490 KB |
| White Noise | 488-490 KB |

The local environment did not expose `ffprobe`, so this audit records file-size evidence rather than exact durations. The file sizes are small enough that these should be treated as prototype loops until duration and loop-point quality are verified.

## Release Asset Recommendation

For each ambient family:

- use 60-180 second source recordings;
- render center, left, right, and movement variants from the same source bed;
- avoid obvious repeating events near the loop boundary;
- apply short equal-power crossfades when authoring the loop;
- verify the exported file by listening through at least 3 repeat cycles on headphones;
- keep noise layers such as brown, pink, and white noise mathematically continuous or generated long enough that repeat detection is unlikely.

## Code Boundary

The engine now handles:

- retained-source volume ramps instead of restarts;
- fade-out before pausing removed sources;
- crossfaded binaural tone source changes;
- existing-player reuse so playback position is preserved.

The engine does not yet do:

- realtime oscillator synthesis for binaural tones;
- loop-point detection;
- waveform editing;
- automatic repair of bad ambient files.
