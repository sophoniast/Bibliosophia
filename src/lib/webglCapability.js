/**
 * Detect WebGL support without leaving orphaned contexts.
 * Presence of the WebGL API does not guarantee context creation succeeds.
 */

const MAX_PIXEL_RATIO_FULL = 2
const MAX_PIXEL_RATIO_OPTIMIZED = 1

function tryContext(canvas, type, attributes) {
  try {
    return canvas.getContext(type, attributes) || null
  } catch {
    return null
  }
}

function releaseContext(gl) {
  const lose = gl?.getExtension?.('WEBGL_lose_context')
  try {
    lose?.loseContext()
  } catch {
    // Ignore — some drivers reject loseContext after a failed create.
  }
}

/**
 * @returns {{
 *   ok: boolean,
 *   api: 'webgl2' | 'webgl' | null,
 *   quality: 'full' | 'optimized' | 'none',
 *   softwareLikely: boolean,
 *   reason: string | null,
 *   maxPixelRatio: number,
 * }}
 */
export function detectWebGLSupport() {
  if (typeof document === 'undefined') {
    return {
      ok: false,
      api: null,
      quality: 'none',
      softwareLikely: false,
      reason: 'no-document',
      maxPixelRatio: 1,
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1

  const attrs = {
    alpha: false,
    antialias: false,
    depth: true,
    stencil: false,
    failIfMajorPerformanceCaveat: false,
    powerPreference: 'default',
  }

  let gl = tryContext(canvas, 'webgl2', attrs)
  let api = gl ? 'webgl2' : null

  if (!gl) {
    gl = tryContext(canvas, 'webgl', attrs) || tryContext(canvas, 'experimental-webgl', attrs)
    api = gl ? 'webgl' : null
  }

  if (!gl) {
    canvas.width = 0
    canvas.height = 0
    return {
      ok: false,
      api: null,
      quality: 'none',
      softwareLikely: false,
      reason: 'context-unavailable',
      maxPixelRatio: 1,
    }
  }

  let softwareLikely = false
  try {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : ''
    softwareLikely = /swiftshader|llvmpipe|software|microsoft basic render/i.test(renderer)
  } catch {
    softwareLikely = false
  }

  const lowPower = isConstrainedDevice()
  const quality = softwareLikely || lowPower ? 'optimized' : 'full'

  releaseContext(gl)
  canvas.width = 0
  canvas.height = 0

  return {
    ok: true,
    api,
    quality,
    softwareLikely,
    reason: null,
    maxPixelRatio: quality === 'full' ? MAX_PIXEL_RATIO_FULL : MAX_PIXEL_RATIO_OPTIMIZED,
  }
}

export function isConstrainedDevice() {
  if (typeof navigator === 'undefined') return false
  const cores = Number(navigator.hardwareConcurrency) || 4
  const memory = Number(navigator.deviceMemory) || 4
  const coarse = typeof window !== 'undefined'
    && window.matchMedia?.('(pointer: coarse)').matches
  return cores <= 4 || memory <= 4 || Boolean(coarse)
}

export function chooseMapQuality(support = detectWebGLSupport()) {
  if (!support?.ok) return 'none'
  return support.quality === 'optimized' ? 'optimized' : 'full'
}

/**
 * Build Three.js WebGLRenderer constructor options for a quality tier.
 */
export function rendererOptionsForQuality(quality = 'full') {
  const optimized = quality === 'optimized'
  return {
    antialias: !optimized,
    alpha: false,
    depth: true,
    stencil: false,
    powerPreference: optimized ? 'low-power' : 'high-performance',
    failIfMajorPerformanceCaveat: false,
    preserveDrawingBuffer: false,
  }
}

export function pixelRatioForQuality(quality = 'full') {
  const cap = quality === 'optimized' ? MAX_PIXEL_RATIO_OPTIMIZED : MAX_PIXEL_RATIO_FULL
  const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1
  return Math.min(dpr, cap)
}
