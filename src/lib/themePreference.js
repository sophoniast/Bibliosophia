import { DEFAULT_MODE, DEFAULT_THEME, THEMES } from '../data/themes'

export const PREFERENCE_KEY = 'bibliosophia.preferences'
export const LEGACY_AUTO_THEMES = new Set(['obsidian', 'parchment'])

export function themeExists(themeName) {
  return THEMES.some((theme) => theme.id === themeName)
}

export function readStoredPreferences(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(PREFERENCE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function hasExplicitThemeChoice(preferences) {
  if (!preferences?.themeName || !themeExists(preferences.themeName)) return false
  if (preferences.themeChosen === true) return true
  return !LEGACY_AUTO_THEMES.has(preferences.themeName)
}

export function resolveBootTheme(preferences, prefersDark = true) {
  if (hasExplicitThemeChoice(preferences)) {
    return {
      themeName: preferences.themeName,
      mode: preferences.mode === 'day' ? 'day' : 'night',
      explicit: true,
    }
  }

  return {
    themeName: DEFAULT_THEME,
    mode: DEFAULT_MODE || (prefersDark ? 'night' : 'day'),
    explicit: false,
  }
}
