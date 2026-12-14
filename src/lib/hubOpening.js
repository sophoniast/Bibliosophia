import { readerHref } from './readingSession'

export const HUB_SUBTITLE = 'Scripture. Wisdom. Understanding.'

export const DAILY_PASSAGES = [
  {
    book: 'John',
    chapter: 1,
    verse: 1,
    reference: 'John 1:1',
    translation: 'kjv',
    text: 'In the beginning was the Word, and the Word was with God, and the Word was God.',
    editorial: 'Logos names the divine self-expression, not a casual spoken word. This note is the site’s own gloss.',
  },
  {
    book: 'Genesis',
    chapter: 1,
    verse: 2,
    reference: 'Genesis 1:2',
    translation: 'kjv',
    text: 'And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.',
    editorial: 'Tohu wa-bohu names desolation before the ordering work of God. This note is the site’s own gloss.',
  },
  {
    book: 'Psalms',
    chapter: 36,
    verse: 9,
    reference: 'Psalm 36:9',
    translation: 'kjv',
    text: 'For with thee is the fountain of life: in thy light shall we see light.',
    editorial: 'Life and light are paired, so understanding is received rather than invented. This note is the site’s own gloss.',
  },
]

export function openingAction(position) {
  if (position?.book && position.chapter) {
    const verse = position.verse || 1
    return {
      href: readerHref(position),
      label: `Continue reading ${position.book} ${position.chapter}:${verse}`,
    }
  }
  return { href: '/reader', label: 'Read Scripture' }
}

export function dailyPassage(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0)
  const day = Math.floor((date - start) / 86400000)
  const index = ((day % DAILY_PASSAGES.length) + DAILY_PASSAGES.length) % DAILY_PASSAGES.length
  return DAILY_PASSAGES[index]
}

export function recentStudies(items = [], limit = 4) {
  return [...items]
    .filter((item) => item && (item.reference || item.book))
    .sort((left, right) => String(right.updatedAt || right.createdAt || '').localeCompare(String(left.updatedAt || left.createdAt || '')))
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      type: item.type || 'note',
      reference: item.reference || `${item.book} ${item.chapter || 1}:${item.verse || 1}`,
      excerpt: item.excerpt || item.body || '',
      href: readerHref(item),
    }))
}

export function constellationLetters(text, count = 42) {
  const source = String(text || '').replace(/[^A-Za-z]/g, '')
  if (!source) return []
  const letters = []
  while (letters.length < count) {
    letters.push(...source.split(''))
  }
  return letters.slice(0, count)
}
