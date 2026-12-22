import { useEffect, useRef } from 'react'
import { useViewport } from '@xyflow/react'

function makeStars(count, width, height) {
  return Array.from({ length: count }, (_, index) => ({
    x: ((index * 97) % 1000) / 1000 * width,
    y: ((index * 57) % 1000) / 1000 * height,
    r: 0.4 + ((index * 13) % 10) / 12,
    a: 0.18 + ((index * 19) % 10) / 28,
    drift: 0.15 + ((index * 7) % 10) / 40,
  }))
}

function Starfield() {
  const canvasRef = useRef(null)
  const frameRef = useRef(0)
  const starsRef = useRef([])
  const viewport = useViewport()
  const viewportRef = useRef(viewport)
  const paintRef = useRef(() => {})

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const context = canvas.getContext('2d')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let running = true
    let hidden = document.hidden
    let reduceMotion = motionQuery.matches

    const resize = () => {
      const parent = canvas.parentElement
      const width = parent?.clientWidth || window.innerWidth
      const height = parent?.clientHeight || window.innerHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * ratio)
      canvas.height = Math.floor(height * ratio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      starsRef.current = makeStars(Math.max(36, Math.round((width * height) / 14000)), width, height)
    }

    const paint = (time) => {
      if (!running) return
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const { x = 0, y = 0, zoom = 1 } = viewportRef.current || {}
      context.clearRect(0, 0, width, height)
      const styles = getComputedStyle(document.documentElement)
      const accent = styles.getPropertyValue('--c-accent').trim() || '241 196 15'
      starsRef.current.forEach((star, index) => {
        const parallaxX = x * 0.08 * star.drift
        const parallaxY = y * 0.08 * star.drift
        const twinkle = reduceMotion || hidden ? 1 : 0.72 + Math.sin(time / 900 + index) * 0.28
        const px = ((star.x + parallaxX) % width + width) % width
        const py = ((star.y + parallaxY) % height + height) % height
        context.beginPath()
        context.fillStyle = `rgb(${accent} / ${Math.min(star.a * twinkle * Math.min(zoom, 1.2), 0.55)})`
        context.arc(px, py, star.r, 0, Math.PI * 2)
        context.fill()
      })
      if (!reduceMotion && !hidden) {
        frameRef.current = window.requestAnimationFrame(paint)
      }
    }

    paintRef.current = paint

    const start = () => {
      window.cancelAnimationFrame(frameRef.current)
      paint(performance.now())
    }

    const onVisibility = () => {
      hidden = document.hidden
      start()
    }
    const onMotion = () => {
      reduceMotion = motionQuery.matches
      start()
    }
    const onResize = () => {
      resize()
      start()
    }

    resize()
    start()
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    motionQuery.addEventListener?.('change', onMotion)

    return () => {
      running = false
      window.cancelAnimationFrame(frameRef.current)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      motionQuery.removeEventListener?.('change', onMotion)
    }
  }, [])

  useEffect(() => {
    viewportRef.current = viewport
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
      paintRef.current(performance.now())
    }
  }, [viewport])

  return <canvas aria-hidden="true" className="xref-starfield" ref={canvasRef} />
}

export default Starfield
