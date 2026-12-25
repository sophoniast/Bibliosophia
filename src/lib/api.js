import { assistantOutcome } from './assistant'
import { DAILY_VERSES, READINGS } from '../data/readerContent'
import { JOURNEYS } from '../data/journeys'
import { CANONICAL_BOOKS, DEFAULT_TRANSLATION, getCanonicalBook, getTranslation } from '../data/bibleCanon'
import { supabase, ensureSupabaseSession, hasSupabaseEnv } from './supabase'

const DEFAULT_PREFERENCES = {
  fontScale: 1.25,
  lineHeight: 1.7,
  mode: 'night',
  themeName: 'lumen',
}

const PREFERENCES_STORAGE_KEY = 'bibliosophia.preferences'
const READER_STATE_STORAGE_PREFIX = 'bibliosophia.readerState.'

async function searchWikimediaFallback(query) {
  const response = await fetch(
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url&iiurlwidth=640&format=json&origin=*`,
  )
  const payload = await response.json()
  const pages = Object.values(payload.query?.pages || {})

  const results = pages
    .map((page) => {
      const imageInfo = page.imageinfo?.[0]
      if (!imageInfo?.thumburl || !imageInfo?.url) return null

      return {
        id: `commons-${page.pageid}`,
        title: page.title.replace(/^File:/, ''),
        thumb: imageInfo.thumburl,
        full: imageInfo.url,
        source: 'Wikimedia Commons',
      }
    })
    .filter(Boolean)

  return { results }
}

function isFiniteCoordinate(value) {
  return Number.isFinite(Number(value))
}

function normalizeJourney(journey) {
  if (!journey || !journey.id || !journey.title) return null

  const points = Array.isArray(journey.points)
    ? journey.points
      .map((point) => ({
        ...point,
        lat: Number(point.lat),
        lon: Number(point.lon),
        lore: {
          political: point.lore?.political || 'Regional powers, trade routes, and local rulers shaped this location.',
          religion: point.lore?.religion || 'The place intersects biblical worship, covenant memory, or rival religious claims.',
          spiritual: point.lore?.spiritual || 'This stop highlights how geography carries theological meaning in the biblical story.',
          funFact: point.lore?.funFact || 'Use this waypoint as a visual anchor for reading the surrounding passage.',
        },
      }))
      .filter((point) => isFiniteCoordinate(point.lat) && isFiniteCoordinate(point.lon) && point.name)
    : []

  const path = Array.isArray(journey.path)
    ? journey.path
      .map((coordinate) => [Number(coordinate?.[0]), Number(coordinate?.[1])])
      .filter(([lat, lon]) => isFiniteCoordinate(lat) && isFiniteCoordinate(lon))
    : []

  const normalizedPath = path.length >= 2 ? path : points.map((point) => [point.lat, point.lon])

  if (!points.length || normalizedPath.length < 2) return null

  return {
    ...journey,
    books: journey.books || 'Canonical Scripture',
    civilizations: Array.isArray(journey.civilizations) ? journey.civilizations : [],
    description: journey.description || 'A canonical biblical geography route.',
    path: normalizedPath,
    points,
  }
}

function mergeCanonicalJourneys(remoteJourneys = []) {
  const canonical = JOURNEYS.map(normalizeJourney).filter(Boolean)
  const merged = new Map(canonical.map((journey) => [journey.id, journey]))

  remoteJourneys
    .map(normalizeJourney)
    .filter(Boolean)
    .forEach((journey) => {
      merged.set(journey.id, {
        ...merged.get(journey.id),
        ...journey,
      })
    })

  return Array.from(merged.values())
}

export async function getHomeData() {
  if (!hasSupabaseEnv) {
    return {
      dailyVerse: getDailyVerseFallback(),
      journeys: JOURNEYS.map(({ books, description, id, title }) => ({ books, description, id, title })),
      readings: Object.entries(READINGS).map(([book, reading]) => ({
        book,
        category: reading.category,
        subtitle: reading.subtitle,
        title: reading.title,
      })),
    }
  }

  const dayOfYear = getDayOfYearIndex()
  const { data, error } = await supabase
    .from('app_daily_verses')
    .select('ref, verse, exegesis')
    .eq('day_of_year', dayOfYear)
    .maybeSingle()

  if (error) throw error

  return {
    dailyVerse: data || getDailyVerseFallback(),
  }
}

export async function getJourneys() {
  return mergeCanonicalJourneys()
}

export async function getPreferences() {
  return readLocalPreferences()
}

export async function savePreferences(payload) {
  const preferences = {
    ...DEFAULT_PREFERENCES,
    ...readLocalPreferences(),
    ...payload,
    fontScale: Number(payload.fontScale ?? readLocalPreferences().fontScale),
    lineHeight: Number(payload.lineHeight ?? readLocalPreferences().lineHeight),
  }

  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // Preference persistence is a convenience only.
  }

  return preferences
}

export async function getReadings() {
  return CANONICAL_BOOKS.map((item) => ({
    availableChapters: Array.from({ length: item.chapters }, (_, index) => index + 1),
    book: item.book,
    category: item.category,
    chapter: 1,
    id: item.id,
    key: `${item.book}-1`,
    subtitle: `${item.chapters} canonical chapter${item.chapters === 1 ? '' : 's'} available for study.`,
    title: item.title,
  }))
}

export async function getReading(book, chapter = 1, translation = DEFAULT_TRANSLATION) {
  const canonicalBook = getCanonicalBook(book)
  const chapterNumber = Math.min(Math.max(Number(chapter) || 1, 1), canonicalBook.chapters)
  const selectedTranslation = getTranslation(translation)
  const localReading = READINGS[book]

  try {
    const controller = new AbortController()
    const timeout = globalThis.setTimeout(() => controller.abort(), 10000)
    const response = await fetch(
      `https://bible-api.com/data/${encodeURIComponent(selectedTranslation.id)}/${canonicalBook.id}/${chapterNumber}`,
      { signal: controller.signal },
    )
    globalThis.clearTimeout(timeout)

    if (!response.ok) throw new Error(`Bible API responded with ${response.status}`)

    const payload = await response.json()
    const verses = Array.isArray(payload.verses)
      ? payload.verses
        .map((verse) => ({
          number: Number(verse.verse),
          text: String(verse.text || '').replace(/\s+/g, ' ').trim(),
        }))
        .filter((verse) => verse.number && verse.text)
      : []

    if (!verses.length) throw new Error('No verses returned for this passage.')

    return {
      availableChapters: Array.from({ length: canonicalBook.chapters }, (_, index) => index + 1),
      chapter: chapterNumber,
      category: canonicalBook.category,
      crossRefs: localReading?.crossRefs || [],
      key: `${canonicalBook.book}-${chapterNumber}-${selectedTranslation.id}`,
      lexicon: localReading?.lexicon || {},
      source: {
        license: payload.translation?.license || selectedTranslation.license,
        translation: payload.translation?.name || selectedTranslation.label,
        translationId: payload.translation?.identifier || selectedTranslation.id,
      },
      subtitle: `${selectedTranslation.label} (${selectedTranslation.license}). Loaded from a freely distributable scripture source.`,
      title: canonicalBook.title,
      verses,
    }
  } catch {
    if (localReading) {
      return {
        ...localReading,
        source: {
          license: 'Local fallback',
          translation: 'Sample reader text',
          translationId: 'local',
        },
      }
    }

    return {
      availableChapters: Array.from({ length: canonicalBook.chapters }, (_, index) => index + 1),
      chapter: chapterNumber,
      category: canonicalBook.category,
      crossRefs: [],
      key: `${canonicalBook.book}-${chapterNumber}-unavailable`,
      lexicon: {},
      source: {
        license: 'Unavailable',
        translation: selectedTranslation.label,
        translationId: selectedTranslation.id,
      },
      subtitle: 'This chapter could not be loaded. Check the network connection or choose another free translation.',
      title: canonicalBook.title,
      verses: [
        {
          number: 1,
          text: 'This chapter is temporarily unavailable in the selected translation.',
        },
      ],
    }
  }
}

