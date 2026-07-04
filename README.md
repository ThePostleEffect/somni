# Somni

Somni is a local-first sleep audio app built with Expo, React Native, TypeScript, Expo Router, Zustand, and AsyncStorage.

## Current Release Scope

Somni currently includes:

- Home presets for Sleep, Deep Sleep, Relaxation, Meditation, Focus, Study, Creativity, and Anxiety Relief.
- A Sounds popup for previewing bundled release sounds without building a Journey.
- Binaural Studio with an animated stereo wave display, band presets, live frequency controls, wave type, pulse shape, blend/warmth tone shaping, and saved preset support.
- Journey sessions with editable stages, stage-level sound settings, preset journeys, custom saved journeys, and start playback.
- Favorites for saved sessions and journeys.
- Bundled offline ambience: Rain, Heavy Rain, Ocean Waves, Forest, River, Fireplace, Space Ambience, Thunder Storm, and White Noise.
- Settings for app theme selection.
- A visible ASMR tab that is a polished coming-soon placeholder for a future ASMR Generator.
- Persistent local app state through Zustand and AsyncStorage.

## Not In This Release

These are not current release features:

- ASMR generation, ASMR planning, ASMR trigger scheduling, imported ASMR trigger playback, or saving playable ASMR sessions.
- Imported/custom audio workflows. Import Sound is not part of the current release UI, and web imported audio should not be treated as durable unless browser storage is implemented and verified in a future pass.
- Listening history, rhythm statistics, sleep journal, cloud sync, accounts, or backend services.
- Medical, therapeutic, or diagnostic outcomes.

## Audio Scope

Somni uses bundled local audio for release ambience and procedural/generated sources for tone-oriented playback where supported. Built-in sessions and journeys should not depend on remote audio, temporary imports, or blob URLs.

Binaural tone playback is intended for headphones. Frequency labels describe common sleep-audio design ranges only; Somni does not make medical claims.

On web, Space Ambience uses a procedural ambience player. Other bundled ambience uses local AAC assets with engine-managed looping/crossfade behavior.

Source and processing notes are in [docs/audio-sources.md](docs/audio-sources.md) and [docs/audio-asset-diagnostics.md](docs/audio-asset-diagnostics.md).

## ASMR Status

The ASMR tab is intentionally visible as a coming-soon screen. It explains a future Somni update where a user may describe triggers, mood, voice style, pace, topic, and atmosphere to generate a personalized sleep-focused ASMR experience.

The current app does not generate ASMR audio, does not expose a planner workflow, and does not save playable ASMR sessions.

## Run

```powershell
npm install
npm start
```

Use `a` for Android, `w` for web, or scan the Expo QR code. An iOS simulator requires macOS; iOS device testing works through Expo Go or an EAS development build.

## Checks

```powershell
npm test
npm run typecheck
npm run export:web
```

## Privacy

Somni uses no authentication and sends no session data to a server. Sessions, favorites, settings, and locally managed app state stay on the device/browser storage available to the app.

## Public Pages

The existing GitHub Pages policy and support pages are kept in this repository:

- Privacy Policy: `https://thepostleeffect.github.io/somni/privacy/`
- Support: `https://thepostleeffect.github.io/somni/support/`
- Terms: `https://thepostleeffect.github.io/somni/terms/`
