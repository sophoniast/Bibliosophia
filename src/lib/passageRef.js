import { CANONICAL_BOOKS } from '../data/bibleCanon'

const EXTRA_ALIASES = {
  Genesis: ['gen', 'ge', 'gn'],
  Exodus: ['exod', 'exo', 'ex'],
  Leviticus: ['lev', 'lv'],
  Numbers: ['num', 'nm', 'nb'],
  Deuteronomy: ['deut', 'deu', 'dt'],
  Joshua: ['josh', 'jos'],
  Judges: ['judg', 'jdg', 'jg'],
  Ruth: ['rut', 'ru'],
  '1 Samuel': ['1 sam', '1sam', '1 sa', 'i samuel', '1st samuel'],
  '2 Samuel': ['2 sam', '2sam', '2 sa', 'ii samuel', '2nd samuel'],
  '1 Kings': ['1 kgs', '1kgs', '1 ki', 'i kings', '1st kings'],
  '2 Kings': ['2 kgs', '2kgs', '2 ki', 'ii kings', '2nd kings'],
  '1 Chronicles': ['1 chron', '1chr', '1 ch', 'i chronicles'],
  '2 Chronicles': ['2 chron', '2chr', '2 ch', 'ii chronicles'],
  Ezra: ['ezr'],
  Nehemiah: ['neh', 'ne'],
  Esther: ['esth', 'est'],
  Job: ['jb'],
  Psalms: ['psalm', 'psa', 'ps', 'pss'],
  Proverbs: ['prov', 'pro', 'prv'],
  Ecclesiastes: ['eccl', 'ecc', 'ec'],
  'Song of Solomon': ['song', 'song of songs', 'canticles', 'cant', 'sos'],
  Isaiah: ['isa', 'is'],
  Jeremiah: ['jer', 'je'],
  Lamentations: ['lam', 'la'],
  Ezekiel: ['ezek', 'ezk', 'eze'],
  Daniel: ['dan', 'da'],
  Hosea: ['hos', 'ho'],
  Joel: ['joe', 'jl'],
  Amos: ['amo', 'am'],
  Obadiah: ['obad', 'oba', 'ob'],
  Jonah: ['jon', 'jnh'],
  Micah: ['mic', 'mi'],
  Nahum: ['nah', 'na'],
  Habakkuk: ['hab'],
  Zephaniah: ['zeph', 'zep'],
  Haggai: ['hag'],
  Zechariah: ['zech', 'zec'],
  Malachi: ['mal'],
  Matthew: ['matt', 'mat', 'mt'],
  Mark: ['mrk', 'mk'],
  Luke: ['luk', 'lk'],
  John: ['jn', 'jhn', 'joh'],
  Acts: ['act', 'ac'],
  Romans: ['rom', 'ro', 'rm'],
  '1 Corinthians': ['1 cor', '1cor', '1 co', 'i corinthians'],
  '2 Corinthians': ['2 cor', '2cor', '2 co', 'ii corinthians'],
  Galatians: ['gal', 'ga'],
  Ephesians: ['eph'],
  Philippians: ['phil', 'php'],
  Colossians: ['col'],
  '1 Thessalonians': ['1 thess', '1thess', '1 th', 'i thessalonians'],
  '2 Thessalonians': ['2 thess', '2thess', '2 th', 'ii thessalonians'],
  '1 Timothy': ['1 tim', '1tim', '1 ti', 'i timothy'],
  '2 Timothy': ['2 tim', '2tim', '2 ti', 'ii timothy'],
  Titus: ['tit'],
  Philemon: ['phlm', 'phm'],
  Hebrews: ['heb'],
  James: ['jas', 'jm'],
  '1 Peter': ['1 pet', '1pet', '1 pe', 'i peter'],
  '2 Peter': ['2 pet', '2pet', '2 pe', 'ii peter'],
  '1 John': ['1 jn', '1jn', '1 jhn', 'i john', '1st john'],
  '2 John': ['2 jn', '2jn', '2 jhn', 'ii john', '2nd john'],
  '3 John': ['3 jn', '3jn', '3 jhn', 'iii john', '3rd john'],
  Jude: ['jud'],
  Revelation: ['rev', 're', 'apocalypse', 'rv'],
}

function normalizeName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function aliasesFor(book) {
  const names = new Set([
    normalizeName(book.book),
    normalizeName(book.id),
    ...(EXTRA_ALIASES[book.book] || []).map(normalizeName),
  ])
  return [...names].filter(Boolean)
}

const ALIAS_INDEX = CANONICAL_BOOKS.map((book) => ({
  book,
  aliases: aliasesFor(book),
}))

export function matchBooks(query) {
  const normalized = normalizeName(query)
  if (!normalized) return []

  const exact = ALIAS_INDEX.filter((entry) => entry.aliases.includes(normalized))
  if (exact.length) return exact.map((entry) => entry.book)

  return ALIAS_INDEX
    .filter((entry) => entry.aliases.some((alias) => alias.startsWith(normalized) || entry.book.book.toLowerCase().startsWith(normalized)))
    .map((entry) => entry.book)
}

export function parsePassage(input, books = CANONICAL_BOOKS) {
  const text = String(input || '').trim().replace(/\s+/g, ' ')
  if (!text) {
    return { ok: false, reason: 'empty', suggestions: [] }
  }

  const match = text.match(/^(.+?)\s+(\d+)(?::(\d+)(?:\s*[-–—]\s*(\d+))?)?$/)
  if (!match) {
    const suggestions = matchBooks(text).slice(0, 6)
    return {
      ok: false,
      reason: suggestions.length ? 'incomplete' : 'unrecognized',
      suggestions,
    }
  }

  const [, bookQuery, chapterText, verseText, endText] = match
  const candidates = matchBooks(bookQuery).filter((book) => books.some((item) => item.book === book.book))
  const chapter = Number(chapterText)
  const verse = verseText ? Number(verseText) : 1
  const endVerse = endText ? Number(endText) : verse

  if (candidates.length !== 1) {
    return {
      ok: false,
      reason: candidates.length ? 'ambiguous' : 'unknown-book',
      suggestions: candidates.slice(0, 6),
      chapter,
      verse,
    }
  }

  const book = candidates[0]
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) {
    return {
      ok: false,
      reason: 'invalid-chapter',
      book,
      suggestions: [book],
    }
  }

  if (!Number.isInteger(verse) || !Number.isInteger(endVerse) || verse < 1 || endVerse < verse) {
    return {
      ok: false,
      reason: 'invalid-range',
      book,
      chapter,
      suggestions: [book],
    }
  }

  return {
    ok: true,
    book: book.book,
    bookId: book.id,
    chapter,
    verse,
    endVerse,
    chapters: book.chapters,
  }
}

export function formatPassage({ book, chapter, verse, endVerse, translation }) {
  const range = endVerse && endVerse !== verse ? `${verse}–${endVerse}` : String(verse || 1)
  const reference = `${book} ${chapter}:${range}`
  return translation ? `${reference} (${translation})` : reference
}
