import { describe, expect, it } from 'vitest'
import { generateSkylineLayout, selectSkylineFlickerWindows } from './skyline.js'

describe('generateSkylineLayout', () => {
  it('creates three deterministic depth layers and Delhi-inspired landmark silhouettes', () => {
    const first = generateSkylineLayout({ seed: 1989 })
    const second = generateSkylineLayout({ seed: 1989 })
    expect(first).toEqual(second)
    expect(first.layers).toHaveLength(3)
    expect(first.layers.map(({ id }) => id)).toEqual(['distant', 'middle', 'near'])
    expect(first.landmarks.map(({ type }) => type)).toEqual(expect.arrayContaining(['tower', 'dome', 'minaret', 'india-gate']))
  })

  it('varies building proportions while keeping geometry and window coordinates bounded', () => {
    const layout = generateSkylineLayout()
    const buildings = layout.layers.flatMap(({ buildings: items }) => items)
    expect(new Set(buildings.map(({ width }) => width)).size).toBeGreaterThan(10)
    expect(new Set(buildings.map(({ height }) => height)).size).toBeGreaterThan(10)
    expect(buildings.every(({ width, height, x }) => width > 0 && width < 0.1 && height > 0.1 && height < 0.6 && x >= -0.03 && x <= 1.1)).toBe(true)
    expect(buildings.every(({ windows }) => windows.every(({ x, y, chance }) => x >= -0.03 && x <= 1.12 && y >= 0 && y <= 1 && chance >= 0 && chance <= 1))).toBe(true)
  })

  it('selects a bounded, reproducible set of flickering windows', () => {
    const layout = generateSkylineLayout({ seed: 73 })
    const flickers = selectSkylineFlickerWindows(layout, 8)
    expect(flickers).toHaveLength(8)
    expect(flickers).toEqual(selectSkylineFlickerWindows(generateSkylineLayout({ seed: 73 }), 8))
    expect(selectSkylineFlickerWindows(layout, 0)).toEqual([])
  })
})
