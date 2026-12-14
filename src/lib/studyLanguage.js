function row(language, form, translit, note) {
  if (!form) return null
  return { language, form, translit: translit || '', note: note || '' }
}

export function describeLanguageEntry(entry = {}) {
  const strongs = String(entry.strongs || '')
  const greek = entry.greek || ''
  const hebrew = entry.hebrew || ''
  const aramaic = entry.aramaic || ''
  const identifier = /^[GH]\d+$/i.test(strongs) ? strongs.toUpperCase() : ''
  const greekEntry = identifier.startsWith('G') || (!identifier.startsWith('H') && Boolean(greek) && !hebrew)
  const hebrewEntry = identifier.startsWith('H')

  let primary
  if (greekEntry && (greek || entry.lemma)) {
    primary = {
      language: 'Greek',
      form: greek || entry.lemma,
      translit: entry.greekTranslit || entry.translit || '',
      identifier,
      code: 'grc',
      direction: 'ltr',
    }
  } else if (hebrewEntry && (hebrew || entry.lemma)) {
    primary = {
      language: 'Hebrew',
      form: hebrew || entry.lemma,
      translit: entry.hebrewTranslit || entry.translit || '',
      identifier,
      code: 'he',
      direction: 'rtl',
    }
  } else {
    primary = {
      language: 'English',
      form: entry.lemma || entry.word || '',
      translit: entry.translit || '',
      identifier: '',
      code: 'en',
      direction: 'ltr',
      limitation: 'English surface lookup. A source-language alignment is not stored for this token.',
    }
  }

  const related = [
    primary.language === 'Greek' ? null : row('Greek', greek, entry.greekTranslit, 'Related concept. Not evidence that the selected word derives from this form.'),
    primary.language === 'Hebrew' ? null : row('Hebrew', hebrew, entry.hebrewTranslit, 'Related concept. Not evidence that the selected word derives from this form.'),
    row('Aramaic', aramaic, entry.aramaicTranslit, 'Related concept. Not evidence that the selected word derives from this form.'),
  ].filter(Boolean)

  return {
    primary,
    related,
    lexical: entry.def || '',
    contextualNote: entry.biblicalNote || '',
    identifier,
  }
}

export function frequencyExplanation(entry, summary) {
  const lines = []
  if (summary?.methodology) {
    lines.push(
      `${summary.occurrenceCount} occurrence${summary.occurrenceCount === 1 ? '' : 's'} in ${summary.verseCount} verse${summary.verseCount === 1 ? '' : 's'}.`,
    )
    lines.push(
      `Corpus: ${summary.methodology.corpus}. Edition: ${summary.methodology.edition}. Scope: ${summary.methodology.scope}. Counting unit: ${summary.methodology.unit}. Source: ${summary.methodology.source}. Query: ${summary.methodology.queryType}.`,
    )
    if (!summary.methodology.exhaustive) {
      lines.push('This index is the loaded study sample. It is not an exhaustive concordance.')
    }
  }

  if (entry?.freq && entry?.strongs && /^[GH]\d+$/i.test(entry.strongs)) {
    lines.push(
      `A separate figure of ${entry.freq} is stored beside identifier ${String(entry.strongs).toUpperCase()} on the local lexicon card. That figure is not counted from the verses open in this reader, and the identifier alone does not make the surrounding notes a Strong’s entry.`,
    )
  }

  return lines
}
