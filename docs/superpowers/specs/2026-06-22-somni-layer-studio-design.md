# Somni Layer Studio Design

**Date:** 2026-06-22
**Status:** Approved concept, pending written-spec review

## Goal

Turn the Layers tab into a complete soundscape workspace where a listener can combine Somni's built-in ambience, an optional binaural tone, and imported audio; hear the mix while editing it; and save an exact, replayable copy.

The implementation must use real audio sources. A label such as `whispering` or `page turning` is not an audio source and must never be presented as playable unless a bundled, imported, or generated audio file exists for it.

## User Experience

### Studio Transport

The top of the Layers screen contains a prominent studio transport that remains easy to reach before the long layer list. It shows:

- the current mix name, defaulting to `Untitled mix`;
- the number of enabled audio sources;
- Play/Pause and Stop controls;
- a `Save Mix` action;
- a compact playback state such as `Ready`, `Playing`, `Paused`, or an error message.

Play is disabled until the draft contains at least one audible source: an enabled ambient or imported layer, or an enabled binaural tone. Changing an enabled source's volume, stereo position, movement mode, or binaural settings while previewing updates the audible mix without requiring the listener to restart it.

Stopping resets the preview to its beginning. Pausing preserves the draft and playback identity.

### Built-In Layers

The existing ambient catalog remains the primary mixer list. Each source supports:

- enabled/disabled state;
- independent volume;
- left, center, or right placement;
- optional stereo movement;
- optional fade-in where supported by the current engine.

The current global theme controls all colors and decorative styling. Night Observatory remains the default appearance.

### Optional Binaural Tone

A separate Binaural Tone card provides an explicit on/off switch. When off, preview and saved playback contain no tone player. When on, the card exposes the existing Somni binaural settings through a compact preset-first interface, with access to carrier frequency, beat frequency, master volume, and organic movement settings.

The initial Layer Studio implementation reuses the existing binaural renderer and its tested settings contract. Headphone guidance remains visible because binaural separation depends on stereo listening.

### Imported Audio

`Import Sound` opens the platform audio document picker. A successful import becomes a custom layer with the same enable, volume, and stereo controls as a built-in layer, plus:

- the original display name;
- a `Your sound` badge;
- loop on/off control, defaulting to on;
- remove-from-draft action.

On iOS and Android, accepted files are copied from picker cache into a Somni-owned document directory before they are added to the reusable library. On web, durable imported audio is stored as browser-managed binary data rather than a temporary object URL. The persisted mix stores a stable asset identifier and metadata, while the playback adapter resolves that identifier to a platform-appropriate URI.

If durable browser storage is unavailable, Somni may preview the selected file but must clearly mark it as temporary and prevent a misleading durable save.

Imports use `audio/*`. Unreadable, unsupported, missing, or deleted files produce an inline error and do not silently fall back to another sound.

### Saving And Replaying

`Save Mix` opens a focused naming panel. The listener supplies a name and may keep the app's default duration and fade settings. Saving creates a `layers` session containing a snapshot of:

- every built-in layer's enabled state and audio controls;
- every imported layer and its stable asset identifier;
- whether the binaural tone is enabled and its complete settings;
- duration and fade settings;
- display metadata used by Favorites and the player.

Saving does not flatten or render the mix into a new audio file. It saves a reproducible multi-source configuration so controls remain editable and the app avoids expensive audio export work.

Saved mixes appear in Favorites and can be started from there. Playback must use the saved mix snapshot, never the current Layer Studio draft. Loading or editing one saved mix must not mutate another saved mix.

## Architecture

### Domain Model

Add a dedicated Layer Studio draft and explicit source identity instead of treating the global ambient catalog as every session's playback state.

The domain separates:

- `BuiltInMixSource`, resolved through bundled Somni audio assets;
- `ImportedMixSource`, resolved through the managed asset library;
- `LayerMixDraft`, containing editable sources, optional binaural configuration, duration, and fade;
- the persisted `SomniSession` snapshot used for Favorites and normal playback.

The session contract gains an explicit `binauralEnabled` value. It defaults to true for existing sessions during migration so current presets do not lose their tone. Layer Studio drafts can set it to false.

Imported-source metadata must include a stable id, name, asset id, volume, stereo position, movement/loop behavior where supported, and enabled state. Do not infer imported files from ASMR trigger-name strings.

### Audio Engine

The audio engine remains the single orchestration boundary. Its play contract is extended to:

