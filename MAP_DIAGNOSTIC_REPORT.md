# MAP_DIAGNOSTIC_REPORT

**Project:** Bibliosophia  
**Route:** `/map`  
**Date:** 2026-12-13 (America/New_York)  
**Branch:** `cursor/map-webgl-resilience-f548`

## Original production errors

Observed on production (`https://bibliosophia.vercel.app/map`):

1. `THREE.WebGLRenderer: Error creating WebGL context.`
2. `Error: Error creating WebGL context.`
3. `Bibliosophia route error: Error creating WebGL context.`
4. Bundle: `MapReaderPage-*.js` (chunk hash varies by deploy)
5. UI: Recovery Mode — “Bibliosophia caught a page error.”
6. “Try Again” did not restore a usable map.

HTTP document response was 200; failure was client-side graphics initialization.

## Confirmed root causes

| ID | Finding | Severity | Evidence |
|----|---------|----------|----------|
| C1 | `THREE.WebGLRenderer` throws when the browser cannot create a WebGL context (disabled GPU / no acceleration / exhausted contexts). | Critical | Production console; Three.js 0.170 `WebGLRenderer` constructor |
| C2 | Uncaught exception during `createDiorama()` mounted from `JourneyMap` bubbled to `AppErrorBoundary`, replacing the whole route with Recovery Mode. | Critical | `src/App.jsx` + production main (pre-repair) lacked resilient catch → boundary |
| C3 | Recovery Mode “Try Again” only cleared `hasError` without remounting children, so the same failing tree could remount incorrectly / without a fallback path. | High | `AppErrorBoundary` previously returned `children` with no remount key |
| C4 | Even a try/catch around `createDiorama` (period PR) only injected a static empty message — not an interactive map. | High | Prior `JourneyMap.jsx` catch branch |
| C5 | No preflight WebGL capability check; context creation failure was treated as a fatal React error. | High | Absence of detection module before repair |

## Suspected issues (not solely responsible for Recovery Mode)

| ID | Finding | Severity | Status |
|----|---------|----------|--------|
| S1 | React StrictMode double-mount in development can stress WebGL if dispose is incomplete. | Medium | Mitigated with idempotent dispose + context release |
| S2 | `dispose()` previously did not traverse geometries/materials or force `WEBGL_lose_context`. | Medium | Fixed |
| S3 | Software GL (SwiftShader) may create a context but perform poorly — not the same as context creation failure. | Low | Optimized tier added |
| S4 | Unused `leaflet` dependency and unused `JourneyAtlas` until fallback wiring. | Low | Atlas reused for Level 3 |

## Relevant source files

- `src/lib/createDiorama.js` — Three.js orthographic diorama
- `src/lib/webglCapability.js` — capability detection (new)
- `src/components/JourneyMap.jsx` — progressive 3D → 2D
- `src/components/JourneyMap2D.jsx` — SVG fallback host (new)
- `src/components/JourneyAtlas.jsx` — existing SVG atlas dataset/UI
- `src/components/MapErrorBoundary.jsx` — map-local boundary (new)
- `src/pages/MapReaderPage.jsx` — route composition
- `src/App.jsx` — app-wide Recovery Mode
- `src/data/journeys.js`, `src/data/historicalPeriods.js`, `src/lib/geoWorld.js`

## Reproduction instructions

### WebGL unavailable (fallback path)

1. Run `npm run dev` and open `/map`.
2. In DevTools, block WebGL (or use a browser profile with hardware acceleration disabled), **or** force fallback via UI after a failed init.
3. Expected after repair: interactive 2D atlas + notice; Hub/Read/Scribe remain reachable. No Recovery Mode.

### Context creation throw

1. Temporarily force `createDiorama` to throw, or use an environment where `getContext('webgl')` returns null.
2. Expected: JourneyMap catches, switches to 2D; MapErrorBoundary catches any unexpected throw without blanking the app chrome.

### App Recovery Mode Try Again

1. Throw from a non-map route intentionally (dev only).
2. Click Try Again — route children remount via `remountKey`.

## Technical stack (verified)

- React 19.2.x, Vite 7.3.x, Three.js 0.170.0
- No React Three Fiber
- Single Three install under `node_modules/three`
- Vercel SPA rewrites in `vercel.json`
- Supabase optional; map works on local seed journeys

## Severity summary

- **Critical:** C1–C2 (production Recovery Mode on `/map` when WebGL fails)
- **High:** C3–C5 (no usable recovery / no capability gate)
- **Medium/Low:** S1–S4 (lifecycle and hygiene)