export async function getReaderState(readingKey) {
  return readLocalReaderState(readingKey)
}

export async function saveReaderState(readingKey, payload) {
  const state = {
    highlights: payload.highlights || {},
    notes: payload.notes || '',
    readingKey,
  }

  try {
    window.localStorage.setItem(`${READER_STATE_STORAGE_PREFIX}${readingKey}`, JSON.stringify(state))
  } catch (error) {
    const quota = error?.name === 'QuotaExceededError' || error?.code === 22
    const failure = new Error(quota
      ? 'This device is out of space. The note is still in the editor.'
      : 'This device refused to save. The note is still in the editor.')
    failure.code = quota ? 'quota' : 'denied'
    throw failure
  }

  return state
}

export async function askReader(payload) {
  if (!hasSupabaseEnv) {
    return assistantOutcome({ configured: false })
  }

  try {
    await ensureSupabaseSession()
    const { data, error } = await supabase.functions.invoke('reader-ai', {
      body: {
        question: payload.question,
        readingTitle: payload.readingTitle,
        reference: payload.reference,
        passageText: payload.passageText,
      },
    })

    return assistantOutcome({
      configured: true,
      error,
      answer: data?.answer,
    })
  } catch (error) {
    return assistantOutcome({ configured: true, error, answer: '' })
  }
}

