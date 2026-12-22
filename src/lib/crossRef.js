import { CANONICAL_BOOKS } from '../data/bibleCanon'

export const OSIS_TO_BOOK_ID = {
  Gen: 'GEN',
  Exod: 'EXO',
  Lev: 'LEV',
  Num: 'NUM',
  Deut: 'DEU',
  Josh: 'JOS',
  Judg: 'JDG',
  Ruth: 'RUT',
  '1Sam': '1SA',
  '2Sam': '2SA',
  '1Kgs': '1KI',
  '2Kgs': '2KI',
  '1Chr': '1CH',
  '2Chr': '2CH',
  Ezra: 'EZR',
  Neh: 'NEH',
  Esth: 'EST',
  Job: 'JOB',
  Ps: 'PSA',
  Prov: 'PRO',
  Eccl: 'ECC',
  Song: 'SNG',
  Isa: 'ISA',
  Jer: 'JER',
  Lam: 'LAM',
  Ezek: 'EZK',
  Dan: 'DAN',
  Hos: 'HOS',
  Joel: 'JOL',
  Amos: 'AMO',
  Obad: 'OBA',
  Jonah: 'JON',
  Mic: 'MIC',
  Nah: 'NAM',
  Hab: 'HAB',
  Zeph: 'ZEP',
  Hag: 'HAG',
  Zech: 'ZEC',
  Mal: 'MAL',
  Matt: 'MAT',
  Mark: 'MRK',
  Luke: 'LUK',
  John: 'JHN',
  Acts: 'ACT',
  Rom: 'ROM',
  '1Cor': '1CO',
  '2Cor': '2CO',
  Gal: 'GAL',
  Eph: 'EPH',
  Phil: 'PHP',
  Col: 'COL',
  '1Thess': '1TH',
  '2Thess': '2TH',
  '1Tim': '1TI',
  '2Tim': '2TI',
  Titus: 'TIT',
  Phlm: 'PHM',
  Heb: 'HEB',
  Jas: 'JAS',
  '1Pet': '1PE',
  '2Pet': '2PE',
  '1John': '1JN',
  '2John': '2JN',
  '3John': '3JN',
  Jude: 'JUD',
  Rev: 'REV',
}

export const BOOK_BY_ID = Object.fromEntries(CANONICAL_BOOKS.map((book) => [book.id, book]))
export const BOOK_INDEX = Object.fromEntries(CANONICAL_BOOKS.map((book, index) => [book.id, index]))
export const DEFAULT_CENTER = { bookId: 'JHN', chapter: 3, verse: 16 }
export const DEFAULT_LIMIT = 16
export const MIN_LIMIT = 8
export const MAX_LIMIT = 20

const OSIS_VERSE_RE = /^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/
const shardCache = new Map()

export function testamentOf(bookId) {
  const index = BOOK_INDEX[bookId]
  if (!Number.isInteger(index)) return null
  return index < 39 ? 'ot' : 'nt'
}

export function verseKey(bookId, chapter, verse) {
  return `${bookId}.${Number(chapter)}.${Number(verse)}`
}

export function parseVerseKey(key) {
  const match = String(key || '').match(/^([1-3A-Z]{3})\.(\d+)\.(\d+)$/)
  if (!match) return null
  const bookId = match[1]
  if (!BOOK_BY_ID[bookId]) return null
  return {
    bookId,
    chapter: Number(match[2]),
    verse: Number(match[3]),
  }
}

export function parseOsisVerse(token) {
  const match = String(token || '').trim().match(OSIS_VERSE_RE)
  if (!match) return null
  const bookId = OSIS_TO_BOOK_ID[match[1]]
  if (!bookId) return null
  const chapter = Number(match[2])
  const verse = Number(match[3])
  const book = BOOK_BY_ID[bookId]
  if (!book || chapter < 1 || chapter > book.chapters || verse < 1) return null
  return { bookId, chapter, verse }
}

export function parseOsisTarget(token) {
  const text = String(token || '').trim()
  if (!text) return null
  const [startToken, endToken] = text.split('-')
  const start = parseOsisVerse(startToken)
  if (!start) return null
  if (!endToken) {
    return {
      ...start,
      endBookId: start.bookId,
      endChapter: start.chapter,
      endVerse: start.verse,
    }
  }
  const end = parseOsisVerse(endToken)
  if (!end) return null
  return {
    ...start,
    endBookId: end.bookId,
    endChapter: end.chapter,
    endVerse: end.verse,
  }
}

