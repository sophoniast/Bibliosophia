import { useEffect, useRef, useState } from 'react'
import JourneyAtlas from './JourneyAtlas'

/**
 * Interactive WebGL-free map fallback.
 * Reuses JourneyAtlas (SVG) and the same journey / path datasets as the 3D diorama.
 */
export default function JourneyMap2D({
  journey,
  path,
  progress = 0,
  palette,
  mode = 'night',
  activeWaypointIndex = 0,
  onSelectWaypoint,
  onReady,
  onRetry3d,
  notice = true,
}) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const readyRef = useRef(onReady)

  useEffect(() => {
    readyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    readyRef.current?.({
      zoomIn() {
        setZoom((value) => Math.min(3.6, value * 1.18))
      },
      zoomOut() {
        setZoom((value) => Math.max(0.55, value / 1.18))
      },
      fitRoute() {
        setZoom(1)
        setPan({ x: 0, y: 0 })
      },
    })
  }, [journey?.id])

  return (
    <div
      className="journey-map journey-map-2d"
      aria-label={`${journey?.title || 'Biblical'} route map (2D)`}
      data-mode={mode}
    >
      <JourneyAtlas
        accent={palette?.accent || '#c4a35a'}
        activeWaypointIndex={activeWaypointIndex}
        journey={journey}
        mode={mode}
        onPanChange={setPan}
        onSelectWaypoint={onSelectWaypoint}
        pan={pan}
        path={path}
        progress={progress}
        showRegions
        tilt={false}
        zoom={zoom}
      />
      {notice ? (
        <div className="map-mode-notice" role="status">
          <span>Your device is using the optimized 2D map.</span>
          {onRetry3d ? (
            <button type="button" onClick={onRetry3d}>
              Retry 3D
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