export async function searchVerseImageLibrary(payload) {
  if (payload?.source === 'commons') {
    return searchWikimediaFallback(payload.query || '')
  }

  if (!hasSupabaseEnv) {
    return {
      results: [],
    }
  }

  try {
    await ensureSupabaseSession()
    const { data, error } = await supabase.functions.invoke('image-search', {
      body: payload,
    })

    if (error) {
      const response = error.context
      if (response instanceof Response) {
        try {
          const errorPayload = await response.json()
          throw new Error(errorPayload.error || `Image search failed (${response.status}).`)
        } catch {
          throw new Error(`Image search failed (${response.status}).`)
        }
      }

      throw error
    }

    return data
  } catch {
    return {
      results: [],
    }
  }
}

export async function getVerseImageSources() {
  if (!hasSupabaseEnv) {
    return {
      sources: [{ id: 'commons', label: 'Wikimedia Commons', enabled: true }],
    }
  }

  await ensureSupabaseSession()
  const { data, error } = await supabase.functions.invoke('image-search', {
    body: { action: 'sources' },
  })

  if (error) {
    return {
      sources: [{ id: 'commons', label: 'Wikimedia Commons', enabled: true }],
    }
  }

  return data
}

function readLocalPreferences() {
  const empty = {
    ...DEFAULT_PREFERENCES,
    mode: null,
    themeName: null,
    hasTheme: false,
  }

  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY)
    if (!raw) return empty
    const parsed = JSON.parse(raw)

    return {
      fontScale: Number(parsed.fontScale ?? DEFAULT_PREFERENCES.fontScale),
      lineHeight: Number(parsed.lineHeight ?? DEFAULT_PREFERENCES.lineHeight),
      mode: parsed.mode ?? null,
      themeName: parsed.themeName ?? null,
      themeChosen: parsed.themeChosen === true,
      hasTheme: Boolean(parsed.themeName),
    }
  } catch {
    return empty
  }
}

function readLocalReaderState(readingKey) {
  try {
    const raw = window.localStorage.getItem(`${READER_STATE_STORAGE_PREFIX}${readingKey}`)
    if (!raw) {
      return {
        highlights: {},
        notes: '',
        readingKey,
      }
    }

    const parsed = JSON.parse(raw)
    return {
      highlights: parsed.highlights || {},
      notes: parsed.notes || '',
      readingKey,
    }
  } catch {
    return {
      highlights: {},
      notes: '',
      readingKey,
    }
  }
}

function getDayOfYearIndex() {
  const now = new Date()
  const yearStart = new Date(now.getFullYear(), 0, 0)
  const diff = now - yearStart
  const dayOfYear = Math.floor(diff / 86400000)
  return dayOfYear % DAILY_VERSES.length
}

function getDailyVerseFallback() {
  return DAILY_VERSES[getDayOfYearIndex()]
}
