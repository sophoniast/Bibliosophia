import * as THREE from 'three'

function hslOf(color) {
  const hsl = { h: 0, s: 0, l: 0 }
  color.getHSL(hsl)
  return hsl
}

function fromHsl(h, s, l) {
  return new THREE.Color().setHSL(
    (h + 1) % 1,
    THREE.MathUtils.clamp(s, 0, 1),
    THREE.MathUtils.clamp(l, 0.04, 0.96),
  )
}

export function createTerrainPalette(palette, mode = 'night') {
  const bg = new THREE.Color(palette.bg)
  const text = new THREE.Color(palette.text)
  const accent = new THREE.Color(palette.accent)
  const night = mode === 'night'
  const accentHsl = hslOf(accent)
  const bgHsl = hslOf(bg)

  // Keep theme binding, but bias toward a lush Terrarium grass/water look.
  const grassHue = accentHsl.h * 0.18 + 0.30 * 0.82
  const sandHue = accentHsl.h * 0.4 + 0.11 * 0.6
  const waterHue = accentHsl.h * 0.12 + 0.55 * 0.88
  const softSky = fromHsl(bgHsl.h * 0.35 + 0.55 * 0.65, 0.12, night ? 0.18 : 0.86)

  return {
    night,
    bg,
    text,
    accent,
    sky: bg.clone().lerp(softSky, night ? 0.35 : 0.72),
    grass: [
      fromHsl(grassHue, 0.46 + accentHsl.s * 0.12, night ? 0.38 : 0.56),
      fromHsl(grassHue + 0.025, 0.42, night ? 0.34 : 0.5),
      fromHsl(grassHue - 0.03, 0.4, night ? 0.42 : 0.6),
    ],
    sand: [
      fromHsl(sandHue, 0.3, night ? 0.44 : 0.72),
      fromHsl(sandHue + 0.02, 0.24, night ? 0.4 : 0.66),
      fromHsl(sandHue - 0.02, 0.34, night ? 0.48 : 0.76),
    ],
    alpine: [
      fromHsl(bgHsl.h, 0.1, night ? 0.34 : 0.6),
      fromHsl(accentHsl.h, 0.12, night ? 0.38 : 0.64),
    ],
    wetland: [
      fromHsl(grassHue - 0.04, 0.34, night ? 0.32 : 0.46),
      fromHsl(waterHue, 0.28, night ? 0.3 : 0.42),
    ],
    shore: fromHsl(sandHue, 0.22, night ? 0.5 : 0.74),
    stone: fromHsl(bgHsl.h, 0.08, night ? 0.3 : 0.52),
    strata: [
      fromHsl(sandHue, 0.22, night ? 0.28 : 0.48),
      fromHsl(sandHue + 0.03, 0.18, night ? 0.22 : 0.4),
      fromHsl(0.08, 0.2, night ? 0.16 : 0.3),
    ],
    water: fromHsl(waterHue, 0.34 + accentHsl.s * 0.1, night ? 0.28 : 0.52)
      .lerp(bg, night ? 0.18 : 0.05),
    waterFall: fromHsl(waterHue, 0.38, night ? 0.5 : 0.7),
    trunk: fromHsl(0.08, 0.34, night ? 0.22 : 0.3),
    canopy: [
      fromHsl(grassHue, 0.48, night ? 0.3 : 0.44),
      fromHsl(grassHue + 0.04, 0.44, night ? 0.34 : 0.5),
      fromHsl(grassHue - 0.05, 0.4, night ? 0.26 : 0.4),
    ],
    cloud: fromHsl(bgHsl.h, 0.03, night ? 0.82 : 0.97),
    hemiSky: fromHsl(bgHsl.h, 0.06, night ? 0.74 : 0.95),
    hemiGround: fromHsl(grassHue, 0.22, night ? 0.2 : 0.36),
    sun: fromHsl(accentHsl.h, 0.18, night ? 0.88 : 0.97),
  }
}

export function pickSwatch(list, unit) {
  return list[Math.floor(unit * list.length) % list.length]
}
