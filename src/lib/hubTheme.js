export const ORIGINAL_HUB_THEMES = new Set([
  'brick', 'ghost', 'charcoal', 'vantablack', 'steel', 'abbey',
  'nightshade', 'amber', 'desert', 'orchard', 'alpenglow',
])

export const HUB_FONT_DISPLAY = "'Goudy Bookletter 1911', serif"
export const HUB_FONT_BODY = "'Spectral', serif"
export const HUB_FONT_MONO = "'JetBrains Mono', monospace"

export function hexToChannels(hex) {
  const normalized = String(hex || '').replace('#', '')
  return `${Number.parseInt(normalized.slice(0, 2), 16)} ${Number.parseInt(normalized.slice(2, 4), 16)} ${Number.parseInt(normalized.slice(4, 6), 16)}`
}

export function resolveHubTheme(themes, themeName) {
  const id = themeName === 'lumen' || ORIGINAL_HUB_THEMES.has(themeName) ? themeName : 'abbey'
  return themes.find((theme) => theme.id === id) || themes.find((theme) => theme.id === 'lumen') || themes[0]
}

export function hubFontsFor(themeId) {
  if (themeId === 'lumen') {
    return {
      display: "'Clash Display', sans-serif",
      body: "'Satoshi', sans-serif",
      scripture: "'EB Garamond', 'Noto Serif', serif",
      mono: "'Satoshi', sans-serif",
    }
  }
  return {
    display: HUB_FONT_DISPLAY,
    body: HUB_FONT_BODY,
    scripture: "'EB Garamond', 'Noto Serif', serif",
    mono: HUB_FONT_MONO,
  }
}

export function hubPaletteChannels(theme, mode) {
  const palette = theme?.[mode] || theme?.night || theme?.day
  if (!palette) return null
  return {
    bg: hexToChannels(palette.bg),
    surface: hexToChannels(palette.surface || palette.bg),
    text: hexToChannels(palette.text),
    textMuted: hexToChannels(palette.textMuted || palette.text),
    accent: hexToChannels(palette.accent),
  }
}
