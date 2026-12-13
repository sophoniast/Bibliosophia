import { useEffect, useRef, useState } from 'react'
import { createDiorama } from '../lib/createDiorama'
import { chooseMapQuality, detectWebGLSupport } from '../lib/webglCapability'
import JourneyMap2D from './JourneyMap2D'

const MAX_CONTEXT_RETRIES = 1

/**
 * Progressive map renderer:
 * Level 1/2 — Three.js diorama when WebGL works
 * Level 3 — SVG JourneyAtlas when WebGL cannot start or is lost
 */
export default function JourneyMap({
  journey,
  path,
  progress = 0,
  palette,
  mode = 'night',
  follow = false,
  activeWaypointIndex = 0,
  onSelectWaypoint,
  onReady,
  forceFallback = false,
}) {
  const containerRef = useRef(null)
  const engineRef = useRef(null)
  const selectRef = useRef(onSelectWaypoint)
  const readyRef = useRef(onReady)
  const contextRetriesRef = useRef(0)

  const [engineKey, setEngineKey] = useState(0)
  const [renderTier, setRenderTier] = useState(() => (
    forceFallback ? 'fallback' : 'booting'
  ))
  const [statusMessage, setStatusMessage] = useState('Initializing map…')

  useEffect(() => {
    selectRef.current = onSelectWaypoint
  }, [onSelectWaypoint])

  useEffect(() => {
    readyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    if (forceFallback) {
      setRenderTier('fallback')
      setStatusMessage('Interactive 2D mode')
    }
  }, [forceFallback])

  useEffect(() => {
    if (forceFallback || renderTier === 'fallback') return undefined

    const container = containerRef.current
    if (!container) return undefined

    let cancelled = false
    let engine = null

    setStatusMessage('Checking graphics capabilities…')
    const support = detectWebGLSupport()
    if (!support.ok) {
      console.warn('Journey map: WebGL unavailable', support.reason)
      setRenderTier('fallback')
      setStatusMessage('Interactive 2D mode')
      return undefined
    }

    const quality = chooseMapQuality(support)
    setStatusMessage(quality === 'optimized'
      ? 'Preparing optimized 3D view…'
      : 'Loading geographic terrain…')

    try {
      engine = createDiorama(container, {
        quality,
        onSelectWaypoint: (index) => selectRef.current?.(index),
        onContextLost() {
          if (cancelled) return
          console.warn('Journey map: WebGL context lost')
          if (contextRetriesRef.current < MAX_CONTEXT_RETRIES) {
            contextRetriesRef.current += 1
            setStatusMessage('Restoring map…')
            setEngineKey((value) => value + 1)
            return
          }
          cancelled = true
          try {
            engine?.dispose()
          } catch {
            // Already tearing down.
          }
          engineRef.current = null
          setRenderTier('fallback')
          setStatusMessage('Interactive 2D mode')
        },
      })
    } catch (error) {
      console.error('Journey map failed to start', error)
      if (!cancelled) {
        setRenderTier('fallback')
        setStatusMessage('Interactive 2D mode')
      }
      return undefined
    }

    if (cancelled) {
      engine.dispose()
      return undefined
    }

    engineRef.current = engine
    setRenderTier(quality === 'optimized' ? 'optimized' : 'full')
    setStatusMessage('')
    readyRef.current?.({
      zoomIn: () => engine.zoomIn(),
      zoomOut: () => engine.zoomOut(),
      fitRoute: () => engine.fitRoute(),
    })

    if (palette) engine.applyTheme(palette, mode)
    if (journey) {
      engine.setJourney(journey, path)
      engine.fitRoute()
    }
    engine.setProgress(progress, { follow })
    engine.setActiveWaypoint(activeWaypointIndex)

    return () => {
      cancelled = true
      try {
        engine.dispose()
      } catch {
        // Context may already be lost.
      }
      if (engineRef.current === engine) engineRef.current = null
    }
    // engineKey remounts after a bounded context-loss retry.
    // journey/palette updates are applied through dedicated effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional remount contract
  }, [engineKey, forceFallback])

  useEffect(() => {
    if (!palette || renderTier === 'fallback' || renderTier === 'booting') return
    engineRef.current?.applyTheme(palette, mode)
  }, [palette, mode, renderTier])

  useEffect(() => {
    if (renderTier === 'fallback' || renderTier === 'booting') return
    const engine = engineRef.current
    if (!engine) return
    engine.setJourney(journey, path)
    engine.fitRoute()
  }, [journey?.id, path, renderTier])

  useEffect(() => {
    if (renderTier === 'fallback' || renderTier === 'booting') return
    engineRef.current?.setProgress(progress, { follow })
  }, [progress, follow, renderTier])

  useEffect(() => {
    if (renderTier === 'fallback' || renderTier === 'booting') return
    engineRef.current?.setActiveWaypoint(activeWaypointIndex)
  }, [activeWaypointIndex, renderTier])

  const retry3d = () => {
    contextRetriesRef.current = 0
    setStatusMessage('Retrying 3D map…')
    setRenderTier('booting')
    setEngineKey((value) => value + 1)
  }

  if (renderTier === 'fallback') {
    return (
      <JourneyMap2D
        activeWaypointIndex={activeWaypointIndex}
        journey={journey}
        mode={mode}
        onReady={onReady}
        onRetry3d={forceFallback ? undefined : retry3d}
        onSelectWaypoint={onSelectWaypoint}
        palette={palette}
        path={path}
        progress={progress}
      />
    )
  }

  return (
    <div
      ref={containerRef}
      className="journey-map"
      aria-busy={renderTier === 'booting'}
      aria-label={`${journey?.title || 'Biblical'} route map`}
      data-tier={renderTier}
    >
      {renderTier === 'booting' && statusMessage ? (
        <p className="map-boot-status" role="status">{statusMessage}</p>
      ) : null}
      {renderTier === 'optimized' ? (
        <div className="map-mode-notice map-mode-notice-corner" role="status">
          <span>Optimized 3D rendering is active.</span>
        </div>
      ) : null}
    </div>
  )
}
