import { describe, expect, it } from 'vitest'
import { constellationLetters, dailyPassage, openingAction, recentStudies } from './hubOpening'

describe('hub opening', () => {
  it('offers one continue action when a passage is saved', () => {
    const action = openingAction({ book: 'John', chapter: 1, verse: 4, translation: 'kjv' })
    expect(action.label).toBe('Continue reading John 1:4')
    expect(action.href).toContain('book=John')
    expect(action.href).toContain('verse=4')
  })

  it('offers Read Scripture when nothing is saved', () => {
    expect(openingAction(null)).toEqual({ href: '/reader', label: 'Read Scripture' })
  })

  it('keeps the daily verse distinct from its editorial note', () => {
    const passage = dailyPassage(new Date(2026, 0, 1))
    expect(passage.reference).toMatch(/\d+:\d+/)
    expect(passage.editorial).toMatch(/gloss/)
    expect(passage.text).not.toContain(passage.editorial)
  })

  it('lists only real saved studies and drops an empty shelf', () => {
    const items = recentStudies([
      { id: 'b', type: 'note', reference: 'John 1:4', excerpt: 'life', updatedAt: '2026-02-02', book: 'John', chapter: 1, verse: 4 },
      { id: 'a', type: 'highlight', reference: 'John 1:1', excerpt: 'Word', updatedAt: '2026-03-03', book: 'John', chapter: 1, verse: 1 },
      { id: 'empty' },
    ])
    expect(items.map((item) => item.id)).toEqual(['a', 'b'])
    expect(recentStudies([])).toEqual([])
  })

  it('builds decorative letters without exposing them as the page title', () => {
    const letters = constellationLetters('In the beginning was the Word')
    expect(letters.length).toBe(42)
    expect(letters.join('')).not.toContain(' ')
  })
})
