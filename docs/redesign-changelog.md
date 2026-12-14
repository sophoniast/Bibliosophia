# Bibliosophia redesign and repair

Baseline commit: `588974a2385c50d1363fe6df8e392073deb7189d` (`feat(map): render journeys as a theme-bound 2.5D diorama`).

Working branch: `cursor/site-redesign-repair-9c1c`.

This file is the running evidence log. Status words are PASS, FAIL, PARTIAL, UNVERIFIED, BLOCKED, or NOT APPLICABLE.

## Baseline, before edits

Environment: Node 22.24.0, npm 10.9.9, `npm ci` from `package-lock.json`. No Supabase environment variables. Headless Chrome 157 with SwiftShader, virtual time advanced about five seconds. Viewports simulated, not physical devices.

| Check | Result |
|---|---|
| Production build | PASS (`vite build`, about 3.4s). Map chunk about 550 kB minified. |
| Lint | FAIL, pre-existing. 3 errors, 1 warning. |
| Unit tests | NOT APPLICABLE. No test runner was installed. |
| Hub desktop / tablet / mobile | PARTIAL. Wordmark is visible after the intro animation. Decorative letters cross the subtitle “Sacred Glass Architecture”. No reading action is on the first screen. “Scroll to Ascend” is the prompt. |
| Reader | FAIL against the brief. The line under the title is “King James Version (Public Domain). Loaded from a freely distributable scripture source.” On a 390px viewport the floating Read menu covers the first verse. |
| Atlas desktop | PASS for WebGL in this browser. The 3D diorama initialized and drew terrain. The earlier “Error creating WebGL context” report is environment-dependent, not reproduced here. |
| Atlas tablet capture | UNVERIFIED. The 768px capture showed geographic labels without a visible terrain slab. It may be a timing artifact of the screenshot. |
| Scribe | FAIL against the brief. A large greeting sits over a blurred Bibliosophia wordmark. |
| Word-study duplication and share rows | UNVERIFIED in the screenshot pass. Confirmed in source: concordance rows are one per token, and the verse bar exposes Share plus social destinations immediately. |

Pre-existing lint:

- `src/lib/createDiorama.js` unused `height` parameter.
- `src/pages/BibleReaderPage.jsx` synchronous `setReading(null)` inside an effect, and a missing `book` dependency warning.
- `src/pages/HomePage.jsx` synchronous `setActiveModule` inside an effect.

Screenshots from this pass are attached to the pull request as `before-*`.

## Change log

### Study indexing, passage lookup, and device library

Reason: the reported Word and life rows repeated a verse once per token, language cards mixed Hebrew and Greek under one root, frequency figures had no counting method, and personal work had no shared retrieval model.

- Added `src/lib/concordance.js` to store each token with its verse and position, drop repeated imports of the same token, and group rows by edition, book, chapter, and verse.
- Added passage parsing that keeps John and 1 John distinct and leaves the open passage alone when a lookup fails.
- Added language description that keeps the attested language primary and files other languages under related concepts.
- Added a device library with schema version 1, quota failure, and a one-time import of existing reader notes. The label is “Saved on this device”.
- Added an assistant result helper that stays unavailable when no provider is configured. It does not invent an answer.
- Added Vitest coverage for those behaviors.
- Added self-hosted SIL Open Font License faces already published through Fontsource: Noto Serif Greek and Noto Serif Hebrew, for source-language text. Goudy Bookletter 1911, Literata, and Inter were already in the project.

Tests at this step: `npm test` — 19 passed.

### Atlas reliability

Reason: a previous browser failed inside `WebGLRenderer` and the route error boundary replaced the whole map with Recovery Mode. This Chrome, using SwiftShader, did create a context, so that failure is environment-dependent. The repair still has to leave a usable map when creation throws or the context is lost.

- `createDiorama` now listens for context loss and restoration, pauses while the tab is hidden, catches a render throw, releases geometries and the context on dispose, and lowers pixel ratio and shadows when the device reports four or fewer cores or 4 GB of memory.
- `JourneyMap` loads that module only when attempting 3D. If construction throws, or the context is lost, the existing SVG atlas stays interactive with pan, zoom, and waypoint selection. The notice is “Your device is using the optimized 2D map.” Retry is manual.
- `/map` keeps the address and is labeled Atlas. Journeys, Geography, and Historical Periods are separate views. Geography lists anchors already in `historicalGeography.js`. Period boundaries are not in the dataset, so that view says so and draws nothing invented.
- The Exodus journey is marked proposed. Its coordinates were not replaced, and no second route was added.
- A passage can open the Atlas with `book`, `chapter`, and `verse`. Return to study uses the saved reading position. A marker without a stored verse opens the journey’s first named book at chapter 1, not a guessed verse.

