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
