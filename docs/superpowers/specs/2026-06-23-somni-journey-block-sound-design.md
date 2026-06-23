# Somni Journey Block Sound Design

## Problem

Journey currently lets users rename stages, change durations, adjust the stage beat, add a stage, remove a stage, and save a custom journey. The timeline nodes are visually clear, but each block is only metadata. Users cannot define what ambience, imported audio, or detailed binaural settings should play during a specific block.

The goal is to make Journey blocks feel like editable sound scenes: each block should define what the listener hears during that section, and useful blocks should be reusable later.

## Design Direction

Use a focused Journey Block editor rather than opening the full Layer Studio. Layer Studio remains the full-session mix workspace. Journey gets a smaller per-block editor that uses the same audio concepts: binaural tone, built-in ambience, imported layers, volume, stereo position, movement, and fade.

This keeps Journey calm and timeline-first while still making it powerful.

## User Experience

The Journey timeline remains the main screen. Each stage card becomes tappable outside the text field and stepper controls. Tapping a stage opens a block editor panel.

The block editor shows:

- Block name
- Duration
- Short description
- Binaural enabled toggle
- Carrier tone, beat frequency, and tone volume
- Built-in ambience list with enable, volume, stereo, movement, and fade controls
- Imported sound list once imported sounds are available in the app state
- Save block template action
- Apply changes action

The timeline card should summarize the block's sound content so users do not need to open every block to remember what it contains. A compact summary can show labels such as `Theta tone`, `Rain`, `Pink Noise`, and `2 custom sounds`.

## Data Model

Extend `SessionStage` with optional block-level audio fields:

- `binauralEnabled?: boolean`
- `binaural?: BinauralSettings`
- `ambientLayers?: AmbientLayer[]`
- `importedLayers?: ImportedMixSource[]`

When a stage lacks these fields, playback falls back to the parent journey session settings. This preserves existing presets and old saved journeys.

Add a saved block template model:

- `id`
- `name`
- `durationMinutes`
- `description`
- `binauralEnabled`
- `binaural`
- `ambientLayers`
- `importedLayers`
- `createdAt`
- `updatedAt`

Store saved block templates in the persisted Somni store. Templates are not full sessions; they are reusable timeline blocks.

## Playback Behavior

Journey playback should resolve the active stage from elapsed time. At each stage boundary, the engine should apply that stage's block-level audio if present:

- Binaural settings update through the existing live tone path.
- Ambient layers update through the existing retained-player volume ramp behavior.
- Removed layers fade down rather than cutting out.
- Imported layers are resolved through the existing managed audio asset mapping.

The engine should continue to support old journeys where only `beatHz` differs per stage.

## Implementation Boundaries

Add pure helpers before UI work:

- Create a stage audio resolver that merges session defaults with optional stage overrides.
- Create helpers to build a new default Journey stage with copied audio defaults.
- Create helpers to convert a stage to and from a saved block template.
- Add tests for fallback behavior, stage override behavior, and saved template round trips.

The UI should avoid duplicating the full Layer Studio. Shared domain helpers can be reused, but Journey should have its own compact block editor component.

## Error Handling

If a block disables binaural and all layers, allow saving but label it as `Silent block`. This can be useful for fade-outs or pauses, but the UI should make it explicit.

If an imported sound is missing from managed assets, show it in the block editor as unavailable and omit it from playback until the user reimports or removes it.

If all blocks are deleted, prevent saving and show the existing requirement that a journey needs at least one stage.

## Testing

Add unit tests for:

- Stage audio fallback to parent journey settings.
- Stage-level binaural and layer overrides.
- Stage template save and apply behavior.
- Journey playback source resolution across stage boundaries.
- Existing journey presets remaining valid without block-level fields.

Add focused UI/store tests for:

- Tapping a block selects it for editing.
- Applying block edits updates only that block.
- Saving a block template stores it and makes it available for quick add.
- Adding a saved block template creates a new timeline stage with copied sound settings.

## First Implementation Scope

The first implementation should include:

- Tappable Journey timeline blocks.
- Compact block editor for name, duration, description, binaural controls, and built-in ambience.
- Saved block templates.
- Playback support for per-block binaural and built-in ambience.

Imported sounds should use the same model and can be surfaced in the editor if the existing imported asset state is ready. If that adds too much UI risk, keep imported-layer playback support in the data helpers and expose the imported-sound controls in the next pass.
