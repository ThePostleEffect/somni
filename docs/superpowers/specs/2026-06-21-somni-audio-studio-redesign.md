# Somni Audio Studio Redesign

## Problem

The existing implementation presents a premium audio studio but renders four fixed binaural files and four synthetic noise files. Most audio controls do not affect rendering, nine ambient names reuse unrelated sources, journeys do not transition audio stages, and there is no dedicated binaural workspace. That is placeholder behavior, not the requested product.

## Approved Direction

Somni will use a hybrid engine. Binaural audio is rendered locally from the selected base frequency, beat frequency, channel levels, stereo separation, organic drift mode, amount, speed, and randomization. Ambient nature layers use curated real recordings with source and license records; white, pink, and brown noise remain procedural because noise is their intended content. The engine boundary remains replaceable by a native audio graph later.

## Binaural Studio

Add a dedicated `Binaural` tab between Home and Journey. The screen contains:

- A large animated dual-wave visualization: moon blue for the left carrier and lavender for the right carrier. Wave separation and animation speed respond to the current frequencies and playback state.
- Clear left, right, and difference readouts.
- Friendly Delta, Theta, Alpha, Beta, and Gamma range selectors with non-medical descriptions.
- Primary beat and base frequency controls.
- Organic mode selection with drift amount, speed, and randomization.
- An expandable advanced section for stereo separation, channel volumes, master volume, duration, and fade.
- A real play/pause action and save-preset action.

The Home screen remains simple and does not expose raw frequencies. It gains one deliberate entry into the studio rather than additional home-screen sliders.

## Audio Architecture

`renderBinauralWav()` is a pure TypeScript renderer that creates a seamless stereo PCM WAV. It derives instantaneous beat frequency from a smooth periodic modulation function and avoids abrupt jumps. The platform source adapter writes the rendered bytes to the Expo cache on native and creates a Blob URL on web. `SomniAudioEngine` consumes the rendered source and stage scheduler rather than choosing a fixed frequency-band asset.

Journey playback schedules stage changes and crossfades between rendered tone players. Layer players apply real volume and use separate curated sources. Stereo and movement metadata are preserved for a future native spatial mixer; unsupported routing is disclosed rather than shown as working.

## Ambient Sources

Real recordings will cover Rain, Heavy Rain, Ocean Waves, Forest, Wind, River, Fireplace, Fan, and Distant Thunder. Files are normalized, trimmed to useful loop lengths, encoded to a cross-platform format, and crossfaded at their boundaries. `docs/audio-sources.md` records title, creator when required, license, source URL, processing, and the layer mapping. Space Ambience is an authored tonal bed. White, pink, and brown noise use correct spectral synthesis.

## Verification

- Unit tests verify WAV headers, stereo channel difference, requested frequencies, organic modulation bounds, and engine stage scheduling.
- Audio files are inspected with `ffprobe` for codec, channels, sample rate, duration, and loudness.
- Android and web exports must include every source.
- Browser QA verifies the Binaural tab, live control/readout updates, play state, waveform motion, save flow, and responsive layout at 390x844.
- Native audible output remains explicitly unverified until an Android target is available.

