import { describe, expect, it } from 'vitest'
import { parsePassage } from './passageRef'

describe('passage lookup', () => {
  it('resolves John and 1 John as different books', () => {
    const john = parsePassage('John 1:1')
    const first = parsePassage('1 John 1:1')
    expect(john.ok).toBe(true)
    expect(first.ok).toBe(true)
    expect(john.book).toBe('John')
    expect(first.book).toBe('1 John')
    expect(john.chapter).toBe(1)
    expect(john.verse).toBe(1)
  })

  it('accepts an abbreviated range', () => {
    const parsed = parsePassage('Jn 1:1-5')
    expect(parsed).toMatchObject({ ok: true, book: 'John', chapter: 1, verse: 1, endVerse: 5 })
  })

  it('rejects an inverted range without inventing a book', () => {
    const parsed = parsePassage('John 1:5-1')
    expect(parsed.ok).toBe(false)
    expect(parsed.reason).toBe('invalid-range')
    expect(parsed.book.book).toBe('John')
  })

  it('rejects a chapter the book does not contain', () => {
    const parsed = parsePassage('Obadiah 4:1')
    expect(parsed.ok).toBe(false)
    expect(parsed.reason).toBe('invalid-chapter')
  })

  it('offers suggestions for an incomplete name', () => {
    const parsed = parsePassage('Jo')
    expect(parsed.ok).toBe(false)
    expect(parsed.suggestions.map((book) => book.book)).toEqual(expect.arrayContaining(['Job', 'Joel', 'John', 'Jonah', 'Joshua']))
  })
})
