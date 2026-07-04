# Audio Architecture

Release note: this document describes the audio behavior expected in the current release. ASMR generation, ASMR trigger scheduling, microphone capture, and AI whisper audio are future work and are not available in the release app.

## Audio Engine

`src/audio/SomniAudioEngine.ts` is the tested orchestration boundary between session state and rendering. `src/audio/nativeAudioEngine.ts` connects it to Expo Audio, `src/audio/binauralRenderer.ts` renders settings-driven stereo PCM, and `src/audio/audioAssets.ts` selects the bundled offline ambience sources.

The current implementation:

1. Renders the left channel at `baseHz` and the right channel at the separated `baseHz + beatHz` target.
2. Applies smooth periodic frequency drift for Gentle, Natural, and Dream modes without discontinuous jumps.
3. Includes base frequency, beat frequency, organic settings, stereo separation, left/right gain, and master gain in the render cache key.
4. Plays multiple ambient recordings concurrently with per-layer volume using one bundled release asset per ambience.
5. Applies layer fade-in, Journey stage scheduling, and two-second crossfades between rendered tones.
6. Uses a short local cue for breathing guidance when Audio or Both is selected.

The renderer produces finite, smoothly repeatable 20-second tone buffers so it works in Expo Go, on web, and in offline native builds. A later native graph can replace `createRenderedToneSource` with continuous oscillators and programmable panners while preserving the session and orchestration contracts. That native graph is also the appropriate place for lock-screen transport metadata and sample-accurate equal-power automation.

## Imported Audio Boundary

Imported/custom audio is not part of the current release UI. Native imports would need to resolve to app-managed local audio before they are reused in sessions. On web, imported audio should be treated as preview-only unless durable browser storage is implemented and verified. Release documentation should not promise durable web imported-audio playback.

## ASMR Boundary

The current ASMR tab is a coming-soon placeholder. It does not generate ASMR audio, schedule triggers, import trigger files, or save playable ASMR sessions.

A future provider may receive a structured ASMR request, render clips, return asset URIs, and cache completed audio locally, but that provider is outside the current release scope.