export function decodeCompactRef(row) {
  if (!Array.isArray(row) || row.length < 4) return null
  if (row.length === 4) {
    const [bookId, chapter, verse, votes] = row
    return normalizeRef({ bookId, chapter, verse, endBookId: bookId, endChapter: chapter, endVerse: verse, votes })
  }
  if (row.length === 5) {
    const [bookId, chapter, verse, endVerse, votes] = row
    return normalizeRef({ bookId, chapter, verse, endBookId: bookId, endChapter: chapter, endVerse, votes })
  }
  const [bookId, chapter, verse, endBookId, endChapter, endVerse, votes] = row
  return normalizeRef({ bookId, chapter, verse, endBookId, endChapter, endVerse, votes })
}

function normalizeRef(ref) {
  if (!BOOK_BY_ID[ref.bookId] || !BOOK_BY_ID[ref.endBookId]) return null
  const votes = Number(ref.votes)
  if (!Number.isFinite(votes)) return null
  return {
    bookId: ref.bookId,
    chapter: Number(ref.chapter),
    verse: Number(ref.verse),
    endBookId: ref.endBookId,
    endChapter: Number(ref.endChapter),
    endVerse: Number(ref.endVerse),
    votes,
    key: verseKey(ref.bookId, ref.chapter, ref.verse),
  }
}

export function formatCrossRef(ref) {
  const startBook = BOOK_BY_ID[ref.bookId]
  const endBook = BOOK_BY_ID[ref.endBookId] || startBook
  if (!startBook) return ''
  const start = `${startBook.book} ${ref.chapter}:${ref.verse}`
  const sameVerse = ref.bookId === ref.endBookId && ref.chapter === ref.endChapter && ref.verse === ref.endVerse
  if (sameVerse) return start
  if (ref.bookId === ref.endBookId && ref.chapter === ref.endChapter) {
    return `${startBook.book} ${ref.chapter}:${ref.verse}–${ref.endVerse}`
  }
  if (ref.bookId === ref.endBookId) {
    return `${startBook.book} ${ref.chapter}:${ref.verse}–${ref.endChapter}:${ref.endVerse}`
  }
  return `${start}–${endBook.book} ${ref.endChapter}:${ref.endVerse}`
}

export function selectCrossRefs(rows, { limit = DEFAULT_LIMIT, testament = 'all' } = {}) {
  const decoded = (rows || [])
    .map((row) => (Array.isArray(row) ? decodeCompactRef(row) : row))
    .filter(Boolean)
    .filter((ref) => testament === 'all' || testamentOf(ref.bookId) === testament)
    .sort((a, b) => b.votes - a.votes)

  const seen = new Set()
  const selected = []
  for (const ref of decoded) {
    if (seen.has(ref.key)) continue
    seen.add(ref.key)
    selected.push(ref)
    if (selected.length >= limit) break
  }
  return selected
}

export function createGraphState(center) {
  const key = verseKey(center.bookId, center.chapter, center.verse)
  return {
    center: { ...center, key },
    expanded: [key],
  }
}

export function expandGraph(state, fromKey) {
  if (!fromKey || state.expanded.includes(fromKey)) return state
  return {
    ...state,
    expanded: [...state.expanded, fromKey],
  }
}

export function collapseGraph(state) {
  if (state.expanded.length <= 1) return state
  return {
    ...state,
    expanded: state.expanded.slice(0, -1),
  }
}

export function resetGraph(state) {
  return {
    ...state,
    expanded: [state.center.key],
  }
}

