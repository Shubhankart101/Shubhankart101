const LAYERS = [
  { id: 'distant', minWidth: 0.014, maxWidth: 0.042, minHeight: 0.12, maxHeight: 0.36, gap: 0.003 },
  { id: 'middle', minWidth: 0.022, maxWidth: 0.062, minHeight: 0.16, maxHeight: 0.48, gap: 0.004 },
  { id: 'near', minWidth: 0.03, maxWidth: 0.085, minHeight: 0.14, maxHeight: 0.56, gap: 0.005 },
]

// Prewar towers step back near the top (1916 zoning law); returns the inset per side as a fraction of width.
export function setbackInset(building, depth) {
  if (building.setbacks >= 2 && depth < 0.1) return 0.28
  if (building.setbacks >= 1 && depth < 0.24) return 0.14
  return 0
}

// 1989 Manhattan, looking downtown from a Midtown office. `spire` is antenna/crown height above the roof
// and `beacon` the x offset of the aviation light that OfficeLife pulses on top.
const LANDMARKS = [
  { type: 'woolworth', x: 0.05, layer: 0, height: 0.5, width: 0.03, spire: 0.08 },
  { type: 'wtc', x: 0.16, layer: 1, height: 0.72, width: 0.05, spire: 0.15, beacon: -0.015 },
  { type: 'ge-building', x: 0.29, layer: 2, height: 0.6, width: 0.05, spire: 0 },
  { type: 'empire-state', x: 0.42, layer: 1, height: 0.68, width: 0.056, spire: 0.19, beacon: 0 },
  { type: 'chrysler', x: 0.56, layer: 1, height: 0.62, width: 0.026, spire: 0.2, beacon: 0 },
  { type: 'pan-am', x: 0.67, layer: 0, height: 0.56, width: 0.075, spire: 0 },
  { type: 'citicorp', x: 0.77, layer: 1, height: 0.6, width: 0.036, spire: 0.07 },
  { type: 'att', x: 0.9, layer: 2, height: 0.64, width: 0.044, spire: 0.06 },
]

function seededRandom(seed) {
  let state = Math.trunc(Math.abs(Number(seed)) || 1) % 2147483647
  if (state === 0) state = 1
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

export function generateSkylineLayout({ seed = 1989 } = {}) {
  const random = seededRandom(seed)
  const layers = LAYERS.map((settings, layerIndex) => {
    const buildings = []
    let x = -0.025
    while (x < 1.025) {
      const width = settings.minWidth + random() * (settings.maxWidth - settings.minWidth)
      const rawHeight = settings.minHeight + random() * (settings.maxHeight - settings.minHeight)
      // Keep nearer blocks low in front of a landmark so its silhouette stays readable.
      const blocking = LANDMARKS.filter((item) => item.layer < layerIndex && x < item.x + item.width && x + width > item.x - item.width)
      const height = blocking.length ? Math.min(rawHeight, ...blocking.map((item) => Math.max(settings.minHeight, item.height * 0.42))) : rawHeight
      const style = ['brick', 'limestone', 'glass', 'brick', 'granite'][Math.floor(random() * 5)]
      const setbacks = style === 'glass' || height < 0.26 ? 0 : Math.floor(random() * 3)
      const building = { x, width, height, layer: layerIndex, style, setbacks }
      const windowRows = Math.max(2, Math.floor(height * 23))
      const windowCols = Math.max(2, Math.floor(width * 155))
      const windows = []
      for (let row = 0; row < windowRows; row += 1) {
        const depth = (row + 1) / (windowRows + 1)
        const inset = setbackInset(building, depth)
        for (let col = 0; col < windowCols; col += 1) {
          const u = (col + 1) / (windowCols + 1)
          const chance = random()
          const cool = random() > 0.3
          const flicker = random() < 0.025
          if (u < inset + 0.05 || u > 1 - inset - 0.05) continue
          windows.push({ x: x + width * u, y: 1 - height + height * depth, chance, cool, flicker })
        }
      }
      buildings.push({
        ...building,
        facade: Math.floor(random() * 4),
        crown: style === 'glass' ? 'mech' : style === 'limestone' ? (random() < 0.5 ? 'deco' : 'pyramid') : 'cornice',
        waterTank: layerIndex > 0 && style === 'brick' && random() < 0.6,
        mast: layerIndex > 0 && random() < 0.12,
        fireEscape: layerIndex === 2 && style === 'brick' && random() < 0.7,
        windows,
      })
      x += width + settings.gap + random() * settings.gap * 1.8
    }
    return { id: settings.id, buildings }
  })

  return {
    layers,
    landmarks: LANDMARKS.map((landmark) => ({ ...landmark })),
  }
}

export function selectSkylineFlickerWindows(layout, limit = 12) {
  const candidates = layout.layers.flatMap((layer) => layer.buildings
    .flatMap((building) => building.windows
      .filter((window) => window.flicker && window.chance < 0.72)
      .map((window) => ({ ...window, layer: building.layer }))))
  const count = Math.max(0, Math.floor(limit))
  if (candidates.length <= count) return candidates
  return Array.from({ length: count }, (_, index) => candidates[Math.floor((index + 0.5) * candidates.length / count)])
}

// World-space aviation beacons for the skyline window (9 x 2.6 plane, top edge at y 3.02).
export function skylineBeacons(layout) {
  return layout.landmarks
    .filter((landmark) => landmark.beacon !== undefined)
    .map((landmark, index) => [(landmark.x + landmark.beacon - 0.5) * 9, 3.02 - (1 - landmark.height - landmark.spire) * 2.6, -3.592, index * 1.2])
}
