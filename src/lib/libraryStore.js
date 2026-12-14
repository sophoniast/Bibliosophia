export const LIBRARY_KEY = 'bibliosophia.library'
export const LIBRARY_SCHEMA = 1

export class LibraryStorageError extends Error {
  constructor(message, code) {
    super(message)
    this.name = 'LibraryStorageError'
    this.code = code
  }
}

function emptyLibrary() {
  return { schemaVersion: LIBRARY_SCHEMA, items: [] }
}

function readRaw(storage) {
  try {
    return storage.getItem(LIBRARY_KEY)
  } catch {
    throw new LibraryStorageError('Saved work on this device could not be read.', 'denied')
  }
}

export function loadLibrary(storage) {
  const raw = readRaw(storage)
  if (!raw) return emptyLibrary()

  try {
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.items)) return emptyLibrary()
    return {
      schemaVersion: LIBRARY_SCHEMA,
      items: parsed.items.filter((item) => item && item.id && item.type),
    }
  } catch {
    return emptyLibrary()
  }
}

function persist(storage, library) {
  const payload = JSON.stringify({
    schemaVersion: LIBRARY_SCHEMA,
    items: library.items,
  })

  try {
    storage.setItem(LIBRARY_KEY, payload)
  } catch (error) {
    const quota = error?.name === 'QuotaExceededError' || error?.code === 22
    throw new LibraryStorageError(
      quota
        ? 'This device is out of space for saved work. Copy the draft before leaving.'
        : 'This device refused to save. The draft is still in the editor.',
      quota ? 'quota' : 'denied',
    )
  }

  return loadLibrary(storage)
}

export function upsertLibraryItem(storage, item) {
  const library = loadLibrary(storage)
  const now = new Date().toISOString()
  const next = {
    schemaVersion: LIBRARY_SCHEMA,
    id: item.id || `item-${Date.now()}`,
    type: item.type,
    book: item.book || '',
    chapter: Number(item.chapter) || 1,
    verse: Number(item.verse) || 1,
    translation: item.translation || 'kjv',
    reference: item.reference || '',
    title: item.title || '',
    excerpt: item.excerpt || '',
    body: item.body || '',
    source: item.source || 'Saved on this device',
    attribution: item.attribution || '',
    createdAt: item.createdAt || now,
    updatedAt: now,
  }

  const index = library.items.findIndex((entry) => entry.id === next.id)
  if (index >= 0) {
    next.createdAt = library.items[index].createdAt || next.createdAt
    library.items[index] = next
  } else {
    library.items.unshift(next)
  }

  persist(storage, library)
  return next
}

export function removeLibraryItem(storage, id) {
  const library = loadLibrary(storage)
  const removed = library.items.find((item) => item.id === id) || null
  library.items = library.items.filter((item) => item.id !== id)
  persist(storage, library)
  return removed
}

export function filterLibraryItems(items, { type = 'all', query = '', group = 'reference' } = {}) {
  const needle = query.trim().toLowerCase()
  const filtered = items.filter((item) => {
    if (type !== 'all' && item.type !== type) return false
    if (!needle) return true
    return [item.reference, item.title, item.excerpt, item.body, item.book]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })

  const groups = new Map()
  filtered.forEach((item) => {
    const key = group === 'date'
      ? (item.updatedAt || item.createdAt || '').slice(0, 10) || 'Undated'
      : item.reference || 'Unreferenced'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  })

  return Array.from(groups.entries()).map(([label, entries]) => ({ label, entries }))
}

export function migrateReaderNotes(storage, { prefix = 'bibliosophia.readerState.' } = {}) {
  const keys = []
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(prefix)) keys.push(key)
    }
  } catch {
    return []
  }

  const imported = []
  keys.forEach((key) => {
    let parsed
    try {
      parsed = JSON.parse(storage.getItem(key) || '')
    } catch {
      parsed = null
    }
    const notes = String(parsed?.notes || '').trim()
    if (!notes) return
    const readingKey = key.slice(prefix.length)
    const id = `legacy-note:${readingKey}`
    const existing = loadLibrary(storage).items.some((item) => item.id === id)
    if (existing) return
    const [book, chapter, translation] = readingKey.split('-')
    imported.push(upsertLibraryItem(storage, {
      id,
      type: 'note',
      book: book || '',
      chapter: Number(chapter) || 1,
      verse: 1,
      translation: translation || 'kjv',
      reference: book ? `${book} ${Number(chapter) || 1}` : readingKey,
      title: 'Note',
      excerpt: notes.slice(0, 180),
      body: notes,
      source: 'Saved on this device',
      attribution: 'Personal note',
    }))
  })

  return imported
}

export function exportLibrary(storage) {
  return JSON.stringify(loadLibrary(storage), null, 2)
}
