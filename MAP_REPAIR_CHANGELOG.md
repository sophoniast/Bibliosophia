# MAP_REPAIR_CHANGELOG

**Branch:** `cursor/map-webgl-resilience-f548`  
**Base:** `cursor/period-terrarium-maps-f548`

## Dependencies

| Change | Package | Notes |
|--------|---------|-------|
| None added | — | Reused existing `three`, `animejs`, `JourneyAtlas` |
| None removed | — | `leaflet` remains unused; out of scope to delete |

## Modified / added files

| File | What changed | Why |
|------|--------------|-----|
| `src/lib/webglCapability.js` | **Added** WebGL detect, quality tier, renderer option helpers | Preflight without orphaned contexts |
| `src/lib/createDiorama.js` | Hardened renderer init; quality tiers; contextlost/restored; visibility pause; deeper dispose | Prevent throw → crash; recover/clean GPU |
| `src/components/JourneyMap.jsx` | Progressive full / optimized / 2D fallback; bounded context retry | Priority 0 reliability |
| `src/components/JourneyMap2D.jsx` | **Added** SVG fallback wrapper with zoom/pan controls + retry | Functional Level 3 map |
| `src/components/MapErrorBoundary.jsx` | **Added** map-local error UI with Try Again / Use 2D | Isolate failures from Hub/Read/Scribe |
| `src/pages/MapReaderPage.jsx` | Wraps map in `MapErrorBoundary`; force-fallback state | Route stays usable |
| `src/App.jsx` | Try Again remounts via `remountKey` | Genuine recovery action |
| `src/index.css` | Notices, boot status, local error styles | Theme-consistent messaging |
| `scripts/test-map-resilience.mjs` | **Added** node checks for capability helpers + geo sanity | Automated coverage without new framework |
| `package.json` | `test:map` script | Run resilience checks |
| `MAP_*.md` | Diagnostic, changelog, geo audit, test results | Required documentation |

## Compatibility

- Three.js 0.170 WebGL1/WebGL2 via standard `WebGLRenderer` (no forced downgrade).
- 2D path does not require WebGL.
- Existing period-terrarium diorama behavior preserved on capable GPUs.

## Rollback

```bash
git checkout main
# or revert this branch's commits
git revert <commit-range>
```

To disable only the fallback wiring while keeping period maps, revert files listed above on this branch and redeploy the previous period PR commit.
