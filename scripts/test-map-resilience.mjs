/**
 * Focused node tests for map resilience helpers (no browser WebGL required).
 * Run: node scripts/test-map-resilience.mjs
 */

import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

let passed = 0
function ok(label) {
  passed += 1
  console.log(`PASS  ${label}`)
}

// --- Pure module tests via dynamic import of source ---
const capabilityUrl = pathToFileURL(path.join(root, 'src/lib/webglCapability.js')).href
const {
  chooseMapQuality,
  pixelRatioForQuality,
  rendererOptionsForQuality,
  detectWebGLSupport,
  isConstrainedDevice,
} = await import(capabilityUrl)

assert.equal(chooseMapQuality({ ok: false }), 'none')
ok('chooseMapQuality returns none when WebGL unavailable')

assert.equal(chooseMapQuality({ ok: true, quality: 'full' }), 'full')
ok('chooseMapQuality returns full for capable devices')

assert.equal(chooseMapQuality({ ok: true, quality: 'optimized' }), 'optimized')
ok('chooseMapQuality returns optimized for constrained devices')

assert.equal(pixelRatioForQuality('optimized'), 1)
ok('optimized pixel ratio caps at 1')

assert.ok(pixelRatioForQuality('full') >= 1)
ok('full pixel ratio is at least 1')

const fullOpts = rendererOptionsForQuality('full')
assert.equal(fullOpts.failIfMajorPerformanceCaveat, false)
assert.equal(fullOpts.antialias, true)
ok('full renderer options keep antialias and soft failure flag')

const optimizedOpts = rendererOptionsForQuality('optimized')
assert.equal(optimizedOpts.antialias, false)
assert.equal(optimizedOpts.powerPreference, 'low-power')
ok('optimized renderer options reduce cost')

const support = detectWebGLSupport()
assert.equal(support.ok, false)
assert.equal(support.reason, 'no-document')
ok('detectWebGLSupport fails closed without a document')

assert.equal(typeof isConstrainedDevice(), 'boolean')
ok('isConstrainedDevice is safe in node')

// --- Geographic period bounds sanity ---
const periodsUrl = pathToFileURL(path.join(root, 'src/data/historicalPeriods.js')).href
const { HISTORICAL_PERIODS, boundsForJourney, getPeriodForJourney } = await import(periodsUrl)

for (const [id, period] of Object.entries(HISTORICAL_PERIODS)) {
  const { west, east, south, north } = period.bounds
  assert.ok(west < east, `${id} west < east`)
  assert.ok(south < north, `${id} south < north`)
  assert.ok(west >= -180 && east <= 180, `${id} longitude range`)
  assert.ok(south >= -90 && north <= 90, `${id} latitude range`)
}
ok('all historical period bounds are geographically ordered')

const abramPeriod = getPeriodForJourney('abram')
assert.ok(abramPeriod)
const abramBounds = boundsForJourney(abramPeriod, { id: 'abram' })
assert.ok(abramBounds.west < abramBounds.east)
ok('Abram journey resolves a period crop')

// --- Projection order: lat/lon vs lon/lat ---
const projectionUrl = pathToFileURL(path.join(root, 'src/lib/mapProjection.js')).href
const { projectPoint, ATLAS_BOUNDS, ATLAS_SIZE } = await import(projectionUrl)
const jerusalem = projectPoint(31.7683, 35.2137, ATLAS_SIZE.width, ATLAS_SIZE.height, ATLAS_BOUNDS)
const [jx, jy] = jerusalem
assert.ok(Number.isFinite(jx) && Number.isFinite(jy), 'Jerusalem projects to finite coords')
assert.ok(jx > 0 && jx < ATLAS_SIZE.width, 'Jerusalem x in atlas')
assert.ok(jy > 0 && jy < ATLAS_SIZE.height, 'Jerusalem y in atlas')
ok('Jerusalem lat/lon project inside atlas bounds')

// Confirm reversed order would land elsewhere (lon-as-lat sanity)
const reversed = projectPoint(35.2137, 31.7683, ATLAS_SIZE.width, ATLAS_SIZE.height, ATLAS_BOUNDS)
assert.ok(Math.abs(reversed[0] - jx) > 1 || Math.abs(reversed[1] - jy) > 1)
ok('lat/lon order is distinct from reversed coordinates')

// --- Journey seed coordinates sample ---
const journeysUrl = pathToFileURL(path.join(root, 'src/data/journeys.js')).href
const { JOURNEYS: list } = await import(journeysUrl)
assert.ok(Array.isArray(list) && list.length > 0, 'journeys export is a non-empty array')

let checked = 0
for (const journey of list) {
  for (const point of journey.points || []) {
    assert.ok(Number.isFinite(point.lat) && Number.isFinite(point.lon), `${journey.id} point finite`)
    assert.ok(point.lat >= -90 && point.lat <= 90, `${journey.id} lat range`)
    assert.ok(point.lon >= -180 && point.lon <= 180, `${journey.id} lon range`)
    checked += 1
  }
}
assert.ok(checked > 20, 'checked a meaningful number of waypoints')
ok(`validated ${checked} journey waypoint coordinates`)

console.log(`\n${passed} checks passed`)
