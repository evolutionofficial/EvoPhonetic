# EvoPhonetic multilingual engine v2 — integration handoff

Engine-only branch: `engine/multilingual-v2`. The UI, existing service worker, legacy engine, and Cloudflare configuration are deliberately unchanged. Gemini/Antigravity owns integration, visual choices, merge, and deployment.

## Reproducible build

From the repository root, with Node 20+:

```sh
npm --prefix engine-build ci
npm --prefix engine-build run build
npm test
```

The build produces ignored static assets in `public/engine-v2/vendor/` from an exact dependency lock. It is required before publishing `public/`. If using Cloudflare Pages Git integration, set the build command to the first two commands joined by `&&`, output directory to `public`. If deploying via Wrangler, run the build locally first. Do not publish node_modules. Assets are lazy-loaded, roughly 40 MB total for all languages combined (shared phonemizer pack and Japanese dictionary dominate). There are no runtime CDN, server, AI, API-key, or paid requests.

## UI contract

Import the new engine, not the legacy synchronous converter:

```js
import {
  LANGUAGES, convertText, detectLanguage,
  prepareLanguage, prepareOffline, isOfflineReady, getOfflineAssets
} from './engine-v2/index.js';

const options = LANGUAGES.map(({id,label,locale,note,tone}) =>
  ({value:id, label, locale, note, tone}));
const result = await convertText(sourceText, selectedLanguage, {
  tones: false, hyphen: true, markStress: false,
  // mode: 'singing' // suppress tones/stress; hyphen off unless explicitly set
});
// result.plain = pronunciation respelled for an Indonesian reader
// result.roman / result.standard = source pronunciation (depends on language: IPA,
// Pinyin, Jyutping, ARPAbet, RR-like Korean, Japanese Hepburn, or church Latin)
// result.unknown = unresolved words or symbols; do not hide their warning
// result.warnings = limitations for this conversion
// result.language = canonical language ID; result.engine = backend
```

`convertText` is async. Show a loading state, catch errors and retain input. Use a request-generation token so results of older async conversions cannot overwrite newer input. Manual language selection is necessary for Latin script and ambiguous scripts; auto detection is only a conservative script heuristic. Use `LANGUAGES` as the single source of selectable IDs, locale and labels. Prioritize entries with priority 1. `getLanguage(id)` and `prepareLanguage(id)` are also available. Preserve existing TTS UI, but use the selected language's locale (and browser voice matching if desired). The engine does NOT synthesize audio; speechSynthesis offline availability depends on installed local voices and browser/OS. Do not claim a network voice works offline. `voice.localService` can help choose installed voices.

## Offline PWA integration

The conversion runs entirely on-device after the required static assets are downloaded. Browser first visit and asset installation require connectivity. The existing service worker must be extended by Gemini to serve the new engine's assets from the named cache offline. For example, handle same-origin engine/data GET requests by checking `caches.match(event.request)` before fetching, using a network fallback; preserve normal navigation/version invalidation. Keep `evophonetic-engine-v2-assets` when removing old shell caches. Cache the HTML, CSS, JS entry, manifest and icons in the shell cache separately. Do not precache all 40 MB automatically.

```js
// User opts into downloading the languages they want, after SW controls the page.
await prepareOffline(['en','en-gb','ko','th','ja','fr','de','nl','ru','ar','tr'], {
  onProgress: ({done,total}) => { /* display progress */ }
});
const engineAssetsReady = await isOfflineReady(['ko','th','ja']);
```

`isOfflineReady` verifies asset cache presence, not whether the shell/SW or TTS is offline-ready. Before showing an offline-ready badge, confirm active service worker control and app-shell cache too. Check actual offline app behavior (DevTools offline + hard reload), including read of WASM and Japanese dictionary files. Cache Storage can be evicted by the browser; provide a redownload option. `getOfflineAssets(ids)` returns same-origin absolute URLs including shared dependencies, allowing SW integration. Correct MIME for JavaScript modules, no extra compression of .gz dictionary assets by app code.

## Coverage and quality

All registry entries have representative smoke samples in `languages.js` and automated tests. Offline conversion is not an AI translation model. It is a dictionary, contextual rules, and phoneme mapping pipeline. No phonetic respelling can be 100% identical to natural speech. Korean G2P handles sound changes; Japanese morphology handles many contextual Kanji readings; Thai dictionary has 14,765 entries and marks unknown words; Arabic MSA unvowelled words outside the small curated lexicon are explicitly marked as approximate. Other languages use the local eSpeak NG pronunciation rules, with known accent and approximations; proper names, loanwords and homographs may need correction. Legacy US English/Mandarin/Cantonese retain the original dictionaries. Latin classical and Roman church pronunciation are separate. No guarantees of native accent, pitch accent, exact stress or breath/phrasing. Tone and stress indicators are learning aids, not universal standardized transcription. In Indonesian respelling: é = closed/front e, e = pepet (approx.), th/dh = English-type dental sounds where relevant, kh = dorsal friction, zh = voiced counterpart of sy, eu approximates front/central vowels, double vowels indicate length; nasal French ang/eng/ong approximate nasal vowels (do not pronounce full ng).

