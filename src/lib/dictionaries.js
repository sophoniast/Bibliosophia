const strongsCache = new Map()
const websterCache = new Map()

export function dictionaryKey(word) {
  return String(word || '').toLowerCase().replace(/[^a-z'-]/g, '')
}

export function websterCandidates(word) {
  const key = dictionaryKey(word)
  if (!key) return []
  const candidates = [key]
  const endings = ['eth', 'est', 'ing', 'ed', 'es', 's']
  endings.forEach((ending) => {
    if (key.length > ending.length + 2 && key.endsWith(ending)) {
      const stem = key.slice(0, -ending.length)
      candidates.push(stem)
      if (ending === 'eth' || ending === 'est') candidates.push(`${stem}e`)
    }
  })
  return [...new Set(candidates)]
}

export function strongsLanguage(id) {
  const value = String(id || '').toUpperCase()
  if (value.startsWith('G')) return 'greek'
  if (value.startsWith('H')) return 'hebrew'
  return ''
}

async function loadJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Dictionary file missing (${response.status})`)
  return response.json()
}

export async function lookupStrongs(id) {
  const key = String(id || '').toUpperCase()
  const language = strongsLanguage(key)
  if (!language) return null
  if (!strongsCache.has(language)) {
    strongsCache.set(language, loadJson(`/dictionaries/strongs/${language}.json`))
  }
  const dictionary = await strongsCache.get(language)
  const entry = dictionary[key]
  if (!entry) return null
  return {
    id: key,
    language: language === 'greek' ? 'Greek' : 'Hebrew',
    ...entry,
  }
}

export async function lookupWebster(word) {
  const candidates = websterCandidates(word)
  for (const candidate of candidates) {
    const letter = candidate[0]
    if (!websterCache.has(letter)) {
      websterCache.set(letter, loadJson(`/dictionaries/webster/${letter}.json`).catch(() => ({})))
    }
    const dictionary = await websterCache.get(letter)
    if (dictionary[candidate]) {
      return {
        word: candidate,
        matchedForm: candidate === dictionaryKey(word) ? 'exact' : 'related',
        text: dictionary[candidate],
      }
    }
  }
  return null
}
