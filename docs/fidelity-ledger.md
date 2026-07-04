# Fidelity Ledger

Historical note: this ledger was created during early visual implementation. It is not a release feature list. Current release behavior is summarized in `README.md`.

Concept source: `design/somni-concept.png`

| Comparison point | Concept requirement | Implementation evidence | Resolution |
| --- | --- | --- | --- |
| Palette | Near-black navy, indigo surfaces, lavender and moon-blue accents | `design/somni-home-final.png` at 390x844 | Matched; no color drift observed |
| Home hierarchy | Somni wordmark, evening greeting, large Sleep focal card, compact presets | Mobile screenshot preserves the same order and first-viewport balance | Matched; extra presets continue below the fold per brief |
| Timeline anatomy | Vertical numbered rail with open stage editor cards | Browser snapshot confirms four editable stages, durations, beat labels, and actions | Matched and interactive |
| Mixer density | Spacious rows, one main slider, secondary controls after activation | Browser snapshot confirms one expanded Rain row and compact inactive rows | Matched and interactive |
| ASMR surface | Visible ASMR destination without implying unavailable generation | Current release uses a polished ASMR Generator coming-soon placeholder | Release-safe placeholder |
| Navigation | Persistent dark tab bar and mini-player | Mobile screenshot and playback route confirm both elements | Matched; six tabs follow the supplied IA |
| Typography | Calm large headings and deliberately small control labels | Mobile screenshot shows stable hierarchy and readable control sizes | Matched |

Above-the-fold copy diff: concept copy is preserved (`Somni`, `Good evening`, `How would you like to feel?`, `Sleep`, `Tonight`, `30 min`, `Fast Sleeper`). `Explore a feeling` replaces no required product claim and labels the additional brief-mandated presets. No material visual mismatches remain.
