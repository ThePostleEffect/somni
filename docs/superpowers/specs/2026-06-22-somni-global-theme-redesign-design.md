# Somni Global Theme Redesign

## Product Goal

Redesign Somni as a calm, premium sleep studio whose visual presentation supports winding down at the end of the day. Replace the current repeated-card presentation with stronger hierarchy, more open composition, atmospheric artwork, and one obvious next action per screen. Preserve the existing audio, session, persistence, and navigation behavior unless a UI change requires a narrowly scoped interaction repair.

Somni will ship with three complete visual themes:

1. **Night Observatory**: the default. Near-black navy, moonlit lavender, deep indigo, and cool blue. It should feel like the day has ended and it is time to mellow out.
2. **Ember Dusk**: charcoal-plum, muted aubergine, clay, dim amber, and dusty rose. It should feel intimate and warmly nocturnal.
3. **Misted Dawn**: desaturated sage, moon-gray, blue-green, charcoal, and restrained lavender. It should feel soft and atmospheric without becoming bright or clinical.

Approved Home references:

- `design/themes/night-observatory-home.png`
- `design/themes/ember-dusk-home.png`
- `design/themes/misted-dawn-home.png`

## Theme Behavior

Theme selection is global. Settings presents the three choices with visual previews, names, short descriptions, and an unmistakable selected state. Changing the theme updates the entire application immediately and persists through Zustand and AsyncStorage. Night Observatory is the default for new and migrated installations.

The app uses one component tree and one interaction model. Themes do not duplicate screens. A typed theme registry supplies:

- background, elevated surface, soft surface, text, muted text, divider, accent, secondary accent, danger, and control colors
- screen and hero gradients
- display and interface typography roles
- surface opacity, border, radius, and shadow treatment
- status-bar appearance
- theme-specific hero and thumbnail assets
- icon and waveform accent treatment

Every route consumes the active theme through a provider and `useSomniTheme()` hook. Components must not import a fixed global color object after migration.

## Shared Experience

The visual system prioritizes content in this order:

1. Screen purpose and current state
2. One primary action
3. Immediate choices or controls
4. Advanced controls and secondary information

Spacing, alignment, typography, artwork, and dividers create hierarchy before borders and surfaces. Normal lists remain grouped lists rather than collections of individual cards. Surfaces are reserved for independent objects such as the active session, a journey stage, or a generated ASMR plan. Controls remain code-native and fully interactive.

The bottom navigation uses Home, Journey, Layers, ASMR, and Favorites. Binaural Studio remains a prominent Home/Studio destination. Settings remains available from the profile/appearance control. The mini player sits directly above navigation when a session is active and adopts the selected theme.

## Route Design

### Home

Home is rebuilt from the approved concepts. The upper portion combines the Somni wordmark, evening greeting, and a dominant Tonight session with themed artwork and one large play action. Deep Sleep, Relaxation, Meditation, and Focus appear as an open ritual rail or divided list appropriate to the active theme, not a grid of boxed cards. A concise Studio destination introduces Binaural, Journey, Layers, breathing, and ASMR without competing with Tonight.

### Player

The Player uses theme artwork as an atmospheric backdrop while keeping transport and session identity readable. The primary play/pause control, real progress treatment, favorite action, duration, fade, and quick ambient controls stay visually close to the active session. Organic and advanced frequency controls remain progressively disclosed. The redesign must not preserve hardcoded elapsed-time or progress visuals.

### Binaural Studio

The stereo waveform is the main object. Each theme changes its backdrop, waveform colors, glow, dividers, and control surfaces while preserving frequency readability. Range selection becomes a restrained segmented rail. Advanced controls remain collapsed by default.

### Journey

Journey uses a continuous vertical path rather than disconnected cards. Stages share a clear time, name, target frequency, and editing affordance. Theme artwork appears only in the header or journey summary so the editor remains legible.

### Layers

Layers uses one grouped mixer with divided rows. Enabled layers receive accent and waveform feedback without placing every layer in a separate container. Volume, position, movement, and fade states remain easy to scan and operate with one hand.

### ASMR

ASMR follows a composition flow: describe, choose voice, choose triggers, apply comfort filters, generate, review timeline. Theme artwork supports the header and generated result while forms remain quiet and readable. Imported triggers belong to the same grouped control language.

### Favorites

Favorites groups saved sessions by useful type with lightweight rows and meaningful empty states. Theme selection changes imagery and surfaces but not information architecture.

### Breathing

Breathing becomes an immersive theme-colored experience. The orb remains the focus, with rhythm and guidance choices below it. Animation must respect reduced-motion preferences.

### Settings

Appearance is the first major section. It presents Night Observatory, Ember Dusk, and Misted Dawn as preview choices. Remaining settings use grouped rows and dividers. Placeholder export/import behavior must be labeled unavailable or removed from the polished surface until functional.

## Asset Strategy

The approved mockups are visual references, not shippable screen captures. Production implementation uses code-native text, controls, lists, icons, and navigation. Theme-specific atmospheric hero artwork will be generated or extracted as standalone raster assets sized for the intended mobile slots. Artwork must contain no embedded UI text, buttons, icons, or navigation.

Ionicons remains the interface icon library. Theme artwork must blend into its screen background without obvious rectangular edges. Each asset requires an explicit crop and focal point for a 390 by 844 mobile viewport.

## State And Migration

Add a `SomniThemeId` union with `night-observatory`, `ember-dusk`, and `misted-dawn`. Add `themeId` to persisted settings and default it to `night-observatory`. The persistence version is incremented with a migration that preserves sessions, favorites, custom triggers, history, journal entries, layer state, and all existing settings.

Theme changes affect presentation only. They do not restart audio, clear playback state, recreate sessions, or alter user content.

## Accessibility And Responsiveness

- Maintain WCAG AA contrast for body text and interactive controls in all themes.
- Use touch targets of at least 44 by 44 points.
- Support font scaling without clipping primary actions or navigation labels.
- Use readable text over artwork through gradients or scrims rather than text shadows alone.
- Respect reduced motion for breathing, waveform, glow, and transition effects.
- Verify 390 by 844 as the primary viewport and 360 by 800 as the narrow Android viewport.
- Preserve usable web layout for development and browser QA without turning the mobile app into a desktop dashboard.

## Error And Loading States

Audio errors remain non-blocking and appear near the active transport. Missing theme artwork falls back to the theme gradient without breaking layout. Invalid or unknown persisted theme IDs migrate to Night Observatory. Theme switching requires no loading screen because assets are bundled locally.

## Verification

The implementation is complete only when:

- all three theme choices update every route and persist after reload
- Night Observatory is the first-run default
- Home visually matches each approved reference at 390 by 844 without copying UI text into raster assets
- Home, Player, Binaural, Journey, Layers, ASMR, Favorites, Breathing, and Settings are inspected in all three themes
- navigation, theme switching, preset start, play/pause, journey editing, layer controls, ASMR generation, Favorites, and breathing controls remain interactive
- screenshots show no clipping, accidental wrapping, unreadable artwork overlays, card-grid regression, or unfinished placeholder controls
- browser console, TypeScript, tests, web export, and Android export pass
- a fidelity ledger compares the approved references with final Home renders across hierarchy, typography, palette, artwork, spacing, controls, and navigation

## Out Of Scope

This redesign does not add a backend, authentication, payments, real AI voice generation, microphone recording, new audio sources, or a second layout architecture. It does not make each screen independently themeable. Functional deficiencies found in the core visible flow may be repaired when necessary to prevent the redesigned UI from presenting inert or fake controls.
