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

## Typography, orientation, and dictionaries

The owner reviewed the preview and asked for a more book-like type system, fixes in both phone and tablet orientations, and dictionary links.

### Type and themes

Scripture and headings now use EB Garamond and Cormorant Garamond (SIL Open Font License, self-hosted through Fontsource), with ligatures, old-style figures, small-cap verse numbers, and a drop cap on the chapter’s first word. The small nav wordmark stays in Goudy Bookletter 1911. Interface text uses Source Sans 3. Greek uses EB Garamond Greek; Hebrew uses Noto Serif Hebrew.

The four study themes no longer share one day/night pair. Parchment is a warm paper with sealing-wax red. Obsidian is a warm black with antique gold. Abbey Stone and Midnight Sanctuary keep their own stone and midnight fields, with a candle accent on the blue night theme. A paper grain sits behind the page. Commentary, generated analysis, and personal notes use separate colors from Scripture.

### Orientation

Phone landscape was clipping the Hub wordmark and covering the Atlas. The Hub now flows and scrolls instead of centering a card taller than the screen. The Atlas stage is the area under the navigation bar and uses `dvh` plus safe-area insets. On a short landscape screen the Atlas legend and waypoint rail hide, and the view switch stays one row, so the map remains visible. The Reader controls stop sticking over the title on a short screen. Orientation changes call the map resize.

Checked in headless Chrome, not on a physical phone:

| Viewport | Result |
|---|---|
| Hub 1440×900, 390×844, 844×390 | PASS. Wordmark, purpose, and Read Scripture stay reachable. |
| Reader 1440×900, 390×844, 844×390, 820×1180, 1180×820 | PASS for title and first verses. The study rail scrolls on a tall desktop. |
| Atlas 390×844, 844×390, 1180×820 | PARTIAL. The map is visible beside the journey card. The checkpoint strip still occupies the lower edge, which is the transport control. |
| Scribe 844×390 and Library 820×1180 | PASS. They scroll inside the page instead of being clipped. |

### Dictionaries

There is no 1811 Merriam-Webster dictionary. The early American dictionary used here is Noah Webster’s *An American Dictionary of the English Language* (1828), which is in the public domain. That is the interpretation of the request for “the old Merriam-Webster dictionary of 1811 or 18th century.”

Tapping an English word opens two labeled sections and a control back to the verse:

- Strong’s: number, lemma, transliteration, and definition when a Strong’s identifier is already stored for that word. The number is not guessed. John 1:1 “Word” opens G3056, λόγος, lógos.
- Webster 1828: the English headword. Archaic forms such as “shineth” also try the related headword.

Sources, also written in `public/dictionaries/ATTRIBUTION.txt`:

- James Strong, *Strong’s Exhaustive Concordance* (1890 Greek, 1894 Hebrew), public domain. The machine-readable lemmas and glosses are the Open Scriptures transcription, which Open Scriptures releases under CC-BY-SA. That digital file is not itself public domain. It is attributed in the study rail. A complete public-domain JSON of Strong’s was not available.
- Noah Webster, 1828, public domain. The machine-readable text is the DataWar/1828-dictionary transcription (MIT), which says it cleansed a Project Gutenberg text. Entries are shortened to the opening of the article. About 63,000 headwords are included, loaded by first letter.

The standalone dictionary app was not changed.

## Hub rebuild after the owner’s review

The owner did not approve a merge: the home page had bugs and had lost the design direction.

### What the brief requires of the Hub

From sections 1, 4, and 6 of the implementation brief:

- The first visit should feel like opening a finely typeset book. The atmosphere should settle as soon as reading begins.
- A returning reader reaches the last passage in one action.
- From the first meaningful paint, show the wordmark and the subtitle “Scripture. Wisdom. Understanding.” “Sacred Glass Architecture” is retired as a subtitle; its visual influence (glass, charcoal, gold, letters) stays.
- A quiet Read Scripture action is usable immediately. Returning readers see Continue reading and their saved reference.
- The introduction can be replayed or skipped. Scrolling is not required to understand the site.
- Decorative letters stay out of the accessibility tree and out of the type.
- The letter constellation is the signature first-visit effect. It is restrained, skippable, static under reduced motion, and paused when the tab is hidden. No forced scroll.
- Below the opening: the daily KJV passage, its reference, Read in context, commentary labeled separately and linked only when a source exists, then only real recent passages and notes. No empty grids, invented activity, or progress counters.
- Duplicate controls fold into the shared navigation.
- Charcoal and muted gold, a distinctive serif wordmark, generous space, fine rules. Not a dashboard, not pills, not nested cards, not neon or heavy shadow.
- Obsidian and Parchment remain the night and day study atmospheres. Gold marks a reference or a fine rule.

