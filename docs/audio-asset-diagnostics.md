# Somni Ambient Asset Diagnostics

Release note: this document records the current bundled release audio assets and known audio-quality follow-up items. It should not be read as a promise that retired catalog items remain visible in the app.

Generated during the audio loop investigation. Updated after the release bundle was reduced to one default ambience asset per built-in sound.

## Summary

The bundled ambient files are valid AAC files and decode to non-zero audio. Rain, Heavy Rain, Forest, Ocean, River, Fireplace, Thunder Storm, White Noise, and the sampled Space fallback use 180 second AAC assets converted from supplied MP3 files. The release bundle includes one default AAC file per visible ambience, without left/right/move variants. The app uses dual-player crossfades for sampled ambience and procedural playback for Space Ambience on web. Pink Noise, Brown Noise, Fan, and Wind are not part of the current release sound catalog.

## Findings

| Sound | Duration | Overall RMS | Peak | Start vs End Finding | Status |
| --- | ---: | ---: | ---: | --- | --- |
| Rain | 180.0s | -18.6 dB | 0.0 dB | Release id `rain` intentionally maps to `heavy-rain.m4a` after by-ear review. | Uses 8s dual-player overlap. |
| Heavy Rain | 180.0s | -20.2 dB | -0.2 dB | Integrated from `HEAVYRAIN.mp3`; source was 132s, bundled target was extended to 180s. | Uses 8s dual-player overlap. |
| Ocean Waves | 180.0s | -17.7 dB | 0.0 dB | Replaced from `ocean.mp3`; release ships the default asset only. | Uses 8s dual-player overlap. |
| Forest | 180.0s | -20.2 dB | -0.1 dB | Replaced from `forest.mp3`; release ships the default asset only. | Uses 8s dual-player overlap. |
| River | 180.0s | -18.3 dB | 0.0 dB | Replaced from `river.mp3`; release ships the default asset only. | Uses 8s dual-player overlap. |
| Fireplace | 180.0s | -17.5 dB | 0.0 dB | Replaced from `fire.mp3`; release ships the default asset only. | Uses 8s dual-player overlap. |
| Space Ambience | 180.0s | -16.8 dB | -1.8 dB | Sampled fallback replaced from `space-ambience.mp3`; web still prefers procedural space drone because it has no sample seam. | Audible; procedural on web, sampled fallback elsewhere. |
| Thunder Storm | 180.0s | -17.9 dB | -0.1 dB | Replaced from `thunder.mp3`; release ships the default asset only. | Uses 8s dual-player overlap. |
| White Noise | 180.0s | -18.1 dB | -1.1 dB | Replaced from `white-noise_062426.mp3`; current release ships the center asset only. | Uses 8s dual-player overlap. |

## Release Asset Mapping

| Source file | Sound id | Bundled release target |
| --- | --- | --- |
| `assets/audio-long-clips/raining-woods.mp3` | `heavy-rain` | `rain.m4a` |
| `assets/audio/HEAVYRAIN.mp3` | `rain` | `heavy-rain.m4a` |
| `assets/audio-long-clips/forest.mp3` | `forest` | `forest.m4a` |
| `assets/audio-long-clips/ocean.mp3` | `ocean` | `ocean.m4a` |
| `assets/audio-long-clips/river.mp3` | `river` | `river.m4a` |
| `assets/audio-long-clips/fire.mp3` | `fireplace` | `fireplace.m4a` |
| `assets/audio-long-clips/thunder.mp3` | `thunder` | `thunder.m4a` |
| `assets/audio-long-clips/space-ambience.mp3` | `space` | `space.m4a` |
| `assets/audio/white-noise_062426.mp3` | `white-noise` | `white-noise.m4a` |

## TODO

- If Heavy Rain repetition remains perceptible, replace `HEAVYRAIN.mp3` with a true 180s+ source instead of the current extended source.
- Keep Space Ambience procedural on web unless a professionally mastered long space ambience is clearly better in listening tests.
