# Somni Audio Studio Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace placeholder audio with a real parameter-driven binaural studio and curated ambient recordings.

**Architecture:** A pure PCM renderer creates seamless stereo WAV data from `BinauralSettings`. Platform source adapters expose the bytes to Expo Audio, while the existing engine coordinates tone, ambient, pause, stop, and journey stage transitions.

**Tech Stack:** React Native, Expo Router, TypeScript, Zustand, Expo Audio, Expo FileSystem, FFmpeg, Jest

---

### Task 1: Parameter-Driven Binaural Renderer

**Files:** `src/audio/__tests__/binauralRenderer.test.ts`, `src/audio/binauralRenderer.ts`

- [ ] Write failing tests for RIFF/WAVE format, stereo output, base/beat channel frequencies, deterministic organic drift, and bounded samples.
- [ ] Run the focused test and confirm the renderer is missing.
- [ ] Implement 22.05 kHz, 16-bit stereo rendering with harmonic tone shaping and smooth periodic drift.
- [ ] Run the focused test and full suite with zero failures.

### Task 2: Platform Audio Source And Engine

**Files:** `src/audio/renderedToneSource.ts`, `src/audio/SomniAudioEngine.ts`, `src/audio/nativeAudioEngine.ts`, `src/audio/__tests__/SomniAudioEngine.test.ts`

- [ ] Add a failing engine test proving the full binaural settings object reaches the source renderer.
- [ ] Add Expo FileSystem and implement native cache plus web Blob source creation.
- [ ] Replace fixed band assets with the rendered tone source and retain immediate user-gesture playback.
- [ ] Add stage scheduling and crossfade tests, then implement the scheduler.

### Task 3: Curated Ambient Library

**Files:** `assets/audio/ambient/*`, `src/audio/audioAssets.ts`, `docs/audio-sources.md`

- [ ] Select source recordings with Public Domain, CC0, or documented compatible licenses.
- [ ] Normalize, trim, loop-crossfade, and encode distinct cross-platform files with FFmpeg.
- [ ] Map every nature layer to an appropriate recording; synthesize only white, pink, brown, and authored space beds.
- [ ] Validate each delivered asset with `ffprobe` and document provenance.

### Task 4: Binaural Studio Product Surface

**Files:** `app/(tabs)/binaural.tsx`, `app/(tabs)/_layout.tsx`, `src/components/BinauralWaveform.tsx`, `src/store/useSomniStore.ts`, `src/domain/types.ts`

- [ ] Add a six-tab mobile navigation model with Binaural visible and Settings accessible from the Home profile control.
- [ ] Build the animated dual-wave visualization and frequency readouts.
- [ ] Bind range, base, beat, organic, drift, channel, master, duration, and fade controls to a real draft session.
- [ ] Implement play/pause and saved-preset actions using the same structured session objects as Home and Journey.

### Task 5: Integration And Honest Capability States

**Files:** `app/(tabs)/index.tsx`, `app/player.tsx`, `app/(tabs)/layers.tsx`, `README.md`, `docs/audio-architecture.md`

- [ ] Add a clear Home entry into Binaural Studio without exposing raw frequency controls.
- [ ] Make player organic and advanced controls update active audio rather than local labels.
- [ ] Remove or label unsupported panning/movement behavior until the native mixer implements it.
- [ ] Document the real engine, remaining native-only boundary, and testing commands.

### Task 6: Verification

**Files:** `docs/audio-studio-fidelity-ledger.md`

- [ ] Run Jest, TypeScript, web export, and Android export.
- [ ] Inspect all audio assets with `ffprobe`.
- [ ] Browser-test Home to Binaural, controls, play/pause, waveform motion, and save at 390x844 and desktop.
- [ ] Compare the latest implementation screenshot with the accepted Somni visual system using `view_image` and resolve all material drift.

