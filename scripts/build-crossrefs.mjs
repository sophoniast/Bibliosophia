#!/usr/bin/env node
/**
 * Preprocess the OpenBible.info cross-references TSV into compact per-book JSON.
 *
 * Source: https://www.openbible.info/labs/cross-references/
 * License: Creative Commons Attribution (CC BY)
 *
 * Usage:
 *   node scripts/build-crossrefs.mjs [path/to/cross_references.txt]
 *
 * The default input is /tmp/openbible/cross_references.txt after downloading
 * https://a.openbible.info/data/cross-references.zip
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = resolve(ROOT, 'public/crossrefs')

const OSIS_TO_ID = {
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

const BOOK_IDS = Object.values(OSIS_TO_ID)
const VERSE_RE = /^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/

function parseOsisVerse(token) {
  const match = String(token || '').trim().match(VERSE_RE)
  if (!match) return null
  const bookId = OSIS_TO_ID[match[1]]
  if (!bookId) return null
  return {
    bookId,
    chapter: Number(match[2]),
    verse: Number(match[3]),
  }
}

function parseOsisTarget(token) {
  const text = String(token || '').trim()
  const [startToken, endToken] = text.split('-')
  const start = parseOsisVerse(startToken)
  if (!start) return null
  if (!endToken) {
    return { ...start, endBookId: start.bookId, endChapter: start.chapter, endVerse: start.verse }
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

function compactTarget(target, votes) {
  const sameBook = target.bookId === target.endBookId
  const sameChapter = sameBook && target.chapter === target.endChapter
  const sameVerse = sameChapter && target.verse === target.endVerse
  if (sameVerse) return [target.bookId, target.chapter, target.verse, votes]
  if (sameChapter) return [target.bookId, target.chapter, target.verse, target.endVerse, votes]
  return [
    target.bookId,
    target.chapter,
    target.verse,
    target.endBookId,
    target.endChapter,
    target.endVerse,
    votes,
  ]
}

async function main() {
  const inputPath = resolve(process.argv[2] || '/tmp/openbible/cross_references.txt')
  const raw = await readFile(inputPath, 'utf8')
  const lines = raw.split(/\r?\n/)
  const shards = Object.fromEntries(BOOK_IDS.map((id) => [id, {}]))

  let kept = 0
  let skipped = 0

  for (const line of lines) {
    if (!line || line.startsWith('From Verse') || line.startsWith('#')) continue
    const [fromToken, toToken, votesToken] = line.split('\t')
    const votes = Number(votesToken)
    if (!Number.isFinite(votes) || votes <= 0) {
      skipped += 1
      continue
    }
    const from = parseOsisVerse(fromToken)
    const to = parseOsisTarget(toToken)
    if (!from || !to) {
      skipped += 1
      continue
    }
    const key = `${from.chapter}:${from.verse}`
    const bucket = shards[from.bookId]
    if (!bucket[key]) bucket[key] = []
    bucket[key].push(compactTarget(to, votes))
    kept += 1
  }

  await mkdir(OUT_DIR, { recursive: true })

  const index = {
    source: 'OpenBible.info Bible Cross References',
    url: 'https://www.openbible.info/labs/cross-references/',
    license: 'CC BY',
    generatedFrom: 'cross_references.txt',
    books: {},
  }

  for (const bookId of BOOK_IDS) {
    const refs = shards[bookId]
    for (const key of Object.keys(refs)) {
      refs[key].sort((a, b) => b[b.length - 1] - a[a.length - 1])
    }
    const payload = { bookId, refs }
    const json = JSON.stringify(payload)
    await writeFile(resolve(OUT_DIR, `${bookId}.json`), json)
    index.books[bookId] = {
      verses: Object.keys(refs).length,
      links: Object.values(refs).reduce((sum, list) => sum + list.length, 0),
      bytes: json.length,
    }
  }

  await writeFile(resolve(OUT_DIR, 'index.json'), JSON.stringify(index))
  await writeFile(
    resolve(OUT_DIR, 'ATTRIBUTION.txt'),
    [
      'Bible Cross References',
      'Source: OpenBible.info, https://www.openbible.info/labs/cross-references/',
      'License: Creative Commons Attribution (CC BY)',
      'The dataset draws primarily from the public-domain Treasury of Scripture Knowledge,',
      'with vote seeding from OpenBible.info Topical Bible and Twitter Bible Search.',
      'This prototype keeps the 66 Protestant books and positive-vote links only.',
      `Rows kept: ${kept}. Rows skipped (non-positive votes or unmapped): ${skipped}.`,
      '',
    ].join('\n'),
  )

  console.log(`Wrote ${BOOK_IDS.length} shards to ${OUT_DIR}`)
  console.log(`Kept ${kept} links, skipped ${skipped}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
