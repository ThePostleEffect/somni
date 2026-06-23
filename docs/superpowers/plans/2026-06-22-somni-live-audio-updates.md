# Somni Live Audio Updates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make slider edits and tone adjustments update live audio smoothly without restarting retained sounds.

**Architecture:** Keep the existing `somniAudioEngine.play(session)` entrypoint, but make it live-update aware. Existing players with unchanged sources keep playback position and receive ramped volume updates; changed tone sources use the existing dual-tone-player crossfade path.

**Tech Stack:** Expo, TypeScript, Jest, Zustand, expo-audio abstraction.

---

### Task 1: Engine Regression Tests

**Files:**
- Modify: `src/audio/__tests__/SomniAudioEngine.test.ts`

- [ ] Add tests proving retained layer volume changes reuse the same player without `replace` or `seekTo`.
- [ ] Add tests proving retained layers do not reset to `0` when `fade: true`.
- [ ] Add tests proving disabled layers fade down before pause.
- [ ] Add tests proving binaural source changes crossfade with a second tone player instead of replacing active tone.
- [ ] Run `npm test -- src/audio/__tests__/SomniAudioEngine.test.ts` and confirm the new tests fail.

### Task 2: Live-Aware Engine

**Files:**
- Modify: `src/audio/SomniAudioEngine.ts`

- [ ] Track whether each player was already active before the current `play(session)` call.
- [ ] For retained same-source ambient/imported players, ramp from current volume to target volume and do not apply fade-in.
- [ ] For new or source-changed ambient/imported players, apply existing fade-in behavior.
- [ ] For disabled/removed players, ramp current volume to `0` over a short duration and pause on completion.
- [ ] For tone setting changes, call `startTone(..., true)` when the resolved source differs from the active tone source.
- [ ] Run focused engine tests until green.

### Task 3: Store Regression Coverage

**Files:**
- Modify: `src/store/__tests__/layerStudioStore.test.ts`

- [ ] Add a test proving a Layer Studio slider edit while previewing reuses the engine playback path with updated volume.
- [ ] Run `npm test -- src/store/__tests__/layerStudioStore.test.ts`.

### Task 4: Ambient Loop Audit

**Files:**
- Create: `docs/audio-loop-audit.md`

- [ ] Document that code now avoids avoidable restarts, but source loops still need longer seamless release assets.
- [ ] List current ambient files by family and file size.
- [ ] Recommend 60-180 second seamless source replacements for the first release.

### Task 5: Verification

- [ ] Run `npm test`.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run export:web`.
- [ ] Commit the implementation.

## Self-Review

This plan covers the approved scope: smooth live slider changes, crossfaded tone changes, reduced avoidable loop harshness, and a clear asset-quality boundary. It intentionally excludes realtime oscillator synthesis and replacing audio assets.
