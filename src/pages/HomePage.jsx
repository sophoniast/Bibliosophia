import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './../hub.css'
import { loadLibrary } from '../lib/libraryStore'
import { browserStorage, readReadingPosition, readerHref } from '../lib/readingSession'
import {
  HUB_SUBTITLE,
  constellationLetters,
  dailyPassage,
  openingAction,
  recentStudies,
} from '../lib/hubOpening'

function placeLetters(container, letters) {
  const width = container.clientWidth || 1
  const height = container.clientHeight || 1
  const centerX = width / 2
  const centerY = height / 2
  const radiusX = Math.max(180, width * 0.46)
  const radiusY = Math.max(140, height * 0.42)
  container.replaceChildren()
  letters.forEach((letter, index) => {
    const node = document.createElement('span')
    node.className = 'hub-letter'
    node.textContent = letter
    const angle = (index / letters.length) * Math.PI * 2 - Math.PI / 2
    node.style.left = `${centerX + Math.cos(angle) * radiusX}px`
    node.style.top = `${centerY + Math.sin(angle) * radiusY}px`
    node.style.fontSize = `${16 + (index % 4) * 6}px`
    node.style.animationDelay = `${(index % 12) * 40}ms`
    container.appendChild(node)
  })
}

function HomePage() {
  const fieldRef = useRef(null)
  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )
  const [position, setPosition] = useState(() => readReadingPosition())
  const [intro, setIntro] = useState(!reducedMotion)
  const passage = useMemo(() => dailyPassage(new Date()), [])
  const action = openingAction(position)
  const studies = useMemo(() => recentStudies(loadLibrary(browserStorage()).items), [])

  useEffect(() => {
    const refresh = () => setPosition(readReadingPosition())
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])

  useEffect(() => {
    const field = fieldRef.current
    if (!field) return undefined
    placeLetters(field, constellationLetters(passage.text))
    const onResize = () => placeLetters(field, constellationLetters(passage.text))
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
    }
  }, [passage.text])

  useEffect(() => {
    if (!intro) return undefined
    const timer = window.setTimeout(() => setIntro(false), 1100)
    return () => window.clearTimeout(timer)
  }, [intro])

  useEffect(() => {
    const field = fieldRef.current
    if (!field) return undefined
    const sync = () => field.classList.toggle('is-paused', document.hidden)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  return (
    <main className={`hub${intro && !reducedMotion ? ' is-intro' : ''}`}>
      <section className="hub-opening" aria-label="Opening">
        <div
          aria-hidden="true"
          className={`hub-constellation${intro || reducedMotion ? '' : ' is-idle'}`}
          ref={fieldRef}
        />
        <div className="hub-plate">
          <h1 className="hub-wordmark">Bibliosophia</h1>
          <p className="hub-subtitle">{HUB_SUBTITLE}</p>
          <Link className="hub-read" to={action.href}>{action.label}</Link>
          <div className="hub-intro-controls">
            {intro && !reducedMotion ? (
              <button onClick={() => setIntro(false)} type="button">Skip introduction</button>
            ) : (
              <button onClick={() => setIntro(true)} type="button">Replay introduction</button>
            )}
          </div>
        </div>
      </section>

      <div className="hub-below">
        <p className="hub-kicker">Today in the King James Version</p>
        <p className="hub-verse" lang="en">{passage.text}</p>
        <p className="hub-reference">{passage.reference}</p>
        <Link className="hub-context" to={readerHref({ book: passage.book, chapter: passage.chapter, verse: passage.verse, translation: 'kjv' })}>
          Read in context
        </Link>
        <p className="hub-commentary">
          <strong>Editorial note. </strong>
          {passage.editorial}
          {' '}
          No published commentary source is attached to this gloss.
        </p>

        {studies.length ? (
          <>
            <p className="hub-kicker">Saved on this device</p>
            <ul className="hub-recent">
              {studies.map((item) => (
                <li key={item.id}>
                  <Link to={item.href}>
                    <small>{item.type} · {item.reference}</small>
                    <span>{item.excerpt}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </main>
  )
}

export default HomePage