- skip tone creation when `binauralEnabled` is false;
- resolve and play built-in and imported sources concurrently;
- pause sources removed or disabled during live preview;
- reuse active players where their source is unchanged;
- honor saved-session source snapshots;
- report source-specific failures to the store.

Preview and saved playback use the same engine path. There is no fake preview mode and no hidden placeholder tone.

### Asset Library

A small platform adapter owns imported audio persistence and resolution:

- `importAudio(pickerAsset)` validates and stores the file;
- `resolveAudio(assetId)` returns a playable source for the current platform;
- `removeAudio(assetId)` deletes an unreferenced managed file;
- asset metadata persists separately from transient player instances.

Deletion is reference-aware: removing a source from the current draft does not delete a file still used by a saved mix. Physical cleanup occurs only when no draft, saved mix, or custom audio library entry references the asset.

### Store Responsibilities

The store owns the current draft, preview status, save/load actions, and audio errors. Required actions include:

- updating draft built-in, imported, and binaural settings;
- importing and removing custom audio;
- starting, pausing, and stopping Layer Studio preview;
- saving a uniquely identified mix snapshot;
- starting a saved session from its own data.

The existing behavior that replaces every session's `ambientLayers` with global `state.layers` must be removed. Built-in presets may intentionally opt into the current global ambience only if that behavior is explicitly represented; saved Layer Studio sessions always use their own snapshot.

## ASMR Boundary

The current ASMR generator creates a descriptive plan and saves trigger names, but it does not synthesize whispering, speaking, page turns, or other named sounds. Imported ASMR trigger files are real local audio, but they are not currently scheduled by the session audio engine.

This Layer Studio work does not claim to generate whispering. It may make existing imported audio available as a custom layer once it has been migrated into the managed asset library. Actual voice generation, bundled ASMR recordings, and stage-based ASMR trigger scheduling require a separate design and implementation.

Until then, the ASMR screen must describe generated output as a plan rather than imply that saving it creates playable whisper audio. Any save or preview control that cannot produce real sound should be relabeled, disabled, or accompanied by an explicit limitation.

## Error Handling

- Empty draft: preview disabled with `Add or enable a sound to begin`.
- Import cancelled: no state change and no error.
- Unsupported or unreadable file: reject the import with a specific message.
- Missing persisted file: keep the saved mix intact, identify the unavailable source, and play remaining available sources.
- Audio permission or initialization failure: stop preview state and show the engine error near the transport.
- Partial source failure: report the failed source by name while allowing valid sources to continue when the platform permits it.
- Save failure: retain the draft and imported assets so the listener can retry.

## Accessibility And Mobile Layout

- Every transport and mixer action has an explicit accessibility label and role.
- Playback state is announced without relying only on color or animation.
- Touch targets are at least 44 points.
- The studio transport and imported-source controls remain fully visible at narrow mobile widths.
- Long filenames truncate visually but remain available to accessibility services.
- Reduced-motion settings disable decorative motion without changing audio movement controls.

## Testing And Verification

### Unit Tests

- ambient-only preview creates no tone player;
- binaural-enabled preview creates one tone plus enabled sources;
- imported source ids resolve to their actual URI/blob source;
- live edits pause removed sources and update retained sources;
- saved mixes replay their stored snapshot rather than the current draft;
- persistence migration keeps binaural enabled for existing sessions;
- empty drafts cannot begin preview;
- failed imports do not create library entries.

### Integration Tests

- import a real supported audio file, mix it with a built-in layer, preview both, pause, resume, and stop;
- enable a binaural tone and verify that it joins the same mix;
- save the mix, change the draft, then start the saved mix from Favorites and verify the saved configuration is restored;
- reload the app and verify imported audio remains available on supported persistent platforms;
- verify missing-file and unsupported-file messages.

### UI Verification

Verify the Layers screen in the in-app browser and at a narrow mobile viewport. Confirm that the transport, binaural controls, import action, custom layer row, save panel, errors, and active states remain visible and usable in all three Somni themes.

## Out Of Scope

- rendering or exporting a flattened audio file;
- cloud synchronization of uploaded audio;
- microphone recording;
- AI voice or whisper generation;
- ASMR stage scheduling;
- waveform editing, trimming, or mastering imported files;
- sample-accurate professional mixing automation.

These can build on the Layer Studio and managed asset contracts later without weakening the first complete preview-and-save workflow.