### Gaps in the Hub the owner reviewed

| Brief | What was on the page |
|---|---|
| Title page of a book | A centered landing card on top of the old constellation engine |
| Distinctive wordmark | The large title had left Goudy; phone landscape clipped it entirely |
| Clear space around the type | Letters crossed the gold rule and the subtitle |
| One reading action | Read Scripture sat beside “Ask about a passage,” which duplicated Scribe |
| Continue with the saved reference | Implemented, but buried in the card with the daily verse |
| Replay or skip the introduction | Neither control existed |
| Daily passage below the opening | A truncated verse lived inside the opening card |
| Commentary labeled, source only if real | The gloss said “this sentence is commentary” and had no source distinction |
| Recent notes only when they exist | The section was missing |
| Shared navigation only | A second theme panel floated on the Hub, with a glow on the active swatch |
| No forced scroll | Mobile CSS still set a 230svh scroll engine |
| Reduced motion is a finished still | The loop stopped, but letters stayed piled at the center |

### Bugs found and fixed

1. Phone landscape clipped the wordmark so the page opened on the subtitle.
2. Decorative letters overlapped the rule and subtitle.
3. A crosshair cursor covered the whole Hub.
4. Dead modules remained mounted: a fake Genesis reader, a cartography placeholder, and a Scribe overlay.
5. The Hub theme panel duplicated the navigation theme control.
6. The daily John line was cut off with an ellipsis.
7. The introduction could not be skipped or replayed, and the idle motion did not pause when the tab was hidden.
8. Reduced motion did not produce a composed still life around the type.
9. “Ask about a passage” competed with the single reading action.
10. No path from the Hub to real saved notes.

The Hub is now a title page. The Goudy wordmark, subtitle, and one reading action sit on an opaque plate. Letters form a ring behind that plate, hidden from assistive technology. Skip and Replay control a short settle. The full daily KJV verse, its reference, Read in context, and a labeled editorial gloss sit below the opening. Saved notes appear only when they exist. The second theme panel, dead modules, and scroll engine are gone.

Checked in headless Chrome: 1440×900, 768×1024, 1024×768, 390×844, 844×390, plus Obsidian night and Parchment day. The wordmark, subtitle, and Read Scripture were present in each. Physical devices remain UNVERIFIED.

`npm test` after this rebuild: PASS, 27 tests. `npm run lint`: PASS. `npm run build`: PASS. The Hub script fell from about 38 kB to 5 kB.

## Round 4 — restore the live Hub, then refine it

The owner said the rebuilt home page was worse and asked to go back to the original live home page and redesign from there.

### What the original on main has

