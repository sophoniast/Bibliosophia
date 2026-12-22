import { BaseEdge } from '@xyflow/react'

function voteScale(votes, maxVotes) {
  const max = Math.max(maxVotes || 1, 1)
  const strength = Math.min(Math.max((votes || 0) / max, 0.12), 1)
  return {
    strokeWidth: 1.1 + strength * 4.2,
    opacity: 0.28 + strength * 0.62,
  }
}

function ArcEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
}) {
  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const curve = Math.min(Math.hypot(dx, dy) * 0.22, 90)
  const cx = (sourceX + targetX) / 2 - (dy === 0 && dx === 0 ? 0 : (dy / (Math.hypot(dx, dy) || 1)) * curve)
  const cy = (sourceY + targetY) / 2 + (dy === 0 && dx === 0 ? 0 : (dx / (Math.hypot(dx, dy) || 1)) * curve)
  const path = `M ${sourceX} ${sourceY} Q ${cx} ${cy} ${targetX} ${targetY}`
  const scale = voteScale(data?.votes, data?.maxVotes)
  const dimmed = Boolean(data?.dimmed)
  const highlighted = Boolean(data?.highlighted || selected)
  const reduceMotion = Boolean(data?.reduceMotion)

  return (
    <BaseEdge
      className={`xref-arc${highlighted ? ' is-highlighted' : ''}${dimmed ? ' is-dimmed' : ''}${reduceMotion ? ' is-still' : ''}`}
      id={id}
      path={path}
      style={{
        strokeWidth: highlighted ? scale.strokeWidth + 1.1 : scale.strokeWidth,
        opacity: dimmed ? 0.12 : highlighted ? Math.min(scale.opacity + 0.2, 1) : scale.opacity,
      }}
    />
  )
}

export default ArcEdge
