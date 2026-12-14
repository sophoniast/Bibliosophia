import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  exportLibrary,
  filterLibraryItems,
  loadLibrary,
  migrateReaderNotes,
  removeLibraryItem,
  upsertLibraryItem,
  LibraryStorageError,
} from '../lib/libraryStore'
import { browserStorage, readerHref } from '../lib/readingSession'

const FILTERS = [
  ['all', 'All'],
  ['note', 'Notes'],
  ['bookmark', 'Bookmarks'],
  ['highlight', 'Highlights'],
  ['study', 'Saved studies'],
]

function LibraryPage() {
  const storage = useMemo(() => browserStorage(), [])
  const [items, setItems] = useState(() => {
    migrateReaderNotes(storage)
    return loadLibrary(storage).items
  })
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('reference')
  const [message, setMessage] = useState('Saved on this device.')
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [undo, setUndo] = useState(null)

  function refresh() {
    setItems(loadLibrary(storage).items)
  }

  const groups = filterLibraryItems(items, { type, query, group })

  function saveEdit() {
    if (!editing) return
    try {
      upsertLibraryItem(storage, {
        ...editing,
        body: draft,
        excerpt: draft.slice(0, 180),
      })
      setEditing(null)
      setDraft('')
      setMessage('Saved on this device.')
      refresh()
    } catch (error) {
      setMessage(error instanceof LibraryStorageError ? `${error.message} The draft is still in the editor.` : 'The note could not be saved.')
    }
  }

  function remove(item) {
    if (pendingDelete !== item.id) {
      setPendingDelete(item.id)
      return
    }
    const removed = removeLibraryItem(storage, item.id)
    setUndo(removed)
    setPendingDelete(null)
    setMessage('Removed. You can undo that.')
    refresh()
  }

  function restore() {
    if (!undo) return
    upsertLibraryItem(storage, undo)
    setUndo(null)
    setMessage('Restored.')
    refresh()
  }

  function download() {
    const blob = new Blob([exportLibrary(storage)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'bibliosophia-library.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="library-page">
      <h1>Library</h1>
      <p>Notes, bookmarks, highlights, and saved studies stored on this device. This is not cloud sync.</p>
      <div className="library-tools">
        <label>
          Search
          <input onChange={(event) => setQuery(event.target.value)} value={query} />
        </label>
        <label>
          Group
          <select onChange={(event) => setGroup(event.target.value)} value={group}>
            <option value="reference">Reference</option>
            <option value="date">Date</option>
          </select>
        </label>
        <button onClick={download} type="button">Export</button>
      </div>
      <div className="library-filters" role="tablist" aria-label="Library filters">
        {FILTERS.map(([id, label]) => (
          <button aria-selected={type === id} className={type === id ? 'active' : ''} key={id} onClick={() => setType(id)} type="button">{label}</button>
        ))}
      </div>
      <p role="status">{message}</p>
      {undo ? <button onClick={restore} type="button">Undo remove</button> : null}
      {groups.length === 0 ? (
        <p className="library-empty">Nothing is saved here yet. <Link to="/reader">Return to the Reader</Link> to keep a note or highlight.</p>
      ) : groups.map((section) => (
        <section key={section.label}>
          <h2>{section.label}</h2>
          <ul>
            {section.entries.map((item) => (
              <li key={item.id}>
                <strong>{item.type}</strong>
                <span>{item.reference}</span>
                {editing?.id === item.id ? (
                  <>
                    <textarea onChange={(event) => setDraft(event.target.value)} value={draft} />
                    <button onClick={saveEdit} type="button">Save</button>
                    <button onClick={() => setEditing(null)} type="button">Cancel</button>
                  </>
                ) : (
                  <p>{item.excerpt || item.body}</p>
                )}
                {item.attribution ? <em>{item.attribution}</em> : null}
                <Link to={readerHref(item)}>Open passage</Link>
                {item.type === 'note' || item.type === 'study' ? (
                  <button onClick={() => { setEditing(item); setDraft(item.body || '') }} type="button">Edit</button>
                ) : null}
                <button onClick={() => remove(item)} type="button">
                  {pendingDelete === item.id ? 'Confirm remove' : item.type === 'bookmark' ? 'Remove bookmark' : 'Remove'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

export default LibraryPage
