import { describe, expect, it } from 'vitest'
import { hasExplicitThemeChoice, resolveBootTheme } from './themePreference'

describe('theme preference migration', () => {
  it('gives new visitors the Lumen default', () => {
    expect(resolveBootTheme(null)).toMatchObject({ themeName: 'lumen', mode: 'night', explicit: false })
  })

  it('keeps an explicit saved theme', () => {
    expect(resolveBootTheme({ themeName: 'amber', mode: 'day', themeChosen: true })).toMatchObject({
      themeName: 'amber',
      mode: 'day',
      explicit: true,
    })
    expect(resolveBootTheme({ themeName: 'obsidian', mode: 'night', themeChosen: true }).themeName).toBe('obsidian')
  })

  it('moves an automatic legacy default to Lumen', () => {
    expect(hasExplicitThemeChoice({ themeName: 'obsidian' })).toBe(false)
    expect(resolveBootTheme({ themeName: 'parchment', mode: 'day' }).themeName).toBe('lumen')
  })

  it('keeps a non-default saved theme even without the new flag', () => {
    expect(resolveBootTheme({ themeName: 'abbey', mode: 'night' })).toMatchObject({
      themeName: 'abbey',
      explicit: true,
    })
  })
})
