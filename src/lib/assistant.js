export const ASSISTANT_UNAVAILABLE = 'No study assistant is configured for this copy of Bibliosophia. A question stays in the draft and is not sent.'

export function assistantOutcome({ configured = false, error = null, answer = '' } = {}) {
  if (!configured) {
    return {
      available: false,
      answer: null,
      reason: ASSISTANT_UNAVAILABLE,
    }
  }

  const text = String(answer || '').trim()
  if (error || !text) {
    return {
      available: false,
      answer: null,
      reason: 'The study assistant did not return a response. The draft is still here.',
    }
  }

  return {
    available: true,
    answer: text,
    reason: null,
    attribution: 'Generated analysis',
  }
}

import { formatPassage, parsePassage } from './passageRef'

export function findCitationClaims(text) {
  const claims = []
  const source = String(text || '')
  const reference = /(\d+):(\d+(?:\s*[-–—]\s*\d+)?)/g
  let match = reference.exec(source)

  while (match) {
    const before = source.slice(Math.max(0, match.index - 48), match.index).trim().split(/\s+/)
    for (let size = Math.min(4, before.length); size >= 1; size -= 1) {
      const candidate = `${before.slice(-size).join(' ')} ${match[1]}:${match[2]}`
      const parsed = parsePassage(candidate)
      if (!parsed.ok) continue
      claims.push({
        reference: formatPassage(parsed).replace('–', '-'),
        index: match.index,
      })
      break
    }
    match = reference.exec(source)
  }

  return claims
}

export function quotationStatus(quoted, trusted) {
  const normalize = (value) => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase()
  if (!quoted) return 'absent'
  if (!trusted) return 'unverified'
  return normalize(trusted).includes(normalize(quoted)) ? 'matches' : 'differs'
}