## Dependencies and redistribution

`engine-build/package-lock.json` locks ephone/eSpeak NG (GPL-3.0-or-later), korean-pronunciation/g2pK (Apache-2.0), and Kuromoji (Apache-2.0 incl. IPADIC notice); the build copies license notices and source references into `public/engine-v2/vendor/licenses/`. Thai corpus attribution and CC BY-SA 3.0 are in `public/engine-v2/data/THAI-NOTICE.txt`. Retain these notices, exact source and reproducible build recipe, and make corresponding GPL source available with redistributed engine assets. Gemini should preserve license links in its credits UI and check redistribution license compatibility before release.

## Lyrics metadata, Pinyin and mixed-language Auto (v2.2)

- Square-bracketed annotations (e.g. `[Verse 1]`, `[Pre-Chorus]`, `[Guitar Solo]`) pass through verbatim in both output fields. They do not influence detection, word count, phonetic conversion, or TTS. Common unbracketed section names are recognized only as complete lines.
- Mandarin also accepts Hanyu Pinyin, with diacritics, numeric tones, and common joined syllables. Tone-marked Pinyin is automatically detected; select Mandarin manually for unmarked Pinyin when its language is ambiguous.
- Auto mode detects and converts script/language segments within each line, then assembles the original layout. `result.languages` lists the detected language IDs in order; `result.language` is `multi` for a mixed song. `detectLanguages(text)` exposes the same list. Latin-script language switches are intentionally conservative, especially without tone marks or distinctive words; homographs and Han-only Japanese/Chinese are inherently ambiguous. Manual language selection still applies one selected language to the text.
- `getSpeechSegments(text, id)` returns only lyric text and the corresponding language per segment. The browser speech UI chooses an installed local voice for each segment, and does not speak section metadata. Native TTS pronunciation of Romanized Pinyin is device-dependent; no remote voices are added.

## PWA update contract (v2.2.1)

The shell cache version must never be rolled back during UI edits. Keep the current engine imports and all local engine modules in the service worker's shell list. Installation precaches with HTTP cache revalidation and activation replaces old shells and refreshes core files in the persistent engine cache without deleting downloaded dictionaries. Root navigation with tracking query parameters uses the same current cached shell. The app checks for updates on startup, focus/visibility, and reconnect; it reloads after a new controller takes over unless edited output or playback needs protection. A client still running an earlier release may require one manual refresh after activation.

Before any Pages deployment, sync the latest main branch, run `npm test`, and use the complete current build (including the engine). Do not overwrite `public/sw.js` or `public/app.js` from an older local UI working copy. `public/_headers` keeps the service worker and core HTTP assets revalidated. UI-only releases keep engine behavior and should bump the shell release atomically if shell assets change, updating the corresponding version identifier and test.

## Reader-language output (v2.3.0)

The input language and reader language are independent. `AUDIENCES` exposes the supported audience IDs and notes: `id` (Indonesia, default), `en` (English-style respelling), and `zh` (Mandarin-oriented Hanzi sound approximation).

```js
const result = await convertText(source, 'auto', {mode:'singing', audience:'en'});
// result.plain is the selected audience's pronunciation guide
// result.audience records the choice; result.language / languages still describe the source
// result.roman / standard, source-language detection, section labels and TTS are unchanged
```

This is sound respelling, not translation. The target mapping uses source phonetic representations (CMU ARPAbet, Pinyin, Jyutping, post-G2P Korean Hangul, Japanese kana readings, native IPA and ecclesiastical Latin rules). Mandarin target uses approximate Chinese syllables and may insert vowels for consonants that cannot end a Mandarin syllable. A Mandarin source remains its original Hanzi or Pinyin, since semantic Hanzi cannot be inferred reliably from Pinyin alone. English and Mandarin approximations do not claim native accent/tone accuracy. The optional numeric tone indicator and Indonesian custom overrides apply to the Indonesian target only; other targets use their own conventions. Section metadata and line breaks are preserved for all three targets. No additional online services or large downloads are required.

The new audience selector in the result header persists locally and re-runs conversion on change; Copy/Download refer to the selected result. The pronunciation module is part of the precached shell and offline-asset registry. Keep the existing API bypass and UI functionality when deploying from main. Before publishing, ensure any newer local UI changes are merged with this commit, not overwritten, and include the existing Pages Functions build.

### v2.3.1 — Indonesian source support
Indonesian (id) uses the local IPA voice and is available in Auto and manual source modes. The English and Mandarin reader modes respell the Indonesian sounds rather than looking them up in the English dictionary. Indonesian reader mode keeps the original spelling. Auto uses local Indonesian word and affix clues, can preserve English spans, and preserves bracketed section labels; short ambiguous Latin-script words may still need manual source selection. Indonesian uses the existing offline IPA pack.
