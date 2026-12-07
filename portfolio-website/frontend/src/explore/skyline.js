const LAYERS = [
  { id: 'distant', minWidth: 0.014, maxWidth: 0.042, minHeight: 0.12, maxHeight: 0.36, gap: 0.003 },
  { id: 'middle', minWidth: 0.022, maxWidth: 0.062, minHeight: 0.16, maxHeight: 0.48, gap: 0.004 },
  { id: 'near', minWidth: 0.03, maxWidth: 0.085, minHeight: 0.14, maxHeight: 0.56, gap: 0.005 },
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
      const height = settings.minHeight + random() * (settings.maxHeight - settings.minHeight)
      const windowRows = Math.max(2, Math.floor(height * 23))
      const windowCols = Math.max(2, Math.floor(width * 155))
      const windows = []
      for (let row = 0; row < windowRows; row += 1) {
        for (let col = 0; col < windowCols; col += 1) {
          windows.push({
            x: x + width * ((col + 1) / (windowCols + 1)),
            y: 1 - height + height * ((row + 1) / (windowRows + 1)),
            chance: random(),
            cool: random() > 0.3,
            flicker: random() < 0.025,
          })
        }
      }
      buildings.push({
        x,
        width,
        height,
        layer: layerIndex,
        style: ['glass', 'concrete', 'stepped'][Math.floor(random() * 3)],
        facade: Math.floor(random() * 4),
        waterTank: layerIndex === 2 && random() < 0.075,
        mast: layerIndex > 0 && random() < 0.055,
        windows,
      })
      x += width + settings.gap + random() * settings.gap * 1.8
    }
    return { id: settings.id, buildings }
  })

  return {
    layers,
    landmarks: [
      { type: 'tower', x: 0.16, layer: 2, height: 0.83, width: 0.045 },
      { type: 'tower', x: 0.53, layer: 2, height: 0.7, width: 0.035 },
      { type: 'tower', x: 0.88, layer: 2, height: 0.76, width: 0.042 },
      { type: 'dome', x: 0.7, layer: 0, height: 0.18, width: 0.1 },
      { type: 'minaret', x: 0.34, layer: 1, height: 0.28, width: 0.024 },
      { type: 'india-gate', x: 0.94, layer: 0, height: 0.15, width: 0.07 },
    ],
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
