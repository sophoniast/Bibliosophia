import { useEffect, useRef, useState } from 'react'
import JourneyAtlas from './JourneyAtlas'
import { rendererFailureResult } from '../lib/webglSupport'

export default function JourneyMap({
  journey,
  path,
  progress = 0,
  palette,
  mode = 'night',
  activeWaypointIndex = 0,
  onSelectWaypoint,
  onReady,
}) {
  const hostRef = useRef(null)
  const fallbackRef = useRef(null)
  const noteRef = useRef(null)
  const engineRef = useRef(null)
  const selectRef = useRef(onSelectWaypoint)
  const readyRef = useRef(onReady)
  const viewRef = useRef({ journey, path, palette, mode, progress, activeWaypointIndex })
  const [retryKey, setRetryKey] = useState(0)
  const [flatZoom, setFlatZoom] = useState(1)
  const [flatPan, setFlatPan] = useState({ x: 0, y: 0 })

  useEffect(() => {
    selectRef.current = onSelectWaypoint
  }, [onSelectWaypoint])

  useEffect(() => {
    readyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    viewRef.current = { journey, path, palette, mode, progress, activeWaypointIndex }
  }, [activeWaypointIndex, journey, mode, palette, path, progress])

  useEffect(() => {
    const host = hostRef.current
    const fallback = fallbackRef.current
    if (!host || !fallback) return undefined

    let engine = null
    let cancelled = false

    const showFlat = (message) => {
      fallback.hidden = false
      if (noteRef.current && message) noteRef.current.textContent = message
      host.querySelectorAll('.journey-map-canvas, .journey-map-labels').forEach((node) => {
        node.style.display = 'none'
      })
    }

    const showSpatial = () => {
      fallback.hidden = true
      host.querySelectorAll('.journey-map-canvas, .journey-map-labels').forEach((node) => {
        node.style.display = ''
      })
    }

    const publishControls = (nextEngine) => {
      readyRef.current?.({
        zoomIn: () => {
          if (engineRef.current && fallback.hidden) engineRef.current.zoomIn()
          else setFlatZoom((current) => Math.min(4, current * 1.18))
        },
        zoomOut: () => {
          if (engineRef.current && fallback.hidden) engineRef.current.zoomOut()
          else setFlatZoom((current) => Math.max(0.55, current / 1.18))
        },
        fitRoute: () => {
          if (engineRef.current && fallback.hidden) engineRef.current.fitRoute()
          else {
            setFlatZoom(1)
            setFlatPan({ x: 0, y: 0 })
          }
        },
        engine: nextEngine,
      })
    }

    ;(async () => {
      try {
        const { createDiorama } = await import('../lib/createDiorama')
        if (cancelled) return
        engine = createDiorama(host, {
          onSelectWaypoint: (index) => selectRef.current?.(index),
          onContextLost: () => {
            if (cancelled) return
            showFlat('Your device is using the optimized 2D map.')
          },
          onContextRestored: () => {
            if (cancelled) return
            showSpatial()
          },
        })
        if (cancelled) {
          engine.dispose()
          engine = null
          return
        }
        engineRef.current = engine
        showSpatial()
        publishControls(engine)
        const view = viewRef.current
        if (view.palette) engine.applyTheme(view.palette, view.mode)
        if (view.journey) {
          engine.setJourney(view.journey, view.path)
          engine.fitRoute()
        }
        engine.setProgress(view.progress)
        engine.setActiveWaypoint(view.activeWaypointIndex)
      } catch (error) {
        if (cancelled) return
        const failure = rendererFailureResult(error)
        showFlat(failure.message)
        engineRef.current = null
        publishControls(null)
      }
    })()

    return () => {
      cancelled = true
      engine?.dispose()
      engineRef.current = null
    }
  }, [retryKey])

  useEffect(() => {
    const engine = engineRef.current
    if (!engine || !palette) return
    engine.applyTheme(palette, mode)
  }, [palette, mode, retryKey])

  useEffect(() => {
    const engine = engineRef.current
    if (!engine || !journey) return
    engine.setJourney(journey, path)
    engine.fitRoute()
  }, [journey, path, retryKey])

  useEffect(() => {
    engineRef.current?.setProgress(progress)
  }, [progress])

  useEffect(() => {
    engineRef.current?.setActiveWaypoint(activeWaypointIndex)
  }, [activeWaypointIndex])

  useEffect(() => {
    const resize = () => engineRef.current?.resize?.()
    window.addEventListener('resize', resize)
    window.addEventListener('orientationchange', resize)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('orientationchange', resize)
    }
  }, [retryKey])

  return (
    <div
      ref={hostRef}
      className="journey-map"
      aria-label={`${journey?.title || 'Biblical'} route map`}
    >
      <div className="atlas-flat" ref={fallbackRef} hidden>
        <div className="atlas-flat-banner">
          <p ref={noteRef}>Your device is using the optimized 2D map.</p>
          <button onClick={() => setRetryKey((current) => current + 1)} type="button">
            Retry 3D
          </button>
        </div>
        <JourneyAtlas
          activeWaypointIndex={activeWaypointIndex}
          accent={palette?.accent || '#B89A57'}
          journey={journey}
          mode={mode}
          onPanChange={setFlatPan}
          onSelectWaypoint={onSelectWaypoint}
          pan={flatPan}
          path={path}
          progress={progress}
          tilt={false}
          zoom={flatZoom}
        />
      </div>
    </div>
  )
}