export function buildGraph({ center, expanded, refsByKey, limit = DEFAULT_LIMIT, testament = 'all' }) {
  const nodes = new Map()
  const edges = []
  const edgeIds = new Set()

  const addNode = (ref, extras = {}) => {
    const existing = nodes.get(ref.key)
    if (existing) {
      if ((ref.votes || 0) > (existing.votes || 0)) {
        nodes.set(ref.key, { ...existing, ...ref, ...extras, votes: ref.votes })
      }
      return
    }
    nodes.set(ref.key, {
      key: ref.key,
      bookId: ref.bookId,
      chapter: ref.chapter,
      verse: ref.verse,
      endBookId: ref.endBookId || ref.bookId,
      endChapter: ref.endChapter || ref.chapter,
      endVerse: ref.endVerse || ref.verse,
      votes: ref.votes || 0,
      ...extras,
    })
  }

  addNode({
    key: center.key,
    bookId: center.bookId,
    chapter: center.chapter,
    verse: center.verse,
    endBookId: center.bookId,
    endChapter: center.chapter,
    endVerse: center.verse,
    votes: 0,
  }, { isCenter: true, depth: 0 })

  expanded.forEach((fromKey, depthIndex) => {
    const selected = selectCrossRefs(refsByKey[fromKey] || [], { limit, testament })
    selected.forEach((ref) => {
      addNode(ref, { depth: depthIndex + 1, parentKey: fromKey })
      const edgeId = `${fromKey}->${ref.key}`
      if (edgeIds.has(edgeId) || fromKey === ref.key) return
      edgeIds.add(edgeId)
      edges.push({
        id: edgeId,
        source: fromKey,
        target: ref.key,
        votes: ref.votes,
      })
    })
  })

  return {
    nodes: [...nodes.values()],
    edges,
  }
}

export function boxesOverlap(a, b, width, height, gap = 28) {
  return Math.abs(a.x - b.x) < width + gap && Math.abs(a.y - b.y) < height + gap
}

export function separateLayout(positions, centerKey, width, height, gap = 28) {
  const keys = [...positions.keys()]
  for (let iteration = 0; iteration < 140; iteration += 1) {
    let moved = false
    for (let i = 0; i < keys.length; i += 1) {
      for (let j = i + 1; j < keys.length; j += 1) {
        const leftKey = keys[i]
        const rightKey = keys[j]
        const left = positions.get(leftKey)
        const right = positions.get(rightKey)
        const dx = right.x - left.x
        const dy = right.y - left.y
        const overlapX = width + gap - Math.abs(dx)
        const overlapY = height + gap - Math.abs(dy)
        if (overlapX <= 0 || overlapY <= 0) continue
        moved = true
        const dirX = dx === 0 ? 1 : Math.sign(dx)
        const dirY = dy === 0 ? 1 : Math.sign(dy)
        const pushX = overlapX / 2 + 0.6
        const pushY = overlapY / 2 + 0.6
        const moveLeft = leftKey !== centerKey
        const moveRight = rightKey !== centerKey
        if (overlapX < overlapY) {
          if (moveLeft) left.x -= dirX * (moveRight ? pushX : pushX * 2)
          if (moveRight) right.x += dirX * (moveLeft ? pushX : pushX * 2)
        } else {
          if (moveLeft) left.y -= dirY * (moveRight ? pushY : pushY * 2)
          if (moveRight) right.y += dirY * (moveLeft ? pushY : pushY * 2)
        }
      }
    }
    if (!moved) break
  }
  return positions
}

