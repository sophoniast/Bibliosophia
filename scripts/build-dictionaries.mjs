import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'dictionaries')

function loadStrongs(path) {
  const text = readFileSync(path, 'utf8')
  const start = text.indexOf('= {') + 1
  const marker = text.lastIndexOf('module.exports')
  const end = text.lastIndexOf('}', marker)
  return JSON.parse(text.slice(start, end + 1))
}

function slimStrongs(dictionary) {
  const out = {}
  Object.entries(dictionary).forEach(([id, entry]) => {
    const definition = String(entry.strongs_def || '').replace(/\s+/g, ' ').trim()
    const kjv = String(entry.kjv_def || '').replace(/\s+/g, ' ').trim()
    out[id.toUpperCase()] = {
      lemma: entry.lemma || '',
      translit: entry.translit || '',
      def: definition,
      kjv,
    }
  })
  return out
}

function unescapeSql(value) {
  return value
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '')
    .replace(/\\\\/g, '\\')
}

function readSqlString(text, index) {
  let cursor = index + 1
  const value = []
  while (cursor < text.length) {
    const char = text[cursor]
    if (char === '\\') {
      value.push(text[cursor + 1] === 'n' ? '\n' : text[cursor + 1] || '')
      cursor += 2
      continue
    }
    if (char === "'") {
      if (text[cursor + 1] === "'") {
        value.push("'")
        cursor += 2
        continue
      }
      return { value: value.join(''), next: cursor + 1 }
    }
    value.push(char)
    cursor += 1
  }
  throw new Error('Unclosed SQL string')
}

function plainText(html) {
  return unescapeSql(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 420)
}

function parseWebster(path) {
  const text = readFileSync(path, 'utf8')
  const entries = {}
  let index = text.indexOf('VALUES')
  if (index < 0) throw new Error('Webster SQL has no VALUES')
  while (index < text.length) {
    const open = text.indexOf('(', index)
    if (open < 0) break
    let cursor = open + 1
    while (text[cursor] === ' ' || text[cursor] === '\n') cursor += 1
    const idEnd = text.indexOf(',', cursor)
    cursor = idEnd + 1
    while (text[cursor] === ' ') cursor += 1
    if (text[cursor] !== "'") {
      index = open + 1
      continue
    }
    const word = readSqlString(text, cursor)
    cursor = word.next
    while (text[cursor] === ' ' || text[cursor] === ',') cursor += 1
    const lengthEnd = text.indexOf(',', cursor)
    cursor = lengthEnd + 1
    while (text[cursor] === ' ') cursor += 1
    const gloss = readSqlString(text, cursor)
    const key = word.value.toLowerCase().replace(/[^a-z'-]/g, '')
    const definition = plainText(gloss.value)
    if (key && definition && (!entries[key] || definition.length > entries[key].length)) {
      entries[key] = definition
    }
    index = gloss.next
  }
  return entries
}

mkdirSync(join(outDir, 'strongs'), { recursive: true })
mkdirSync(join(outDir, 'webster'), { recursive: true })

const greek = slimStrongs(loadStrongs('/tmp/dictsrc/greek.js'))
const hebrew = slimStrongs(loadStrongs('/tmp/dictsrc/hebrew.js'))
writeFileSync(join(outDir, 'strongs', 'greek.json'), JSON.stringify(greek))
writeFileSync(join(outDir, 'strongs', 'hebrew.json'), JSON.stringify(hebrew))

const webster = parseWebster('/tmp/dictsrc/webster.sql')
const buckets = {}
Object.entries(webster).forEach(([word, definition]) => {
  const letter = /[a-z]/.test(word[0]) ? word[0] : '_'
  if (!buckets[letter]) buckets[letter] = {}
  buckets[letter][word] = definition
})
Object.entries(buckets).forEach(([letter, bucket]) => {
  writeFileSync(join(outDir, 'webster', `${letter}.json`), JSON.stringify(bucket))
})

writeFileSync(join(outDir, 'ATTRIBUTION.txt'), `Strong's Greek and Hebrew glosses
James Strong, Strong's Exhaustive Concordance (1890 Greek, 1894 Hebrew). The printed concordance is in the public domain.
The machine-readable lemma, transliteration, and gloss files shipped here are the Open Scriptures JSON transcription, which Open Scriptures releases under CC-BY-SA. Bibliosophia attributes that transcription and does not claim the digital file itself is public domain.

Webster 1828
Noah Webster, An American Dictionary of the English Language (1828). The dictionary text is in the public domain.
There is no 1811 Merriam-Webster dictionary. The 1828 dictionary is the work used for the owner's request for an early American dictionary.
The machine-readable text was taken from the DataWar/1828-dictionary transcription (MIT), which states that it cleansed a Project Gutenberg text of the 1828 dictionary.
Definitions stored here are shortened to the opening of each entry.
`)

console.log('greek', Object.keys(greek).length)
console.log('hebrew', Object.keys(hebrew).length)
console.log('webster', Object.keys(webster).length, 'letters', Object.keys(buckets).length)
