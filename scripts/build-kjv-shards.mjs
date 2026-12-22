#!/usr/bin/env node
/**
 * Download the public-domain KJV JSON (aruljohn/Bible-kjv) and write compact
 * per-book shards for the cross-reference prototype.
 *
 * Usage: node scripts/build-kjv-shards.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = resolve(ROOT, 'public/kjv')
const BASE = 'https://cdn.jsdelivr.net/gh/aruljohn/Bible-kjv@master'

const BOOKS = [
  ['GEN', 'Genesis'],
  ['EXO', 'Exodus'],
  ['LEV', 'Leviticus'],
  ['NUM', 'Numbers'],
  ['DEU', 'Deuteronomy'],
  ['JOS', 'Joshua'],
  ['JDG', 'Judges'],
  ['RUT', 'Ruth'],
  ['1SA', '1Samuel'],
  ['2SA', '2Samuel'],
  ['1KI', '1Kings'],
  ['2KI', '2Kings'],
  ['1CH', '1Chronicles'],
  ['2CH', '2Chronicles'],
  ['EZR', 'Ezra'],
  ['NEH', 'Nehemiah'],
  ['EST', 'Esther'],
  ['JOB', 'Job'],
  ['PSA', 'Psalms'],
  ['PRO', 'Proverbs'],
  ['ECC', 'Ecclesiastes'],
  ['SNG', 'SongofSolomon'],
  ['ISA', 'Isaiah'],
  ['JER', 'Jeremiah'],
  ['LAM', 'Lamentations'],
  ['EZK', 'Ezekiel'],
  ['DAN', 'Daniel'],
  ['HOS', 'Hosea'],
  ['JOL', 'Joel'],
  ['AMO', 'Amos'],
  ['OBA', 'Obadiah'],
  ['JON', 'Jonah'],
  ['MIC', 'Micah'],
  ['NAM', 'Nahum'],
  ['HAB', 'Habakkuk'],
  ['ZEP', 'Zephaniah'],
  ['HAG', 'Haggai'],
  ['ZEC', 'Zechariah'],
  ['MAL', 'Malachi'],
  ['MAT', 'Matthew'],
  ['MRK', 'Mark'],
  ['LUK', 'Luke'],
  ['JHN', 'John'],
  ['ACT', 'Acts'],
  ['ROM', 'Romans'],
  ['1CO', '1Corinthians'],
  ['2CO', '2Corinthians'],
  ['GAL', 'Galatians'],
  ['EPH', 'Ephesians'],
  ['PHP', 'Philippians'],
  ['COL', 'Colossians'],
  ['1TH', '1Thessalonians'],
  ['2TH', '2Thessalonians'],
  ['1TI', '1Timothy'],
  ['2TI', '2Timothy'],
  ['TIT', 'Titus'],
  ['PHM', 'Philemon'],
  ['HEB', 'Hebrews'],
  ['JAS', 'James'],
  ['1PE', '1Peter'],
  ['2PE', '2Peter'],
  ['1JN', '1John'],
  ['2JN', '2John'],
  ['3JN', '3John'],
  ['JUD', 'Jude'],
  ['REV', 'Revelation'],
]

async function loadBook(file) {
  const response = await fetch(`${BASE}/${file}.json`)
  if (!response.ok) throw new Error(`${file} ${response.status}`)
  return response.json()
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  for (const [bookId, file] of BOOKS) {
    const payload = await loadBook(file)
    const chapters = {}
    for (const chapter of payload.chapters || []) {
      const verses = {}
      for (const verse of chapter.verses || []) {
        verses[String(verse.verse)] = String(verse.text || '').replace(/\s+/g, ' ').trim()
      }
      chapters[String(chapter.chapter)] = verses
    }
    await writeFile(resolve(OUT_DIR, `${bookId}.json`), JSON.stringify({ bookId, chapters }))
    console.log(bookId, Object.keys(chapters).length)
  }
  await writeFile(
    resolve(OUT_DIR, 'ATTRIBUTION.txt'),
    [
      'King James Version',
      'The KJV text is in the public domain.',
      'Machine-readable JSON from https://github.com/aruljohn/Bible-kjv',
      'Used only so the cross-reference prototype can show verse text without a live Bible API burst.',
      '',
    ].join('\n'),
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
