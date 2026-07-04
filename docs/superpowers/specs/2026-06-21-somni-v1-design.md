# Somni V1 Design

## Product Boundary

Somni V1 is a local-first Expo application that turns reusable structured sessions into a calm beginner experience and an editable enthusiast studio. It includes functional Simple, Journey, Layers, Organic, Breathing, ASMR, Favorites, tracking, and settings surfaces without authentication, payments, a backend, or medical claims.

The app simulates session progression and plays bundled offline binaural and ambient loops through a modular audio adapter. Fully continuous frequency synthesis, microphone capture, and AI voice generation remain explicit native/provider extension points.

## Architecture

- Expo Router owns tabs and modal/detail routes.
- Zustand with AsyncStorage persistence owns presets, favorites, playback, settings, user triggers, history, and journal entries.
- Domain modules define `SomniSession`, journey stages, layers, breathing programs, ASMR plans, and tracking summaries.
- A deterministic timeline engine resolves the active stage and progress.
- A tested `SomniAudioEngine` isolates playback orchestration from Expo Audio and bundled sources.
- Seed data creates every built-in preset from the same structured session types used by saved sessions.

## Experience

The default Home screen asks how the user wants to feel, highlights one large Sleep session, exposes secondary presets in compact rows, and keeps raw frequencies hidden. Starting a preset opens a polished player with duration, ambient choice, fade, favorite, breathing, organic, and expandable advanced controls.

Journey uses an editable vertical timeline. Layers uses open mixer rows rather than a dense audio workstation. ASMR converts a prompt plus voice, triggers, and comfort filters into a deterministic structured plan that can be saved. Favorites combines saved sessions by category. Settings exposes defaults, comfort filters, import/export guidance, local history controls, and tracking.

## Visual System

The accepted concept is `design/somni-concept.png`. The background is near-black navy `#070A16`; primary surfaces use `#12172B`; text is `#F6F4FF`; muted text is blue-gray; lavender `#A89BFF` is the primary accent and moon blue `#71C7EC` is secondary. Surfaces use 20-24 pixel radii, hairline translucent borders, minimal gradients, large touch targets, and thin outline icons. The active session alone receives the luminous orb motif.

## Data And Errors

All generated and edited sessions are validated at domain boundaries. Invalid durations are clamped; empty journeys cannot be saved; comfort filters override conflicting ASMR triggers. Persistence failures retain in-memory state and surface a non-blocking message. Audio failure never loses a saved session and returns the UI to a stopped state.

## Testing

Unit tests cover timeline resolution, ASMR planning and comfort-filter conflicts, preset/session construction, and tracking summaries. TypeScript and Expo lint validate routes and components. Web and Android-sized browser smoke tests cover navigation, preset playback state, journey editing, layer controls, ASMR generation, breathing animation, favorites, and settings.
