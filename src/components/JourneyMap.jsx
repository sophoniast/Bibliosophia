import { useEffect, useRef } from 'react'
import { createDiorama } from '../lib/createDiorama'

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
}) {
  const containerRef = useRef(null)
  const engineRef = useRef(null)
  const selectRef = useRef(onSelectWaypoint)
  const readyRef = useRef(onReady)

  useEffect(() => {
    selectRef.current = onSelectWaypoint
  }, [onSelectWaypoint])

  useEffect(() => {
    readyRef.current = onReady
  }, [onReady])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined

    let engine
    try {
      engine = createDiorama(container, {
        onSelectWaypoint: (index) => selectRef.current?.(index),
      })
    } catch (error) {
      console.error('Journey map failed to start', error)
      container.innerHTML = '<p class="map-empty">The 3D map could not start on this device.</p>'
      return undefined
    }
    engineRef.current = engine
    readyRef.current?.({
      zoomIn: () => engine.zoomIn(),
      zoomOut: () => engine.zoomOut(),
      fitRoute: () => engine.fitRoute(),
    })

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!palette) return
    engineRef.current?.applyTheme(palette, mode)
  }, [palette, mode])

  useEffect(() => {
    const engine = engineRef.current
    if (!engine) return
    engine.setJourney(journey, path)
    engine.fitRoute()
  }, [journey?.id, path])

  useEffect(() => {
    engineRef.current?.setProgress(progress, { follow })
  }, [progress, follow])

  useEffect(() => {
    engineRef.current?.setActiveWaypoint(activeWaypointIndex)
  }, [activeWaypointIndex])

  return (
    <div
      ref={containerRef}
      className="journey-map"
      aria-label={`${journey?.title || 'Biblical'} route map`}
    />
  )
}