### Shared study chrome

- Sacred Obsidian, Ancient Parchment, Abbey Stone, and Midnight Sanctuary are the study themes. Older palettes remain under More themes, including the saved `abbey` id.
- A new visit with no saved theme follows the system preference: Obsidian at night, Parchment by day. A saved theme is left as it was.
- Navigation is a persistent bar: Hub, Read, Atlas, Scribe, Library, with a skip link. The old floating menu no longer covers the last line.
- Scripture uses Literata, with Noto Serif Greek and Noto Serif Hebrew for source-language text. Interface text uses Inter. The wordmark stays in Goudy Bookletter 1911.

### Hub, Reader, Scribe, and Library

- The Hub shows the wordmark, “Scripture. Wisdom. Understanding.”, and a reading action on the first screen. Decorative letters are `aria-hidden`. Reduced motion does not run the letter loop. The daily KJV line is separate from its commentary.
- The Reader keeps a theological introduction when the local reading has one, and moves the provider notice into Edition & sources. Modes are Read, Study, and Research. Lookup accepts references such as `John 1:1` and does not clear the open passage when parsing fails. A shared query overrides a saved position.
- Verse actions are Highlight, Study, Note, Copy, and More. Share, copy link, image, bookmark, and the older destinations are inside More. Escape clears the selection.
- Concordance rows are grouped. John 1:1 “Word” is one row with three matches; John 1:4 “life” is one row with two matches. Counts name the sample and say they are not exhaustive. Greek stays primary for a G identifier; Hebrew and Aramaic are related concepts, not a combined root.
- Scribe asks “What passage would you like to study?” With no Supabase configuration it says the assistant is unavailable and does not invent an answer. The draft remains.
- Library is `/library`, labeled “Saved on this device,” with filters, edit, confirm-remove, undo, export, and a one-time import of older reader notes.

## Checks after the change

| Check | Result |
|---|---|
| `npm test` | PASS. 19 tests, 4 files. |
| `npm run lint` | PASS. The three pre-existing errors and one warning are gone. |
| `npm run build` | PASS. About 3.2s. `createDiorama` is its own chunk, about 533 kB minified / 137 kB gzip. `MapReaderPage` is about 42 kB. The Reader chunk does not include Three.js. |
| Hub, first screen | PASS in simulated 1440, 768, and 390 widths. Wordmark, purpose, and Read Scripture are visible without scrolling. |
| Reader opening | PASS in the same widths. The source-loading sentence is no longer the subtitle. Book, chapter, verse, translation, lookup, and modes are visible. |
| Scribe | PASS for the unavailable state in this environment. A live provider was not configured, so answer quality is BLOCKED. |
| Library empty state | PASS. Save, reload, and failed-write behavior are covered by unit tests. A full browser save was not clicked. |
| Atlas 3D | PASS in this headless Chrome. Terrain drew. |
| Atlas 2D after a forced context failure | PARTIAL. The fallback is wired and the error classifier is tested. This browser created a context, so the 2D screen was not captured from a real failure. |
| Verse action bar and Escape | PARTIAL. Implemented and reviewed. Not exercised with a pointer in the screenshot pass. |
| Word grouping in the UI | PARTIAL. The grouping function passes the John 1:1 and 1:4 tests. The open study card in the screenshot was still the default English word “In,” not “Word.” |
| Themes | PARTIAL. Parchment appeared under a light system preference. Legacy ids still resolve. Contrast was tuned from the specified hex values, not measured with a contrast probe on every translucent layer. |
| Physical Safari, iPhone, iPad | UNVERIFIED. Viewports were simulated in headless Chrome 157. |
| Frame rate and GPU memory | UNVERIFIED. No GPU profiler was attached. |

## Atlas geographical note

Coordinates already in the journey and geography files were kept. Jerusalem, Bethlehem, Nazareth, the Sea of Galilee, the Dead Sea, and the Nile anchors were not rewritten. Mount Sinai, the Red Sea crossing, and the precise Exodus line stay proposed. The 3D labels can still overlap at the opening camera; collision handling was not rebuilt.

## Rollback

The work is on `cursor/site-redesign-repair-9c1c`. Reset that branch to `588974a2385c50d1363fe6df8e392073deb7189d` to return to the previous site. Saved theme ids and reader notes in local storage are still read. New library records use `bibliosophia.library`.

Local preview:

```bash
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Production preview of the build: `npm run preview`.

## Decision

READY FOR REVIEW.

The reading surfaces, navigation, concordance grouping, and Atlas failure path are in the branch. Do not merge yet. A live study assistant, measured frame rate, a forced WebGL failure in a browser, and a physical phone pass are still outstanding. No production deploy was made. The 26-week study manual and the standalone dictionary app were not opened or changed.
