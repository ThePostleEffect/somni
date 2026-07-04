# Somni Global Theme Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement three persisted global Somni themes and faithfully redesign every route around the approved Home references, with Night Observatory as the default.

**Architecture:** A typed theme registry and React context provide all visual tokens and assets. Zustand persists only the theme ID, while shared themed components keep one interaction tree across all routes. Screens consume the theme hook and use code-native controls over bundled atmospheric artwork.

**Tech Stack:** Expo 56, React Native 0.85, TypeScript, Expo Router, Zustand, AsyncStorage, Expo Linear Gradient, Ionicons, Jest, Playwright/Browser QA.

---

### Task 1: Typed Theme Registry And Persistence

**Files:**
- Create: `src/theme/themes.ts`
- Create: `src/theme/ThemeProvider.tsx`
- Create: `src/theme/__tests__/themes.test.ts`
- Modify: `src/store/useSomniStore.ts`
- Modify: `app/_layout.tsx`

- [ ] **Step 1: Write the failing registry test**

```ts
expect(themeIds).toEqual(['night-observatory', 'ember-dusk', 'misted-dawn']);
expect(resolveTheme('unknown').id).toBe('night-observatory');
expect(themes['misted-dawn'].statusBar).toBe('dark');
```

- [ ] **Step 2: Run `npm test -- src/theme/__tests__/themes.test.ts` and confirm missing-module failure**
- [ ] **Step 3: Implement `SomniThemeId`, complete theme tokens, `resolveTheme`, context, and hook**
- [ ] **Step 4: Add `themeId` and `setTheme` to persisted settings with Night Observatory fallback**
- [ ] **Step 5: Wrap the router in `SomniThemeProvider` and bind the status bar to the active theme**
- [ ] **Step 6: Run the focused test and `npm run typecheck`**

### Task 2: Production Theme Artwork

**Files:**
- Create: `assets/themes/night-observatory-hero.png`
- Create: `assets/themes/ember-dusk-hero.png`
- Create: `assets/themes/misted-dawn-hero.png`
- Create: `src/theme/themeAssets.ts`

- [ ] **Step 1: Generate three standalone 390 by 520 atmospheric hero assets from the approved mockups**
- [ ] **Step 2: Verify assets contain no UI text, controls, icons, or device chrome**
- [ ] **Step 3: Register assets with static React Native `require` calls**
- [ ] **Step 4: Inspect each asset with `view_image` at original detail**

### Task 3: Shared Themed Primitives And Navigation

**Files:**
- Modify: `src/components/ui.tsx`
- Modify: `src/components/MiniPlayer.tsx`
- Modify: `app/(tabs)/_layout.tsx`
- Create: `src/components/ThemeArtwork.tsx`

- [ ] **Step 1: Add a failing pure test for theme-aware contrast helpers if helper logic is introduced**
- [ ] **Step 2: Replace fixed component colors with `useSomniTheme()` values**
- [ ] **Step 3: Add reusable artwork/scrim and grouped-list primitives**
- [ ] **Step 4: Restyle the mini player and five-item bottom navigation from active theme tokens**
- [ ] **Step 5: Run focused tests and TypeScript**

### Task 4: Home And Settings

**Files:**
- Modify: `app/(tabs)/index.tsx`
- Modify: `app/(tabs)/settings.tsx`

- [ ] **Step 1: Rebuild Home hierarchy to match the approved references: wordmark, greeting, Tonight hero, open feeling rail, Studio entry, mini player**
- [ ] **Step 2: Add the Settings Appearance section with three preview selectors and immediate global switching**
- [ ] **Step 3: Replace fixed Settings surfaces with grouped rows and remove misleading placeholder export/import actions**
- [ ] **Step 4: Verify all Home actions and Settings selection remain functional**

### Task 5: Player And Binaural Studio

**Files:**
- Modify: `app/player.tsx`
- Modify: `app/(tabs)/binaural.tsx`
- Modify: `src/components/BinauralWaveform.tsx`

- [ ] **Step 1: Replace Player's fixed progress copy with an honest inactive progress treatment until runtime position is available**
- [ ] **Step 2: Apply theme artwork, hierarchy, transport, grouped controls, and progressive disclosure**
- [ ] **Step 3: Theme the binaural waveform and range/control rails**
- [ ] **Step 4: Verify play/pause, favorite, duration, fade, layer, organic, and advanced controls**

### Task 6: Journey, Layers, And ASMR

**Files:**
- Modify: `app/(tabs)/journey.tsx`
- Modify: `app/(tabs)/layers.tsx`
- Modify: `app/(tabs)/asmr.tsx`

- [ ] **Step 1: Convert Journey to a continuous themed path with grouped stage editing**
- [ ] **Step 2: Convert Layers to one divided mixer surface while preserving every live control**
- [ ] **Step 3: Convert ASMR to a clear composition flow and themed generated timeline**
- [ ] **Step 4: Verify journey save, layer updates, prompt generation, comfort filters, trigger import, and plan save**

### Task 7: Favorites And Breathing

**Files:**
- Modify: `app/(tabs)/favorites.tsx`
- Modify: `app/breathing.tsx`

- [ ] **Step 1: Restyle Favorites as grouped lightweight rows and a themed empty state**
- [ ] **Step 2: Build an immersive theme-aware breathing surface with reduced-motion handling**
- [ ] **Step 3: Verify favorite playback and breathing rhythm/guidance controls**

### Task 8: Visual And Production Verification

**Files:**
- Create: `design-qa.md`
- Update: `docs/fidelity-ledger.md`
- Modify: `README.md`

- [ ] **Step 1: Run `npm test`, `npm run typecheck`, and `npx expo install --check`**
- [ ] **Step 2: Run web and Android production exports**
- [ ] **Step 3: Use the in-app Browser first to test Home -> Settings -> theme selection -> Home in all three themes**
- [ ] **Step 4: Capture 390 by 844 and 360 by 800 renders for all Home themes plus representative secondary routes**
- [ ] **Step 5: Compare approved references and final renders with `view_image`, record at least five fidelity points, and repair P0/P1/P2 mismatches**
- [ ] **Step 6: Set `design-qa.md` to `final result: passed` only after interaction and visual gates pass**
