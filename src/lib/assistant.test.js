import { describe, expect, it } from 'vitest'
import { assistantOutcome, findCitationClaims, quotationStatus } from './assistant'
import { classifyRendererError } from './webglSupport'
import { describeLanguageEntry, frequencyExplanation } from './studyLanguage'
import { buildConcordance } from './concordance'
import { READINGS } from '../data/readerContent'

describe('assistant and language labels', () => {
  it('does not invent an answer when no provider is configured', () => {
    const result = assistantOutcome({ configured: false })
    expect(result.available).toBe(false)
    expect(result.answer).toBeNull()
    expect(result.reason).toMatch(/not sent/i)
  })

  it('keeps a failed response distinct from a generated answer', () => {
    const result = assistantOutcome({ configured: true, error: new Error('timeout'), answer: '' })
    expect(result.available).toBe(false)
    expect(result.answer).toBeNull()
  })

  it('checks a quotation against a trusted verse', () => {
    const trusted = READINGS.John.verses[0].text
    expect(quotationStatus('the Word was God', trusted)).toBe('matches')
    expect(quotationStatus('the Word was a god', trusted)).toBe('differs')
    expect(findCitationClaims('See John 1:1 and 1 John 1:1.').map((item) => item.reference)).toEqual([
      'John 1:1',
      '1 John 1:1',
    ])
  })

  it('keeps Greek primary and Hebrew as a related concept for logos', () => {
    const described = describeLanguageEntry({
      lemma: 'Λόγος',
      translit: 'logos',
      strongs: 'G3056',
      greek: 'λόγος',
      greekTranslit: 'logos',
      hebrew: 'דָּבָר',
      hebrewTranslit: 'davar',
      aramaic: 'מֶמְרָא',
      aramaicTranslit: 'memra',
      root: 'λεγ / אמר',
      def: 'A spoken word.',
      freq: 330,
    })
    expect(described.primary.language).toBe('Greek')
    expect(described.primary.form).toBe('λόγος')
    expect(described.related.map((item) => item.language)).toEqual(['Hebrew', 'Aramaic'])
    expect(described.related.every((item) => /not evidence/i.test(item.note))).toBe(true)
    expect(JSON.stringify(described)).not.toContain('λεγ / אמר')

    const summary = buildConcordance({
      John: { edition: 'kjv', chapter: 1, verses: READINGS.John.verses },
    }, {
      query: 'word',
      edition: 'kjv',
      corpus: 'Embedded John 1 sample',
      exhaustive: false,
    })
    const lines = frequencyExplanation({ freq: 330, strongs: 'G3056' }, summary)
    expect(lines.join(' ')).toMatch(/not an exhaustive concordance/i)
    expect(lines.join(' ')).toMatch(/not counted from the verses/i)
  })

  it('classifies a WebGL context failure', () => {
    expect(classifyRendererError(new Error('Error creating WebGL context.'))).toBe('context-creation')
    expect(classifyRendererError(new Error('renderer exploded'))).toBe('renderer-construction')
  })
})
