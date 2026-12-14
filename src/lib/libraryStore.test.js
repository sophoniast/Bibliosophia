import { describe, expect, it } from 'vitest'
import {
  LibraryStorageError,
  exportLibrary,
  filterLibraryItems,
  loadLibrary,
  migrateReaderNotes,
  removeLibraryItem,
  upsertLibraryItem,
} from './libraryStore'

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    get length() {
      return map.size
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      if (this.failWrites) {
        const error = new Error('quota')
        error.name = 'QuotaExceededError'
        throw error
      }
      map.set(key, String(value))
    },
    removeItem(key) {
      map.delete(key)
    },
    failWrites: false,
  }
}

describe('personal library', () => {
  it('saves, filters, and removes a note without claiming cloud sync', () => {
    const storage = createStorage()
    const saved = upsertLibraryItem(storage, {
      id: 'note-1',
      type: 'note',
      book: 'John',
      chapter: 1,
      verse: 1,
      reference: 'John 1:1',
      body: 'The Word is already present.',
      excerpt: 'The Word is already present.',
    })
    expect(saved.source).toBe('Saved on this device')
    expect(loadLibrary(storage).items).toHaveLength(1)
    const groups = filterLibraryItems(loadLibrary(storage).items, { type: 'note', query: 'present' })
    expect(groups[0].entries[0].id).toBe('note-1')
    removeLibraryItem(storage, 'note-1')
    expect(loadLibrary(storage).items).toEqual([])
  })

  it('keeps the previous record when a write is refused', () => {
    const storage = createStorage()
    upsertLibraryItem(storage, {
      id: 'note-1',
      type: 'highlight',
      reference: 'John 1:4',
      body: 'life',
    })
    storage.failWrites = true
    expect(() => upsertLibraryItem(storage, {
      id: 'note-2',
      type: 'note',
      reference: 'John 1:5',
      body: 'draft that must survive',
    })).toThrow(LibraryStorageError)
    expect(loadLibrary(storage).items.map((item) => item.id)).toEqual(['note-1'])
  })

  it('imports an existing reader note once', () => {
    const storage = createStorage({
      'bibliosophia.readerState.John-1-kjv': JSON.stringify({
        notes: 'A note written before the library.',
        highlights: {},
      }),
    })
    const first = migrateReaderNotes(storage)
    const second = migrateReaderNotes(storage)
    expect(first).toHaveLength(1)
    expect(second).toHaveLength(0)
    expect(loadLibrary(storage).items[0].body).toContain('before the library')
    expect(exportLibrary(storage)).toContain('schemaVersion')
  })
})
