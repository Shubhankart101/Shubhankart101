import { describe, expect, it } from 'vitest'
import { generateSkylineLayout, selectSkylineFlickerWindows, setbackInset, skylineBeacons } from './skyline.js'

describe('generateSkylineLayout', () => {
  it('creates three deterministic depth layers and 1989 Manhattan landmarks', () => {
    const first = generateSkylineLayout({ seed: 1989 })
    const second = generateSkylineLayout({ seed: 1989 })
    expect(first).toEqual(second)
    expect(first.layers).toHaveLength(3)
    expect(first.layers.map(({ id }) => id)).toEqual(['distant', 'middle', 'near'])
    expect(first.landmarks.map(({ type }) => type)).toEqual(expect.arrayContaining(['wtc', 'empire-state', 'chrysler', 'citicorp', 'pan-am', 'att']))
  })

  it('varies building proportions while keeping geometry and window coordinates bounded', () => {
    const layout = generateSkylineLayout()
    const buildings = layout.layers.flatMap(({ buildings: items }) => items)
    expect(new Set(buildings.map(({ width }) => width)).size).toBeGreaterThan(10)
    expect(new Set(buildings.map(({ height }) => height)).size).toBeGreaterThan(10)
    expect(buildings.every(({ width, height, x }) => width > 0 && width < 0.1 && height > 0.1 && height < 0.6 && x >= -0.03 && x <= 1.1)).toBe(true)
    expect(buildings.every(({ windows }) => windows.every(({ x, y, chance }) => x >= -0.03 && x <= 1.12 && y >= 0 && y <= 1 && chance >= 0 && chance <= 1))).toBe(true)
  })

  it('keeps windows inside setback tiers and nearer blocks below the landmarks they overlap', () => {
    const layout = generateSkylineLayout()
    const buildings = layout.layers.flatMap(({ buildings: items }) => items)
    const stepped = buildings.filter(({ setbacks }) => setbacks > 0)
    expect(stepped.length).toBeGreaterThan(3)
    for (const building of stepped) {
      for (const win of building.windows) {
        const inset = setbackInset(building, (win.y - (1 - building.height)) / building.height)
        const u = (win.x - building.x) / building.width
        expect(u).toBeGreaterThanOrEqual(inset)
        expect(u).toBeLessThanOrEqual(1 - inset)
      }
    }
    for (const landmark of layout.landmarks) {
      const blockers = buildings.filter((b) => b.layer > landmark.layer && b.x < landmark.x + landmark.width && b.x + b.width > landmark.x - landmark.width)
      expect(blockers.every((b) => b.height <= Math.max(0.16, landmark.height * 0.42) + 1e-9)).toBe(true)
    }
  })

  it('places aviation beacons on the antenna tips of the tallest landmarks', () => {
    const beacons = skylineBeacons(generateSkylineLayout())
    expect(beacons).toHaveLength(3)
    const [wtc] = beacons
    expect(wtc[0]).toBeCloseTo((0.145 - 0.5) * 9)
    expect(wtc[1]).toBeCloseTo(3.02 - (1 - 0.87) * 2.6)
  })

  it('selects a bounded, reproducible set of flickering windows', () => {
    const layout = generateSkylineLayout({ seed: 73 })
    const flickers = selectSkylineFlickerWindows(layout, 8)
    expect(flickers).toHaveLength(8)
    expect(flickers).toEqual(selectSkylineFlickerWindows(generateSkylineLayout({ seed: 73 }), 8))
    expect(selectSkylineFlickerWindows(layout, 0)).toEqual([])
  })
})
