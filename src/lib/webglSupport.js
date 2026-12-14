export function classifyRendererError(error) {
  const message = String(error?.message || error || '')
  if (/could not create webgl context|error creating webgl context|webgl context/i.test(message)) {
    return 'context-creation'
  }
  if (/webgl2/i.test(message) && /not supported|unavailable/i.test(message)) {
    return 'webgl2-unavailable'
  }
  return 'renderer-construction'
}

export function rendererFailureResult(error) {
  return {
    ok: false,
    reason: classifyRendererError(error),
    message: 'Your device is using the optimized 2D map.',
  }
}
