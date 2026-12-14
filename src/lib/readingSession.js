export const READING_POSITION_KEY = 'bibliosophia.readingPosition'
export const RETURN_STUDY_KEY = 'bibliosophia.returnStudy'

function memory() {
  const store = new Map()
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  }
}

export function browserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage
  } catch {
    // Private mode and blocked storage fall through to memory.
  }
  return memory()
}

function readJson(storage, key) {
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function readReadingPosition(storage = browserStorage()) {
  const parsed = readJson(storage, READING_POSITION_KEY)
  if (!parsed?.book || !parsed.chapter) return null
  return {
    book: String(parsed.book),
    chapter: Number(parsed.chapter) || 1,
    verse: Number(parsed.verse) || 1,
    translation: parsed.translation || 'kjv',
    mode: parsed.mode || 'study',
    word: parsed.word || '',
    tokenIndex: Number.isInteger(parsed.tokenIndex) ? parsed.tokenIndex : null,
  }
}

export function writeReadingPosition(position, storage = browserStorage()) {
  const next = {
    book: position.book,
    chapter: Number(position.chapter) || 1,
    verse: Number(position.verse) || 1,
    translation: position.translation || 'kjv',
    mode: position.mode || 'study',
    word: position.word || '',
    tokenIndex: Number.isInteger(position.tokenIndex) ? position.tokenIndex : null,
  }
  storage.setItem(READING_POSITION_KEY, JSON.stringify(next))
  return next
}

export function readReturnStudy(storage = browserStorage()) {
  return readJson(storage, RETURN_STUDY_KEY)
}

export function writeReturnStudy(position, storage = browserStorage()) {
  const next = {
    ...readReadingPosition(storage),
    ...position,
    savedAt: new Date().toISOString(),
  }
  storage.setItem(RETURN_STUDY_KEY, JSON.stringify(next))
  return next
}

export function readerHref(position = {}) {
  const params = new URLSearchParams()
  if (position.book) params.set('book', position.book)
  if (position.chapter) params.set('chapter', String(position.chapter))
  if (position.verse) params.set('verse', String(position.verse))
  if (position.translation) params.set('translation', position.translation)
  if (position.mode) params.set('mode', position.mode)
  const query = params.toString()
  return query ? `/reader?${query}` : '/reader'
}

export function readInitialReaderLocation(search = '', storage = browserStorage()) {
  const params = new URLSearchParams(search)
  const shared = params.get('book') || params.get('chapter') || params.get('verse') || params.get('translation')
  if (shared) {
    return {
      book: params.get('book') || 'John',
      chapter: Number(params.get('chapter') || 1),
      verse: Number(params.get('verse') || 1),
      translation: params.get('translation') || 'kjv',
      mode: params.get('mode') || 'study',
      fromLink: true,
    }
  }

  const saved = readReadingPosition(storage)
  if (saved) return { ...saved, fromLink: false }
  return {
    book: 'John',
    chapter: 1,
    verse: 1,
    translation: 'kjv',
    mode: 'study',
    fromLink: false,
  }
}
