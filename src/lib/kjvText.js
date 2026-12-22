import { BOOK_BY_ID } from './crossRef'

const chapterCache = new Map()
const bookCache = new Map()

function chapterKey(bookId, chapter) {
  return `${bookId}.${chapter}`
}

async function loadLocalBook(bookId, fetcher = fetch) {
  if (!bookCache.has(bookId)) {
    const request = Promise.resolve(fetcher(`/kjv/${bookId}.json`))
      .then(async (response) => {
        if (!response.ok) throw new Error(`KJV shard ${bookId} failed`)
        return response.json()
      })
      .catch((error) => {
        bookCache.delete(bookId)
        throw error
      })
    bookCache.set(bookId, request)
  }
  return bookCache.get(bookId)
}

async function fetchRemoteChapter(bookId, chapter) {
  const book = BOOK_BY_ID[bookId]
  if (!book) return []
  const response = await fetch(`https://bible-api.com/data/kjv/${book.id}/${chapter}`)
  if (!response.ok) return []
  const payload = await response.json()
  return Array.isArray(payload.verses)
    ? payload.verses
      .map((verse) => ({
        number: Number(verse.verse),
        text: String(verse.text || '').replace(/\s+/g, ' ').trim(),
      }))
      .filter((verse) => verse.number && verse.text)
    : []
}

export async function loadChapterVerses(bookId, chapter) {
  const key = chapterKey(bookId, chapter)
  if (!chapterCache.has(key)) {
    const request = (async () => {
      try {
        const book = await loadLocalBook(bookId)
        const verses = book?.chapters?.[String(chapter)] || {}
        const rows = Object.entries(verses).map(([number, text]) => ({
          number: Number(number),
          text,
        }))
        if (rows.length) return rows
      } catch {
        // Fall through to the same public Bible API the Reader uses.
      }
      return fetchRemoteChapter(bookId, chapter)
    })()
    chapterCache.set(key, request)
  }
  return chapterCache.get(key)
}

export async function loadKjvPassage(node) {
  const startBook = BOOK_BY_ID[node.bookId]
  const endBookId = node.endBookId || node.bookId
  const endChapter = node.endChapter || node.chapter
  const endVerse = node.endVerse || node.verse
  if (!startBook) return ''

  if (node.bookId === endBookId && node.chapter === endChapter) {
    const verses = await loadChapterVerses(node.bookId, node.chapter)
    return verses
      .filter((item) => item.number >= node.verse && item.number <= endVerse)
      .map((item) => item.text)
      .join(' ')
      .trim()
  }

  const startVerses = await loadChapterVerses(node.bookId, node.chapter)
  const startText = startVerses
    .filter((item) => item.number >= node.verse)
    .map((item) => item.text)
    .join(' ')

  if (node.bookId === endBookId) {
    const endVerses = await loadChapterVerses(endBookId, endChapter)
    const endText = endVerses
      .filter((item) => item.number <= endVerse)
      .map((item) => item.text)
      .join(' ')
    return `${startText} ${endText}`.trim()
  }

  const endVerses = await loadChapterVerses(endBookId, endChapter)
  const endText = endVerses
    .filter((item) => item.number <= endVerse)
    .map((item) => item.text)
    .join(' ')
  return `${startText} ${endText}`.trim()
}
