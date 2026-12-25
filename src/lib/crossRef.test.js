import { describe, expect, it } from 'vitest'
import {
  boxesOverlap,
  buildGraph,
  collapseGraph,
  createGraphState,
  decodeCompactRef,
  expandGraph,
  formatCrossRef,
  layoutGraph,
  parseOsisTarget,
  parseOsisVerse,
  resetGraph,
  selectCrossRefs,
  verseKey,
} from './crossRef'
import { resolveHubTheme } from './hubTheme'
import { THEMES } from '../data/themes'

describe('OpenBible reference mapping', () => {
  it('maps OSIS John and Psalms onto the site book ids', () => {
    expect(parseOsisVerse('John.3.16')).toEqual({ bookId: 'JHN', chapter: 3, verse: 16 })
    expect(parseOsisVerse('Ps.23.1')).toEqual({ bookId: 'PSA', chapter: 23, verse: 1 })
    expect(parseOsisVerse('1John.4.9')).toEqual({ bookId: '1JN', chapter: 4, verse: 9 })
  })

  it('keeps John and 1 John distinct and rejects books outside the 66', () => {
    expect(parseOsisVerse('John.1.1')?.bookId).toBe('JHN')
    expect(parseOsisVerse('1John.1.1')?.bookId).toBe('1JN')
    expect(parseOsisVerse('Tob.1.1')).toBeNull()
    expect(parseOsisVerse('Wis.1.1')).toBeNull()
  })

  it('parses a same-chapter range and a cross-book range', () => {
    expect(parseOsisTarget('John.1.1-John.1.3')).toMatchObject({
      bookId: 'JHN',
      chapter: 1,
      verse: 1,
      endChapter: 1,
      endVerse: 3,
    })
    expect(parseOsisTarget('2Chr.36.22-Ezra.1.3')).toMatchObject({
      bookId: '2CH',
      endBookId: 'EZR',
      endChapter: 1,
      endVerse: 3,
    })
  })

  it('decodes compact shard rows and formats the site reference', () => {
    const single = decodeCompactRef(['ROM', 5, 8, 1003])
    const range = decodeCompactRef(['1JN', 4, 9, 10, 713])
    expect(single).toMatchObject({ bookId: 'ROM', chapter: 5, verse: 8, votes: 1003, key: 'ROM.5.8' })
    expect(formatCrossRef(single)).toBe('Romans 5:8')
    expect(formatCrossRef(range)).toBe('1 John 4:9–10')
  })
})

describe('graph expansion', () => {
  const john316 = [
    ['ROM', 5, 8, 1003],
    ['1JN', 4, 9, 10, 713],
    ['ROM', 8, 32, 520],
    ['GEN', 22, 12, 165],
    ['JHN', 3, 15, 512],
  ]
  const romans58 = [
    ['JHN', 3, 16, 800],
    ['ROM', 5, 8, 10],
    ['1JN', 4, 9, 400],
    ['ISA', 53, 5, 220],
  ]

  it('keeps the strongest links, applies the limit, and can filter by testament', () => {
    const top = selectCrossRefs(john316, { limit: 3, testament: 'all' })
    expect(top.map((ref) => ref.key)).toEqual(['ROM.5.8', '1JN.4.9', 'ROM.8.32'])

    const ntOnly = selectCrossRefs(john316, { limit: 8, testament: 'nt' })
    expect(ntOnly.every((ref) => ref.bookId !== 'GEN')).toBe(true)
    expect(ntOnly.map((ref) => ref.key)).toContain('ROM.5.8')
  })

  it('expands a neighbor without duplicating nodes or edges', () => {
    const center = { bookId: 'JHN', chapter: 3, verse: 16, key: verseKey('JHN', 3, 16) }
    let state = createGraphState(center)
    const first = buildGraph({
      center,
      expanded: state.expanded,
      refsByKey: { [center.key]: john316 },
      limit: 4,
    })
    expect(first.nodes).toHaveLength(5)
    expect(first.edges).toHaveLength(4)

    state = expandGraph(state, 'ROM.5.8')
    const expanded = buildGraph({
      center,
      expanded: state.expanded,
      refsByKey: {
        [center.key]: john316,
        'ROM.5.8': romans58,
      },
      limit: 4,
    })

    const keys = expanded.nodes.map((node) => node.key)
    expect(keys.filter((key) => key === '1JN.4.9')).toHaveLength(1)
    expect(keys).toContain('ISA.53.5')
    expect(expanded.edges.filter((edge) => edge.id === 'ROM.5.8->1JN.4.9')).toHaveLength(1)
    expect(expanded.edges.some((edge) => edge.id === 'ROM.5.8->ROM.5.8')).toBe(false)

    const again = expandGraph(state, 'ROM.5.8')
    expect(again.expanded).toEqual(state.expanded)

    const collapsed = collapseGraph(state)
    expect(collapsed.expanded).toEqual([center.key])
    expect(resetGraph(state).expanded).toEqual([center.key])
  })

  it('separates expanded cards so their boxes no longer overlap', () => {
    const center = { bookId: 'JHN', chapter: 3, verse: 16, key: verseKey('JHN', 3, 16) }
    const graph = buildGraph({
      center,
      expanded: [center.key, 'ROM.5.8'],
      refsByKey: {
        [center.key]: john316,
        'ROM.5.8': romans58,
      },
      limit: 4,
    })
    const laidOut = layoutGraph(graph.nodes, graph.edges, center.key)
    for (let i = 0; i < laidOut.length; i += 1) {
      for (let j = i + 1; j < laidOut.length; j += 1) {
        const a = {
          x: laidOut[i].position.x + laidOut[i].width / 2,
          y: laidOut[i].position.y + laidOut[i].height / 2,
        }
        const b = {
          x: laidOut[j].position.x + laidOut[j].width / 2,
          y: laidOut[j].position.y + laidOut[j].height / 2,
        }
        expect(boxesOverlap(a, b, laidOut[i].width, laidOut[i].height, 40)).toBe(false)
      }
    }
  })
})

describe('original Hub theme fallback', () => {
  it('defaults redesign themes to Abbey Stone and keeps original swatches', () => {
    expect(resolveHubTheme(THEMES, 'parchment').id).toBe('abbey')
    expect(resolveHubTheme(THEMES, 'obsidian').id).toBe('abbey')
    expect(resolveHubTheme(THEMES, 'abbey').id).toBe('abbey')
    expect(resolveHubTheme(THEMES, 'amber').id).toBe('amber')
    expect(resolveHubTheme(THEMES, 'lumen').id).toBe('lumen')
  })
})
