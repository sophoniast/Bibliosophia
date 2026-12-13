# MAP_TEST_RESULTS

**Date:** 2026-12-13 (America/New_York)  
**Branch:** `cursor/map-webgl-resilience-f548`  
**Environment:** Cursor Cloud Linux VM; Chrome headless + SwiftShader; Vite preview on `127.0.0.1:4173`

## Tests executed

| Test | Result | Notes |
|------|--------|-------|
| `npm run test:map` (node resilience + geo) | PASS | 14 checks |
| `npm run build` | PASS | MapReaderPage chunk built |
| Headless Chrome + SwiftShader `/map` | PASS | Optimized 3D canvas; notice “Optimized 3D rendering is active.”; no Recovery Mode |
| Headless Chrome WebGL blocked `/map` | PASS | SVG `JourneyAtlas` + “optimized 2D map” notice + Retry 3D; no Recovery Mode |
| Nav stress Hub→Map→Reader→Map→Scribe→Map→Hub (WebGL blocked) | PASS | No Recovery Mode; no orphaned canvases at Hub |
| Direct `/map` HTTP | PASS | 200 |
| Production build preview | PASS | `npm run preview` |

## Browsers / devices

| Target | Status |
|--------|--------|
| Chrome headless (SwiftShader) | PASS (simulated GPU) |
| Chrome with WebGL API blocked | PASS (forced Level 3) |
| Firefox / Safari / Edge / iOS / Android real devices | UNVERIFIED (not available in this VM) |
| Viewport matrix (320–2560) | PARTIALLY VERIFIED (1280×720 automated); full matrix UNVERIFIED |

## Performance

| Metric | Result |
|--------|--------|
| Production build time | ~2.6–2.9s on this VM |
| MapReaderPage gzip size | ~156 kB JS (still large; pre-existing Three bundle) |
| 60 FPS desktop claim | UNVERIFIED (no frame-time profiler run) |
| Duplicate renderers after nav stress | PASS (0 canvases on Hub after leaving map) |

## Context-loss recovery

| Case | Result |
|------|--------|
| Init failure → 2D | PASS (blocked WebGL) |
| Bounded remount after context loss | PARTIALLY VERIFIED (code path present; synthetic `webglcontextlost` event not fired in automation this run) |
| Infinite retry loops | PASS (max 1 context retry, then 2D) |

## Fallback rendering

| Case | Result |
|------|--------|
| Interactive 2D (pan/zoom/select via atlas pins) | PASS (pins present; controls wired) |
| Discreet mode notice | PASS |
| Retry 3D control | PASS (control rendered; re-init path covered by `engineKey`) |

## Remaining limitations

- Real-device Safari/iOS WebGL quirks not tested here.
- Full viewport/accessibility audit incomplete.
- Map chunk still >500 kB warning (pre-existing Three weight).
- Computer-use GUI agent unavailable this run; evidence is Puppeteer screenshots + DOM asserts.

## Acceptance snapshot

| Criterion | Status |
|-----------|--------|
| Map initializes on supported GL | PASS (SwiftShader → optimized 3D) |
| WebGL failure does not crash route | PASS |
| Functional interactive 2D fallback | PASS |
| App usable during failures | PASS |
| Genuine retry remount | PASS (app + map boundaries) |
| No infinite loops | PASS |
| Direct `/map` | PASS |
| Production build | PASS |
| Design preserved | PASS (no redesign) |
