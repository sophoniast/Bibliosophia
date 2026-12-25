# Lumen theme: Clash Display and Satoshi

Branch: `cursor/clash-satoshi-theme-b652`
Base: `cursor/crossref-prototype-b652`

This is a theme and typography change. Page structure and behavior stay the same. Nothing was merged or deployed to production.

## Fonts

Clash Display and Satoshi are Indian Type Foundry faces from Fontshare, licensed under the ITF Free Font License. They are free for personal and commercial use. The official woff2 files are self-hosted in `public/fonts/` and are not modified. See `public/fonts/LICENSE.txt`.

Weights used:
- Clash Display 500, 600, 700 for headings, the wordmark, and display text
- Satoshi 400, 500, 700 for body, UI, buttons, labels, and navigation

`font-display: swap` is set on every face. `index.html` preloads Clash Display 600, Satoshi 400, and Satoshi 500.

KJV Scripture stays in EB Garamond. That serif reading face keeps verse text distinct from the Satoshi interface.

## Theme

Name: **Lumen**
Default mode: night

| Role | Night | Day |
|---|---|---|
| Background | `#10131A` | `#F3F0E8` |
| Surface | `#1A1E28` | `#FBFAF6` |
| Text | `#F4F0E6` | `#1B1E27` |
| Muted text | `#C9C3B6` | `#4E5360` |
| Accent | `#E4B15C` | `#7A4E0C` |
| Accent text | `#F0D09A` | `#6A430A` |

Checked contrast ratios are at least 4.5:1 for text, muted text, and accent on the matching background.

Lumen is the default for new visitors. A saved theme stays if the visitor chose it. An automatic legacy default of Obsidian or Parchment, saved without an explicit choice, moves to Lumen. Abbey Stone, Parchment, Obsidian, Midnight Sanctuary, and the other existing themes remain in the switcher.

## Checks

`npm test`, `npm run lint`, and `npm run build` were run for this branch.
