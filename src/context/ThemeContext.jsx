/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { getPreferences, savePreferences } from '../lib/api'
import { DEFAULT_THEME, THEMES } from '../data/themes'

const ThemeContext = createContext(null)
const PREFERENCE_KEY = 'bibliosophia.preferences'

function readBootTheme() {
  try {
    const raw = window.localStorage.getItem(PREFERENCE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.themeName && THEMES.some((theme) => theme.id === parsed.themeName)) {
        return {
          themeName: parsed.themeName,
          mode: parsed.mode === 'day' ? 'day' : 'night',
        }
      }
    }
  } catch {
    // Storage can be blocked. The system preference below still applies.
  }

  const night = window.matchMedia?.('(prefers-color-scheme: dark)').matches !== false
  return {
    themeName: night ? 'obsidian' : 'parchment',
    mode: night ? 'night' : 'day',
  }
}

function hexToRgb(hex) {
  const normalized = hex.replace('#', '')
  const r = Number.parseInt(normalized.slice(0, 2), 16)
  const g = Number.parseInt(normalized.slice(2, 4), 16)
  const b = Number.parseInt(normalized.slice(4, 6), 16)
  return `${r} ${g} ${b}`
}

export function ThemeProvider({ children }) {
  const bootTheme = readBootTheme()
  const [themeName, setThemeName] = useState(bootTheme.themeName)
  const [mode, setMode] = useState(bootTheme.mode)
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [hasLoadedPreferences, setHasLoadedPreferences] = useState(false)

  const activeTheme =
    THEMES.find((theme) => theme.id === themeName) ||
    THEMES.find((theme) => theme.id === DEFAULT_THEME) ||
    THEMES[0]

  const palette = activeTheme[mode]

  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--c-bg', hexToRgb(palette.bg))
    root.style.setProperty('--c-surface', hexToRgb(palette.surface))
    root.style.setProperty('--c-surface-alt', hexToRgb(palette.surfaceAlt))
    root.style.setProperty('--c-text', hexToRgb(palette.text))
    root.style.setProperty('--c-text-muted', hexToRgb(palette.textMuted))
    root.style.setProperty('--c-accent', hexToRgb(palette.accent))
    root.style.setProperty('--c-accent-text', hexToRgb(palette.accentText || palette.accent))
    root.style.setProperty('--c-warning', hexToRgb(palette.warning || '#8C4A2F'))
    root.style.setProperty('--c-error', hexToRgb(palette.error || '#8E2F2F'))
    root.style.setProperty('--c-focus', hexToRgb(palette.focus || palette.accent))
    root.style.setProperty('--c-disabled', hexToRgb(palette.disabled || palette.textMuted))
    root.style.setProperty('--c-commentary', hexToRgb(palette.commentary || palette.textMuted))
    root.style.setProperty('--c-generated', hexToRgb(palette.generated || palette.text))
    root.style.setProperty('--c-personal', hexToRgb(palette.personal || palette.accentText || palette.accent))
    root.style.setProperty('--c-line', mode === 'night' ? '255 255 255' : '40 38 32')
    root.style.setProperty('--f-display', activeTheme.fonts.display)
    root.style.setProperty('--f-serif', activeTheme.fonts.serif)
    root.style.setProperty('--f-scripture', activeTheme.fonts.scripture || activeTheme.fonts.sans)
    root.style.setProperty('--f-sans', activeTheme.fonts.sans)
    root.style.setProperty('--f-mono', activeTheme.fonts.mono)
    root.dataset.theme = activeTheme.id
    root.dataset.mode = mode
    root.style.colorScheme = mode === 'night' ? 'dark' : 'light'
    document.body.style.backgroundColor = `rgb(${hexToRgb(palette.bg)})`
  }, [activeTheme, mode, palette])

  useEffect(() => {
    let isCancelled = false

    getPreferences()
      .then((preferences) => {
        if (isCancelled) return
        if (preferences.themeName && THEMES.some((theme) => theme.id === preferences.themeName)) {
          setThemeName(preferences.themeName)
          if (preferences.mode === 'day' || preferences.mode === 'night') setMode(preferences.mode)
        }
        setHasLoadedPreferences(true)
      })
      .catch(() => {
        if (isCancelled) return
        setHasLoadedPreferences(true)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    if (!hasLoadedPreferences) return

    savePreferences({ themeName, mode }).catch(() => {})
  }, [hasLoadedPreferences, mode, themeName])

  const value = useMemo(
    () => ({
      activeTheme,
      isPanelOpen,
      mode,
      palette,
      setThemeName,
      themeName,
      themes: THEMES,
      toggleMode: () => setMode((current) => (current === 'night' ? 'day' : 'night')),
      togglePanel: () => setIsPanelOpen((current) => !current),
    }),
    [activeTheme, isPanelOpen, mode, palette, themeName],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }

  return context
}
