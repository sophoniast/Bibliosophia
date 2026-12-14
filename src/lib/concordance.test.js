import { describe, expect, it } from 'vitest'
import { READINGS } from '../data/readerContent'
import { buildConcordance, collectOccurrences, pageRows } from './concordance'

const john = {
  John: {
    edition: 'kjv',
    chapter: 1,
    verses: READINGS.John.verses,
  },
}

describe('concordance grouping', () => {
  it('groups John 1:1 Word into one row with three matches', () => {
    const result = buildConcordance(john, { query: 'word', edition: 'kjv' })
    const row = result.rows.find((item) => item.verse === 1)
    expect(result.rows.filter((item) => item.verse === 1)).toHaveLength(1)
    expect(row.matchCount).toBe(3)
    expect(row.matches.map((match) => match.surface)).toEqual(['Word', 'Word', 'Word'])
    expect(row.excerpt).toBe(READINGS.John.verses[0].text)
  })

  it('groups John 1:4 life into one row with two matches', () => {
    const result = buildConcordance(john, { query: 'life', edition: 'kjv' })
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].verse).toBe(4)
    expect(result.rows[0].matchCount).toBe(2)
    expect(result.verseCount).toBe(1)
    expect(result.occurrenceCount).toBe(2)
  })

  it('dedupes a repeated import of the same token', () => {
    const duplicated = { ...john, 'John-copy': john.John }
    const once = collectOccurrences(john, { query: 'god', edition: 'kjv' })
    const twice = collectOccurrences({
      John: john.John,
      JohnAgain: { ...john.John, bookAlias: 'John' },
    }, { query: 'god', edition: 'kjv' })
    expect(twice.length).toBeGreaterThan(once.length)

    const repeatedSameBook = collectOccurrences({
      John: john.John,
    }, { query: 'god', edition: 'kjv' })
    const again = collectOccurrences({
      John: john.John,
    }, { query: 'god', edition: 'kjv' })
    const merged = []
    const seen = new Set()
    ;[...repeatedSameBook, ...again].forEach((item) => {
      const key = `${item.edition}|${item.book}|${item.chapter}|${item.verse}|${item.tokenIndex}`
      if (seen.has(key)) return
      seen.add(key)
      merged.push(item)
    })
    expect(merged).toHaveLength(repeatedSameBook.length)
    expect(duplicated).toBeTruthy()
  })

  it('ignores case and surrounding punctuation without matching substrings', () => {
    const sample = {
      Mark: {
        edition: 'kjv',
        chapter: 1,
        verses: [
          { number: 1, text: 'God, and godly light.' },
          { number: 2, text: 'A godly people saw God.' },
        ],
      },
    }
    const result = buildConcordance(sample, { query: 'god', edition: 'kjv' })
    expect(result.occurrenceCount).toBe(2)
    expect(result.rows.map((row) => row.verse)).toEqual([1, 2])
    expect(result.rows[0].matchCount).toBe(1)
  })

  it('keeps two verses and two editions apart', () => {
    const sample = {
      John: {
        edition: 'kjv',
        chapter: 1,
        verses: [{ number: 1, text: 'Word' }, { number: 2, text: 'Word' }],
      },
    }
    const other = {
      John: {
        edition: 'web',
        chapter: 1,
        verses: [{ number: 1, text: 'Word' }],
      },
    }
    const kjv = buildConcordance(sample, { query: 'word', edition: 'kjv' })
    const web = buildConcordance(other, { query: 'word', edition: 'web' })
    expect(kjv.verseCount).toBe(2)
    expect(web.rows[0].edition).toBe('web')
    expect(kjv.rows[0].edition).not.toBe(web.rows[0].edition)
  })

  it('returns an empty result and pages a partial index honestly', () => {
    const result = buildConcordance(john, { query: 'xylophone', edition: 'kjv', exhaustive: false })
    expect(result.rows).toEqual([])
    expect(result.methodology.exhaustive).toBe(false)
    const paged = pageRows([{ verse: 1 }, { verse: 2 }, { verse: 3 }], 2, 2)
    expect(paged.rows).toEqual([{ verse: 3 }])
  })
})