The live Hub (`src/pages/HomePage.jsx` on `main`, also https://bibliosophia.vercel.app/) is one component:

- A letter constellation and astrolabe rings, driven by scroll.
- The wordmark Bibliosophia, the subtitle “Sacred Glass Architecture”, and “Scroll to Ascend”.
- A daily “Insight of the Day” card that fades in after a long scroll. John 1:1 in that card is cut off with an ellipsis.
- A theme swatch panel.
- Three scroll-docked portals: Read, Maps, and Scribe. Read and Maps already leave for `/reader` and `/map`. Scribe opened an overlay. A small Genesis sample and a cartography note stay in the file as those overlays.

### Changes, and why

The file was restored exactly, then refined in place. Sections were not removed.

- The subtitle is “Scripture. Wisdom. Understanding.” The brief retires “Sacred Glass Architecture” as public text. The glass, charcoal, gold, and letters stay.
- The wordmark stays in Goudy Bookletter 1911 so a theme cannot swap it for another face. The daily verse uses the scripture face.
- Title, subtitle, and the reading action are visible without waiting for the intro animation. Letters sit behind an opaque plate so they no longer cross the type.
- One action: Read Scripture, or Continue reading with the saved reference.
- The daily lines are the full King James sentences. The card can scroll if the screen is short. The note is labeled Editorial note. A Read in context link was added inside that existing card.
- The Scribe portal goes to `/scribe` instead of the overlay, so it does not compete with the Scribe page. The overlay markup is still in the file.
- Reduced motion draws a still ring and does not run the scroll loop. The loop pauses while the tab is hidden.
- The fixed scene starts below the shared navigation and uses the safe area, including phone landscape.
- The study assistant no longer assumes a fabricated answer string.

Not sure, and left close to the original: the scroll-to-ascend motion and the daily card’s late fade-in. They are the page’s character. The reading action no longer depends on that scroll.

### Bugs fixed

1. Letters crossed the subtitle.
2. The wordmark started invisible and was clipped in phone landscape.
3. John 1:1 in the daily card was truncated.
4. There was no continue action.
5. Reduced motion still ran the choreography.
6. The constellation kept animating in a hidden tab.
7. The scene sat under the shared navigation.
8. The Scribe portal could throw when no assistant answer existed.

### Follow-up — letters, rings, and the phone navigation

The first refined screenshots hid the signature. An opaque plate covered the center, the letters began about two thousand pixels back in Z, and the ring stroke used `rgba(var(--c-accent), …)`. The theme stores accent channels separated by spaces, so that comma form is invalid and the border computed to nothing. The page was a title on a blank field.

The plate background is gone. Letters are seated in the open space around the wordmark, subtitle, and reading action, and any letter that would still cross that block is left off the screen. Rings are sized from that same clear area, drawn face-on with `rgb(var(--c-accent) / …)`, and they keep turning while the page is at the top. First paint and a few seconds later both show the rings and the letters, in Parchment and in Obsidian. Reduced motion paints the same rings and letters as a still, with the three portal marks below the title.

On a screen 480px wide or narrower the shared navigation wraps. The five labels sit on their own row, the icons are hidden, and Library is fully on screen. Phone landscape stays on one row, and Library fits there too.

### Checks

`npm test`: PASS, 23 tests. `npm run lint`: PASS. `npm run build`: PASS.

Screenshots of the live original and the refined Hub: desktop 1440×900, tablet 768×1024 and 1024×768, phone 390×844 and 844×390, plus Obsidian night. The follow-up recaptured the refined set at first paint and after a few seconds, in Parchment and Obsidian, and added a reduced-motion still. Simulated Chrome only.

## Decision

REQUIRES FURTHER WORK before a merge. The owner has not approved one. The Hub is the live page again, with the fixes above. Still outstanding: a live study assistant, a measured frame rate, a forced WebGL failure, and a pass on a physical iPhone or iPad. No production deploy was made. The 26-week study manual and the standalone dictionary app were not opened or changed.

## Round 5 — original Hub, new subtitle, floating verse

The home page is `main`’s page again: the same constellation, rings, scroll, daily card, theme droplet, and portals. Round 4’s plate, ring resize, Read/Continue action, and editorial-note label are gone.

Two changes on that page:

1. The subtitle reads “Scripture. Wisdom. Understanding.” in the original face: JetBrains Mono, 10px, uppercase, letter-spacing 0.8em (0.32em below 900px, which is `main`’s own rule).
2. Directly under it, a verse of the day floats with a 7.5s vertical drift. The text is the full King James line, never an ellipsis, plus the reference. The day index is the same as the existing card: day-of-year modulo 3, in the order John 1:1, Genesis 1:2, Psalm 36:9. The scroll card still uses `main`’s shorter strings. `prefers-reduced-motion: reduce` stops the drift and leaves the verse still. A soft backdrop sits behind the verse only, so the letter field does not swallow the line. Phone portrait and landscape keep the wordmark, subtitle, verse, and “Scroll to Ascend” inside the screen.

The newer study themes do not restyle this page. The hub paints with `main`’s fonts (Goudy Bookletter 1911 for the wordmark, JetBrains Mono for the subtitle) and The Abbey Stone palette, which is `main`’s default. The hub’s theme swatches are the original set. While the hub is open, the shared study navigation and the ambient layers are hidden, because `main`’s page is a full-screen scene. The original `≡ Hub` menu is back in the top right (bottom left below 720px). It opens the same way as on `main`, and its links are Hub, Read, Atlas (`/map`), Scribe, and Library. Reader, Atlas, Scribe, Library, and the dictionaries were not edited.

`npm test`: PASS, 23 tests. `npm run lint`: PASS. `npm run build`: PASS. Screenshots: original live desktop, phone portrait, and phone landscape, plus the restored page at those sizes and one reduced-motion still. Simulated Chrome.