export function layoutGraph(nodes, edges, centerKey) {
  const NODE_W = 248
  const NODE_H = 196
  const positions = new Map()
  const byKey = new Map(nodes.map((node) => [node.key, node]))
  const children = new Map()

  edges.forEach((edge) => {
    if (!children.has(edge.source)) children.set(edge.source, [])
    children.get(edge.source).push(edge.target)
  })

  positions.set(centerKey, { x: 0, y: 0 })

  const placeRing = (parentKey, childKeys, radius, startAngle) => {
    const unique = childKeys.filter((key, index) => childKeys.indexOf(key) === index && !positions.has(key))
    if (!unique.length) return
    const count = unique.length
    unique.forEach((key, index) => {
      const angle = startAngle + (Math.PI * 2 * index) / count
      positions.set(key, {
        x: (positions.get(parentKey)?.x || 0) + Math.cos(angle) * radius,
        y: (positions.get(parentKey)?.y || 0) + Math.sin(angle) * radius,
      })
    })
  }

  const firstRing = (children.get(centerKey) || []).filter((key) => key !== centerKey)
  const firstRadius = Math.max(340, (firstRing.length * (NODE_W + 28)) / (Math.PI * 2) + 80)
  placeRing(centerKey, firstRing, firstRadius, -Math.PI / 2)

  nodes.forEach((node) => {
    if (node.key === centerKey || positions.has(node.key)) return
    const parentKey = node.parentKey || centerKey
    if (!positions.has(parentKey)) {
      positions.set(parentKey, { x: 0, y: 0 })
    }
  })

  const expandedParents = [...children.keys()].filter((key) => key !== centerKey)
  expandedParents.forEach((parentKey) => {
    const parentPos = positions.get(parentKey) || { x: 0, y: 0 }
    const outward = Math.atan2(parentPos.y, parentPos.x)
    const kids = (children.get(parentKey) || []).filter((key) => !positions.has(key))
    const radius = Math.max(360, kids.length * 42 + 260)
    placeRing(parentKey, kids, radius, outward - Math.PI / 3)
  })

  nodes.forEach((node, index) => {
    if (positions.has(node.key)) return
    const angle = (Math.PI * 2 * index) / Math.max(nodes.length, 1)
    positions.set(node.key, {
      x: Math.cos(angle) * 520,
      y: Math.sin(angle) * 520,
    })
  })

  separateLayout(positions, centerKey, NODE_W, NODE_H, 40)

  return nodes.map((node) => {
    const point = positions.get(node.key) || { x: 0, y: 0 }
    return {
      ...node,
      position: {
        x: point.x - NODE_W / 2,
        y: point.y - NODE_H / 2,
      },
      width: NODE_W,
      height: NODE_H,
      dataNode: byKey.get(node.key),
    }
  })
}

export async function loadBookShard(bookId, fetcher = fetch) {
  if (!BOOK_BY_ID[bookId]) {
    throw new Error(`Unknown book id: ${bookId}`)
  }
  if (!shardCache.has(bookId)) {
    const request = Promise.resolve(fetcher(`/crossrefs/${bookId}.json`))
      .then(async (response) => {
        if (!response.ok) throw new Error(`Cross-reference shard ${bookId} failed`)
        return response.json()
      })
      .catch((error) => {
        shardCache.delete(bookId)
        throw error
      })
    shardCache.set(bookId, request)
  }
  return shardCache.get(bookId)
}

export async function loadVerseRefRows(bookId, chapter, verse, fetcher = fetch) {
  const shard = await loadBookShard(bookId, fetcher)
  return shard?.refs?.[`${chapter}:${verse}`] || []
}

export function clearShardCache() {
  shardCache.clear()
}

export function resolveCenterFromSearch(search = '') {
  const params = new URLSearchParams(search)
  const bookParam = params.get('book')
  const chapter = Number(params.get('chapter') || DEFAULT_CENTER.chapter)
  const verse = Number(params.get('verse') || DEFAULT_CENTER.verse)

  if (!bookParam) return { ...DEFAULT_CENTER, key: verseKey(DEFAULT_CENTER.bookId, DEFAULT_CENTER.chapter, DEFAULT_CENTER.verse) }

  const byId = BOOK_BY_ID[bookParam.toUpperCase()]
  const byName = CANONICAL_BOOKS.find((book) => book.book.toLowerCase() === bookParam.toLowerCase())
  const book = byId || byName
  if (!book) return { ...DEFAULT_CENTER, key: verseKey(DEFAULT_CENTER.bookId, DEFAULT_CENTER.chapter, DEFAULT_CENTER.verse) }

  const safeChapter = Math.min(Math.max(chapter || 1, 1), book.chapters)
  const safeVerse = Math.max(verse || 1, 1)
  return {
    bookId: book.id,
    chapter: safeChapter,
    verse: safeVerse,
    key: verseKey(book.id, safeChapter, safeVerse),
  }
}

export function connectionsHref({ book, bookId, chapter, verse }) {
  const params = new URLSearchParams()
  const resolved = BOOK_BY_ID[bookId] || CANONICAL_BOOKS.find((item) => item.book === book)
  if (resolved) params.set('book', resolved.book)
  if (chapter) params.set('chapter', String(chapter))
  if (verse) params.set('verse', String(verse))
  const query = params.toString()
  return query ? `/connections?${query}` : '/connections'
}
