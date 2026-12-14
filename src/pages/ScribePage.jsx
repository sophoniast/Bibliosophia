import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { askReader } from '../lib/api'
import { hasSupabaseEnv } from '../lib/supabase'
import { upsertLibraryItem, LibraryStorageError } from '../lib/libraryStore'
import { browserStorage, readerHref } from '../lib/readingSession'
import { parsePassage } from '../lib/passageRef'

const STARTERS = [
  ['Exegesis', 'Give a concise exegesis of this passage.'],
  ['Historical context', 'What historical setting does this passage assume?'],
  ['Word study', 'Which words in this passage need careful language study, and what should I verify?'],
  ['Cross-references', 'Which canonical cross-references should I read beside this passage?'],
  ['Apologetics', 'What questions does this passage raise, and which claims need to be checked in the text?'],
  ['Chapter overview', 'Give a short overview of this chapter and name what is uncertain.'],
]

function ScribePage() {
  const [params, setParams] = useSearchParams()
  const storage = useMemo(() => browserStorage(), [])
  const requestRef = useRef(0)
  const saveCount = useRef(0)
  const [draft, setDraft] = useState('')
  const [lookup, setLookup] = useState('')
  const [lookupMessage, setLookupMessage] = useState('')
  const [status, setStatus] = useState(hasSupabaseEnv ? '' : 'No study assistant is configured. The draft stays on this page and is not sent.')
  const [answer, setAnswer] = useState(null)
  const [pending, setPending] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  const passage = {
    book: params.get('book') || '',
    chapter: params.get('chapter') || '',
    verse: params.get('verse') || '',
    translation: params.get('translation') || 'kjv',
    mode: params.get('mode') || 'study',
  }
  const reference = passage.book ? `${passage.book} ${passage.chapter || 1}:${passage.verse || 1}` : ''

  function setPassage(next) {
    const query = new URLSearchParams()
    if (next?.book) {
      query.set('book', next.book)
      query.set('chapter', String(next.chapter || 1))
      query.set('verse', String(next.verse || 1))
      query.set('translation', next.translation || passage.translation || 'kjv')
    }
    setParams(query, { replace: true })
  }

  function applyLookup(event) {
    event.preventDefault()
    const parsed = parsePassage(lookup)
    if (!parsed.ok) {
      const names = parsed.suggestions?.map((book) => book.book).join(', ')
      setLookupMessage(names ? `Try one of these: ${names}.` : 'That reference could not be read. The current passage is unchanged.')
      return
    }
    setPassage(parsed)
    setLookupMessage('')
    setLookup('')
  }

  async function submit(question = draft) {
    const text = question.trim()
    if (!text || pending) return
    if (text.length > 4000) {
      setStatus('Keep the question under 4,000 characters.')
      return
    }
    if (!hasSupabaseEnv) {
      setStatus('No study assistant is configured for this copy of Bibliosophia. The draft was not sent.')
      setAnswer(null)
      return
    }

    const requestId = requestRef.current + 1
    requestRef.current = requestId
    setPending(true)
    setStatus('Asking about the selected passage.')
    setAnswer(null)

    try {
      const result = await askReader({
        question: text,
        readingTitle: reference || 'Unspecified passage',
        reference,
        passageText: '',
      })
      if (requestRef.current !== requestId) return
      if (!result.available) {
        setAnswer(null)
        setStatus(result.reason)
        return
      }
      setAnswer(result)
      setStatus('Generated analysis. Check the wording in the Reader before treating it as the text.')
    } catch {
      if (requestRef.current !== requestId) return
      setStatus('The study assistant could not be reached. The draft is still here.')
    } finally {
      if (requestRef.current === requestId) setPending(false)
    }
  }

  function cancel() {
    requestRef.current += 1
    setPending(false)
    setStatus('Cancelled. The draft is still here.')
  }

  function saveStudy() {
    if (!answer?.answer) return
    try {
      saveCount.current += 1
      upsertLibraryItem(storage, {
        id: `study-${reference || 'note'}-${saveCount.current}`,
        type: 'study',
        book: passage.book,
        chapter: Number(passage.chapter) || 1,
        verse: Number(passage.verse) || 1,
        translation: passage.translation,
        reference: reference || 'Unspecified passage',
        title: draft.slice(0, 80) || 'Saved study',
        excerpt: answer.answer.slice(0, 180),
        body: answer.answer,
        attribution: 'Generated analysis',
        source: 'Saved on this device',
      })
      setSaveMessage('Saved on this device, with generated-analysis attribution.')
    } catch (error) {
      setSaveMessage(error instanceof LibraryStorageError ? error.message : 'The study could not be saved. It is still on this page.')
    }
  }

  return (
    <main className="scribe-page">
      <h1>What passage would you like to study?</h1>
      <p className="scribe-lead">Ask about the passage you choose. Private notes are not attached.</p>
      {reference ? (
        <p className="scribe-passage">
          <span>{reference}</span>
          <Link to={readerHref(passage)}>Open in Reader</Link>
          <button onClick={() => setPassage(null)} type="button">Clear passage</button>
        </p>
      ) : (
        <p className="scribe-passage">No passage is selected.</p>
      )}
      <form className="scribe-lookup" onSubmit={applyLookup}>
        <label htmlFor="scribe-lookup">Change passage</label>
        <input
          id="scribe-lookup"
          onChange={(event) => setLookup(event.target.value)}
          placeholder="John 1:1"
          value={lookup}
        />
        <button type="submit">Use reference</button>
      </form>
      {lookupMessage ? <p role="status">{lookupMessage}</p> : null}
      <div className="scribe-starters">
        {STARTERS.map(([label, prompt]) => (
          <button key={label} onClick={() => setDraft(prompt)} type="button">{label}</button>
        ))}
      </div>
      <label className="scribe-question" htmlFor="scribe-question">Question</label>
      <textarea
        id="scribe-question"
        maxLength={4000}
        onChange={(event) => setDraft(event.target.value)}
        value={draft}
      />
      <div className="scribe-actions">
        <button disabled={pending || !draft.trim()} onClick={() => submit()} type="button">Ask</button>
        {pending ? <button onClick={cancel} type="button">Cancel</button> : null}
        <span>{draft.length}/4000</span>
      </div>
      <p role="status">{status}</p>
      {answer?.answer ? (
        <article className="scribe-answer">
          <h2>Generated analysis</h2>
          <p>{answer.answer}</p>
          {reference ? <Link to={readerHref(passage)}>Verify in the Reader</Link> : null}
          <button onClick={saveStudy} type="button">Save study</button>
          {saveMessage ? <p role="status">{saveMessage}</p> : null}
        </article>
      ) : null}
    </main>
  )
}

export default ScribePage
