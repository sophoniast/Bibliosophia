const TOKEN_PATTERN = /[A-Za-z']+/g

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function indexVerseTokens(text) {
  const tokens = []
  const source = String(text || '')
  TOKEN_PATTERN.lastIndex = 0
  let match = TOKEN_PATTERN.exec(source)

  while (match) {
    tokens.push({
      surface: match[0],
      normalized: match[0].toLowerCase(),
      index: tokens.length,
      start: match.index,
    })
    match = TOKEN_PATTERN.exec(source)
  }

  return tokens
}

function occurrenceKey(item) {
  return [
    item.edition,
    item.book,
    item.chapter,
    item.verse,
    item.tokenIndex,
    item.normalized,
  ].join('|')
}

function verseKey(item) {
  return [item.edition, item.book, item.chapter, item.verse].join('|')
}

export function collectOccurrences(readings, { query = '', edition = 'local-sample' } = {}) {
  const normalizedQuery = String(query || '').toLowerCase()
  const seen = new Set()
  const occurrences = []

  Object.entries(readings || {}).forEach(([book, reading]) => {
    const readingEdition = reading?.edition || edition
    const chapter = Number(reading?.chapter) || 1
    const verses = Array.isArray(reading?.verses) ? reading.verses : []

    verses.forEach((verse) => {
      indexVerseTokens(verse.text).forEach((token) => {
        if (normalizedQuery && token.normalized !== normalizedQuery) return

        const item = {
          edition: readingEdition,
          book,
          chapter,
          verse: Number(verse.number),
          tokenIndex: token.index,
          surface: token.surface,
          normalized: token.normalized,
          excerpt: String(verse.text || ''),
        }
        const key = occurrenceKey(item)
        if (seen.has(key)) return
        seen.add(key)
        occurrences.push(item)
      })
    })
  })

  return occurrences
}

export function groupOccurrences(occurrences) {
  const rows = new Map()

  occurrences.forEach((item) => {
    const key = verseKey(item)
    if (!rows.has(key)) {
      rows.set(key, {
        edition: item.edition,
        book: item.book,
        chapter: item.chapter,
        verse: item.verse,
        excerpt: item.excerpt,
        matches: [],
        matchCount: 0,
      })
    }

    const row = rows.get(key)
    row.matches.push({
      tokenIndex: item.tokenIndex,
      surface: item.surface,
    })
    row.matchCount += 1
  })

  return Array.from(rows.values())
}

export function summarizeConcordance(rows, {
  corpus = 'Local study sample',
  edition = 'Loaded text',
  scope = 'Verses currently indexed in the reader',
  unit = 'English surface token',
  source = 'Bibliosophia local study index',
  queryType = 'Exact word',
  filters = 'None',
  exhaustive = false,
} = {}) {
  const occurrenceCount = rows.reduce((total, row) => total + row.matchCount, 0)

  return {
    rows,
    occurrenceCount,
    verseCount: rows.length,
    methodology: {
      corpus,
      edition,
      scope,
      unit,
      source,
      queryType,
      filters,
      exhaustive,
    },
  }
}

export function buildConcordance(readings, options = {}) {
  const occurrences = collectOccurrences(readings, options)
  return summarizeConcordance(groupOccurrences(occurrences), options)
}

export function pageRows(rows, page = 1, pageSize = 8) {
  const size = Math.max(1, pageSize)
  const start = Math.max(0, (Math.max(1, page) - 1) * size)
  return {
    page: Math.floor(start / size) + 1,
    pageSize: size,
    total: rows.length,
    rows: rows.slice(start, start + size),
  }
}
