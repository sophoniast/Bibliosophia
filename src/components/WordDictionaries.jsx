import { useEffect, useState } from 'react'
import { lookupStrongs, lookupWebster, strongsLanguage } from '../lib/dictionaries'

export default function WordDictionaries({ englishWord, strongsId, onReturn }) {
  const [strongs, setStrongs] = useState(null)
  const [webster, setWebster] = useState(null)
  const [status, setStatus] = useState('')

  useEffect(() => {
    let cancelled = false
    const identifier = /^[GH]\d+$/i.test(String(strongsId || '')) ? String(strongsId).toUpperCase() : ''
    Promise.all([
      identifier ? lookupStrongs(identifier) : Promise.resolve(null),
      englishWord ? lookupWebster(englishWord) : Promise.resolve(null),
    ]).then(([strongsEntry, websterEntry]) => {
      if (cancelled) return
      setStrongs(strongsEntry)
      setWebster(websterEntry)
      setStatus('')
    }).catch(() => {
      if (cancelled) return
      setStatus('A dictionary file could not be loaded.')
    })
    return () => {
      cancelled = true
    }
  }, [englishWord, strongsId])

  const strongsCode = strongsLanguage(strongsId)

  return (
    <div className="word-dictionaries">
      <div className="dict-actions">
        <button onClick={onReturn} type="button">Return to this verse</button>
      </div>
      {status ? <p role="status">{status}</p> : null}
      <section className="dict-card dict-strongs">
        <p className="dict-kicker">Strong’s Concordance</p>
        {strongs ? (
          <>
            <h4>
              <span>{strongs.id}</span>
              {' '}
              <strong lang={strongs.language === 'Greek' ? 'grc' : 'he'} dir={strongs.language === 'Hebrew' ? 'rtl' : 'ltr'}>{strongs.lemma}</strong>
            </h4>
            {strongs.translit ? <p className="dict-translit">{strongs.translit}</p> : <p>This transcription does not include a transliteration.</p>}
            <p>{strongs.def}</p>
            {strongs.kjv ? <p className="dict-kjv">KJV renderings: {strongs.kjv}</p> : null}
          </>
        ) : (
          <p>
            {strongsCode
              ? `No entry was found for ${String(strongsId).toUpperCase()}.`
              : 'No Strong’s number is stored for this English word, so a Hebrew or Greek entry is not linked. The number is not guessed.'}
          </p>
        )}
        <p className="dict-credit">James Strong, 1890/1894, public domain. Digital text: Open Scriptures, CC-BY-SA.</p>
      </section>
      <section className="dict-card dict-webster">
        <p className="dict-kicker">Webster’s 1828</p>
        {webster ? (
          <>
            <h4>{webster.word}</h4>
            {webster.matchedForm === 'related' ? <p>Shown from the related headword, not a different spelling in the verse.</p> : null}
            <p>{webster.text}</p>
          </>
        ) : (
          <p>Webster’s 1828 has no headword for “{englishWord}”.</p>
        )}
        <p className="dict-credit">Noah Webster, An American Dictionary of the English Language, 1828. Public domain. There is no 1811 Merriam-Webster; this is the 1828 dictionary.</p>
      </section>
    </div>
  )
}
