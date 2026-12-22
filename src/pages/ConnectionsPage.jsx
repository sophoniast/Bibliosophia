import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { CANONICAL_BOOKS } from '../data/bibleCanon'
import { parsePassage } from '../lib/passageRef'
import { readerHref } from '../lib/readingSession'
import {
  BOOK_BY_ID,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  MIN_LIMIT,
  buildGraph,
  collapseGraph,
  connectionsHref,
  createGraphState,
  expandGraph,
  formatCrossRef,
  layoutGraph,
  loadVerseRefRows,
  resetGraph,
  resolveCenterFromSearch,
} from '../lib/crossRef'
import { loadKjvPassage } from '../lib/kjvText'
import VerseNode from '../components/crossref/VerseNode'
import ArcEdge from '../components/crossref/ArcEdge'
import Starfield from '../components/crossref/Starfield'
import './connections.css'

const nodeTypes = { verse: VerseNode }
const edgeTypes = { arc: ArcEdge }

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

function ConnectionsCanvas() {
  const [searchParams, setSearchParams] = useSearchParams()
  const center = useMemo(() => resolveCenterFromSearch(searchParams.toString()), [searchParams])
  const [graphState, setGraphState] = useState(() => createGraphState(center))
  const [limit, setLimit] = useState(DEFAULT_LIMIT)
  const [testament, setTestament] = useState('all')
  const [refsByKey, setRefsByKey] = useState({})
  const [texts, setTexts] = useState({})
  const [textFailed, setTextFailed] = useState({})
  const [status, setStatus] = useState('Loading cross-references…')
  const [lookup, setLookup] = useState('')
  const [lookupMessage, setLookupMessage] = useState('')
  const [hoverKey, setHoverKey] = useState('')
  const [selectedKey, setSelectedKey] = useState(center.key)
  const [reduceMotion, setReduceMotion] = useState(() => prefersReducedMotion())
  const { fitView } = useReactFlow()
  const loadedKeys = useRef(new Set())

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduceMotion(media.matches)
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    let cancelled = false
    const missing = graphState.expanded.filter((key) => !loadedKeys.current.has(key))
    if (!missing.length) return undefined

    Promise.all(missing.map(async (key) => {
      const [bookId, chapter, verse] = key.split('.')
      const rows = await loadVerseRefRows(bookId, Number(chapter), Number(verse))
      return [key, rows]
    }))
      .then((pairs) => {
        if (cancelled) return
        pairs.forEach(([key]) => loadedKeys.current.add(key))
        setRefsByKey((current) => {
          const next = { ...current }
          pairs.forEach(([key, rows]) => {
            next[key] = rows
          })
          return next
        })
        setStatus('')
      })
      .catch(() => {
        if (!cancelled) setStatus('Cross-references could not be loaded.')
      })

    return () => {
      cancelled = true
    }
  }, [graphState.expanded, graphState.center.key])

  const graph = useMemo(
    () => buildGraph({
      center: graphState.center,
      expanded: graphState.expanded,
      refsByKey,
      limit,
      testament,
    }),
    [graphState, refsByKey, limit, testament],
  )

  const laidOut = useMemo(
    () => layoutGraph(graph.nodes, graph.edges, graphState.center.key),
    [graph, graphState.center.key],
  )

  useEffect(() => {
    let cancelled = false
    laidOut.forEach((node) => {
      if (texts[node.key] || textFailed[node.key]) return
      loadKjvPassage(node).then((text) => {
        if (cancelled) return
        if (text) {
          setTexts((current) => (current[node.key] ? current : { ...current, [node.key]: text }))
          return
        }
        setTextFailed((current) => (current[node.key] ? current : { ...current, [node.key]: true }))
      })
    })
    return () => {
      cancelled = true
    }
  }, [laidOut, texts, textFailed])

  const activeKey = hoverKey || selectedKey
  const neighborKeys = useMemo(() => {
    if (!activeKey) return new Set()
    const keys = new Set([activeKey])
    graph.edges.forEach((edge) => {
      if (edge.source === activeKey || edge.target === activeKey) {
        keys.add(edge.source)
        keys.add(edge.target)
      }
    })
    return keys
  }, [activeKey, graph.edges])

  const maxVotes = useMemo(
    () => graph.edges.reduce((max, edge) => Math.max(max, edge.votes || 0), 1),
    [graph.edges],
  )

  const onExpand = useCallback((key) => {
    setGraphState((current) => expandGraph(current, key))
    setSelectedKey(key)
  }, [])

  const nodes = useMemo(() => laidOut.map((node) => {
    const book = BOOK_BY_ID[node.bookId]
    const highlighted = Boolean(activeKey) && neighborKeys.has(node.key)
    return {
      id: node.key,
      type: 'verse',
      position: node.position,
      data: {
        ...node,
        reference: formatCrossRef(node),
        text: texts[node.key],
        loadingText: !texts[node.key] && !textFailed[node.key],
        expanded: graphState.expanded.includes(node.key),
        highlighted,
        dimmed: Boolean(activeKey) && !highlighted,
        onExpand,
        readerHref: readerHref({
          book: book?.book,
          chapter: node.chapter,
          verse: node.verse,
          translation: 'kjv',
        }),
      },
      ariaLabel: formatCrossRef(node),
    }
  }), [laidOut, texts, textFailed, graphState.expanded, activeKey, neighborKeys, onExpand])

  const edges = useMemo(() => graph.edges.map((edge) => {
    const connected = !activeKey || edge.source === activeKey || edge.target === activeKey
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'arc',
      data: {
        votes: edge.votes,
        maxVotes,
        highlighted: Boolean(activeKey) && connected,
        dimmed: Boolean(activeKey) && !connected,
        reduceMotion,
      },
    }
  }), [graph.edges, activeKey, maxVotes, reduceMotion])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fitView({ padding: 0.22, duration: reduceMotion ? 0 : 280, minZoom: 0.42, maxZoom: 0.95 })
    }, 40)
    return () => window.clearTimeout(timer)
  }, [nodes.length, edges.length, fitView, reduceMotion, graphState.center.key])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      const active = document.activeElement
      if (!active?.closest?.('.xref-card')) return
      if (active.closest('button, a, input')) return
      event.preventDefault()
      if (selectedKey) onExpand(selectedKey)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExpand, selectedKey])

  const centerBook = BOOK_BY_ID[center.bookId]
  const centerLabel = `${centerBook?.book || 'John'} ${center.chapter}:${center.verse}`

  const jumpToLookup = (event) => {
    event.preventDefault()
    const parsed = parsePassage(lookup)
    if (!parsed.ok) {
      setLookupMessage('Enter a verse such as John 3:16 or Genesis 1:1.')
      return
    }
    setLookupMessage('')
    setSearchParams({
      book: parsed.book,
      chapter: String(parsed.chapter),
      verse: String(parsed.verse),
    })
  }

  return (
    <main className="xref-page">
      <header className="xref-toolbar">
        <div>
          <p className="xref-kicker">Study web</p>
          <h1>Cross-references</h1>
          <p className="xref-lead">
            Centered on {centerLabel}. Click a verse card to grow its strongest links.
          </p>
        </div>
        <form className="xref-lookup" onSubmit={jumpToLookup}>
          <label htmlFor="xref-lookup">Find a verse</label>
          <div>
            <input
              id="xref-lookup"
              onChange={(event) => setLookup(event.target.value)}
              placeholder="John 3:16"
              value={lookup}
            />
            <button type="submit">Open</button>
          </div>
          {lookupMessage ? <p role="status">{lookupMessage}</p> : null}
        </form>
        <div className="xref-controls" role="toolbar" aria-label="Cross-reference controls">
          <button disabled={graphState.expanded.length <= 1} onClick={() => setGraphState((current) => collapseGraph(current))} type="button">
            Back
          </button>
          <button onClick={() => setGraphState((current) => resetGraph(current))} type="button">
            Reset
          </button>
          <label className="xref-limit">
            Links
            <input
              aria-valuemin={MIN_LIMIT}
              aria-valuemax={MAX_LIMIT}
              max={MAX_LIMIT}
              min={MIN_LIMIT}
              onChange={(event) => setLimit(Number(event.target.value))}
              type="range"
              value={limit}
            />
            <span>{limit}</span>
          </label>
          <div className="xref-filter" role="group" aria-label="Testament filter">
            {[
              ['all', 'All'],
              ['ot', 'Old Testament'],
              ['nt', 'New Testament'],
            ].map(([value, label]) => (
              <button
                aria-pressed={testament === value}
                className={testament === value ? 'is-active' : ''}
                key={value}
                onClick={() => setTestament(value)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section aria-label={`Cross-reference web for ${centerLabel}`} className="xref-stage">
        <Starfield />
        {status ? <p className="xref-status" role="status">{status}</p> : null}
        <ReactFlow
          edges={edges}
          edgeTypes={edgeTypes}
          elementsSelectable
          fitView
          maxZoom={1.6}
          minZoom={0.35}
          nodes={nodes}
          nodesConnectable={false}
          nodesDraggable={false}
          nodeTypes={nodeTypes}
          onEdgeMouseEnter={(_, edge) => setHoverKey(edge.source)}
          onEdgeMouseLeave={() => setHoverKey('')}
          onNodeClick={(_, node) => onExpand(node.id)}
          onNodeMouseEnter={(_, node) => setHoverKey(node.id)}
          onNodeMouseLeave={() => setHoverKey('')}
          onPaneClick={() => {
            setSelectedKey('')
            setHoverKey('')
          }}
          panOnDrag
          panOnScroll={false}
          zoomOnPinch
          zoomOnScroll
        >
          <Background color="transparent" gap={28} />
          <Controls position="bottom-left" showInteractive={false} />
        </ReactFlow>
      </section>

      <footer className="xref-footer">
        <p>
          Cross-references from{' '}
          <a href="https://www.openbible.info/labs/cross-references/" rel="noreferrer" target="_blank">
            OpenBible.info
          </a>
          , licensed CC BY. Drawn primarily from the Treasury of Scripture Knowledge.
          Scripture is the King James Version.
        </p>
        <p>
          <Link to={readerHref({ book: centerBook?.book, chapter: center.chapter, verse: center.verse, translation: 'kjv' })}>
            Open {centerLabel} in the Reader
          </Link>
          {' · '}
          <Link to={connectionsHref({ book: 'Genesis', chapter: 1, verse: 1 })}>Genesis 1:1</Link>
          {' · '}
          <Link to={connectionsHref({ book: 'John', chapter: 3, verse: 16 })}>John 3:16</Link>
        </p>
        <p className="xref-canon">{CANONICAL_BOOKS.length} Protestant books.</p>
      </footer>
    </main>
  )
}

function ConnectionsPage() {
  const [searchParams] = useSearchParams()
  const center = resolveCenterFromSearch(searchParams.toString())
  return (
    <ReactFlowProvider>
      <ConnectionsCanvas key={center.key} />
    </ReactFlowProvider>
  )
}

export default ConnectionsPage
