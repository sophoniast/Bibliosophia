import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dictionaryKey, strongsLanguage, websterCandidates } from './dictionaries'

describe('dictionary lookup keys', () => {
  it('normalizes an English KJV token', () => {
    expect(dictionaryKey('Word,')).toBe('word')
    expect(websterCandidates('shineth')).toContain('shine')
    expect(websterCandidates('was')[0]).toBe('was')
  })

  it('keeps Greek and Hebrew Strong’s numbers apart', () => {
    expect(strongsLanguage('G3056')).toBe('greek')
    expect(strongsLanguage('h7225')).toBe('hebrew')
    expect(strongsLanguage('ENG')).toBe('')
  })

  it('ships the Strong’s logos entry and the 1828 headword Word', () => {
    const greek = JSON.parse(readFileSync('public/dictionaries/strongs/greek.json', 'utf8'))
    expect(greek.G3056.lemma).toBe('λόγος')
    const webster = JSON.parse(readFileSync('public/dictionaries/webster/w.json', 'utf8'))
    expect(webster.word.toLowerCase()).toContain('articulate')
  })
})
