import { memo, useState } from 'react'
import { Handle, Position } from '@xyflow/react'

const TRUNCATE_AT = 148

function VerseNode({ data, selected }) {
  const [open, setOpen] = useState(false)
  const text = data.text || (data.loadingText ? 'Loading KJV text…' : 'KJV text unavailable.')
  const long = text.length > TRUNCATE_AT
  const shown = !long || open ? text : `${text.slice(0, TRUNCATE_AT).trim()}…`

  return (
    <article
      aria-label={`${data.reference}. ${data.isCenter ? 'Center verse.' : 'Cross-reference.'} ${data.expanded ? 'Already expanded.' : 'Press Enter to expand cross-references.'}`}
      className={`xref-card${data.isCenter ? ' is-center' : ''}${selected ? ' is-selected' : ''}${data.dimmed ? ' is-dimmed' : ''}${data.highlighted ? ' is-highlighted' : ''}`}
      tabIndex={0}
    >
      <Handle className="xref-handle" position={Position.Top} type="target" />
      <Handle className="xref-handle" position={Position.Top} type="source" />
      <header className="xref-card-kicker">
        <span>{data.reference}</span>
        {data.isCenter ? <em>Center</em> : <em>{data.votes} votes</em>}
      </header>
      <p className="xref-card-text nodrag nowheel">{shown}</p>
      <div className="xref-card-actions nodrag">
        {long ? (
          <button
            aria-expanded={open}
            onClick={(event) => {
              event.stopPropagation()
              setOpen((value) => !value)
            }}
            type="button"
          >
            {open ? 'Collapse text' : 'Expand text'}
          </button>
        ) : null}
        <button
          onClick={(event) => {
            event.stopPropagation()
            data.onExpand?.(data.key)
          }}
          type="button"
        >
          {data.expanded ? 'Expanded' : 'Show links'}
        </button>
        <a
          href={data.readerHref}
          onClick={(event) => event.stopPropagation()}
        >
          Open in Reader
        </a>
      </div>
    </article>
  )
}

export default memo(VerseNode)
