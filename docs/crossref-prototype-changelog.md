# Cross-reference web prototype

Working branch: `cursor/crossref-prototype-b652`.
Base branch: `cursor/site-redesign-repair-9c1c`.

This is a prototype, not a production merge. The Hub page is unchanged. No live data, secrets, or paid services were used.

## Data source and attribution

Cross-references come from OpenBible.info Bible Cross References:
https://www.openbible.info/labs/cross-references/

License: Creative Commons Attribution (CC BY).

The dataset draws primarily from the public-domain Treasury of Scripture Knowledge, with vote seeding from OpenBible.info’s Topical Bible and Twitter Bible Search. The download used for this prototype is `https://a.openbible.info/data/cross-references.zip` (`cross_references.txt`, dated 2026-12-21 in the file header).

Visible attribution is on `/connections` and in `public/crossrefs/ATTRIBUTION.txt`.

Only the 66 Protestant books are kept. Non-positive vote rows are dropped. Compact per-book shards live in `public/crossrefs/` and are loaded on demand. Rebuild with `npm run build:crossrefs` after placing the TSV at `/tmp/openbible/cross_references.txt`.

## What landed

- Lazy route `/connections`, defaulting to John 3:16. Query form: `/connections?book=John&chapter=3&verse=16`.
- Reader verse action **Cross-references** opens the web centered on the selected verse.
- Study navigation link **Web** (`/connections`). The Hub menu is unchanged: Hub, Read, Atlas, Scribe, Library.
- React Flow graph (`@xyflow/react`, MIT) with parchment verse cards, curved vote-weighted arcs, incremental expansion, Back/Reset, a link-limit slider, and Old/New Testament filters.
- KJV text on each card from local public-domain shards in `public/kjv/`, with the Reader’s bible-api.com source as fallback. The shards were built from the aruljohn/Bible-kjv JSON transcription of the public-domain King James Version.
- Subtle starfield canvas behind the graph, parallax-synced to the React Flow viewport, paused for reduced motion and hidden tabs.
- Keyboard focus on cards, aria labels, touch pan and pinch-zoom.

## Checks

- `npm test`: PASS, 29 tests, including new coverage for OSIS mapping and graph expansion.
- `npm run lint`: PASS.
- `npm run build`: PASS.
- Bundle sizes after the prototype: main `index` JS 527.50 kB / gzip 160.82 kB (baseline 526.71 / 160.49). The lazy `ConnectionsPage` chunk is 267.23 kB / gzip 93.31 kB and is not loaded on other routes. Reader JS moved from 108.93 kB to 109.19 kB.
- Cross-reference shards: 5.7 MB total, loaded per book. John is about 192 kB. Psalms is about 512 kB.
- KJV shards: 4.3 MB total, loaded per book.

## Known limitations

- Prototype layout is radial, not a force-directed scholarly map. Dense expansions can overlap until the user pans or zooms.
- Cross-book ranges become a node at the start verse; the card label still shows the full range.
- KJV text is served from local shards so expansion does not burst bible-api.com. If a shard is missing, the page falls back to bible-api.com and may show “KJV text unavailable.”
- Psalms is the largest shard (about 512 kB uncompressed). Other pages do not download these files.
- Phone screenshots are simulated viewports, not a physical device.
- React Flow’s required attribution control remains visible, as required by the MIT package.

## Round 2 — original Hub theme

Owner feedback: the prototype had not matched the original website. This round restyles `/connections` to the restored Hub on this branch, which follows `main`’s HomePage.

- Default look is The Abbey Stone night palette from `src/data/themes.js`: background `#111315`, text `#D0D3D4`, accent `#F1C40F`. Redesign themes such as Parchment and Obsidian fall back to Abbey Stone on this page, the same rule the Hub uses. Original swatches still apply when the theme switcher selects them. A later day/night toggle is respected.
- Titles and verse references use Goudy Bookletter 1911. Controls, filters, metadata, and buttons use JetBrains Mono, uppercase, about 10px, with wide tracking. KJV text uses Spectral, the original Hub body face, and stays distinct from the chrome.
- Cards are translucent stone/glass plates with the Hub’s gold border and glow. Arcs and the starfield use the same accent.
- The Reader **Cross-references** action and the study-nav **Web** link use the same mono/gold treatment. The Hub itself is unchanged.
- Expanded layouts run a collision-separation pass. After expansion, React Flow node internals are remeasured so existing cards and arcs stay visible.
- Phone portrait starts with a compact bar and a Controls drawer, so the graph is not pushed into the lower part of the screen.

Checks: `npm test` 31 passed, `npm run lint` pass, `npm run build` pass. Connections remains a lazy chunk.

## Later theme work

The Lumen theme, with Clash Display and Satoshi, is recorded in `docs/clash-satoshi-theme-changelog.md` on `cursor/clash-satoshi-theme-b652`.
