import { describe, expect, it } from 'vitest'
import { cursorVisible, handheldSway, paperFeed, screenPage, steamWisp } from './motion.js'

describe('motion helpers', () => {
  it('blinks the cursor on a fixed cadence', () => {
    expect(cursorVisible(0)).toBe(true)
    expect(cursorVisible(0.5, 1)).toBe(false)
  })

  it('feeds paper only during the active share of each period', () => {
    expect(paperFeed(0)).toBe(0)
    expect(paperFeed(14 * 0.2)).toBeGreaterThan(0)
    expect(paperFeed(14 * 0.4)).toBe(0)
    expect(paperFeed(14 * 0.4 - 0.001)).toBeCloseTo(1, 2)
  })

  it('keeps handheld sway tiny and zero when disabled', () => {
    const out = { x: 1, y: 1 }
    handheldSway(3, false, out)
    expect(out).toEqual({ x: 0, y: 0 })
    handheldSway(3, true, out)
    expect(Math.abs(out.x)).toBeLessThan(0.006)
    expect(Math.abs(out.y)).toBeLessThan(0.006)
  })

  it('keeps steam wisps in range and cycles screen pages', () => {
    const out = {}
    for (let i = 0; i < 3; i += 1) {
      steamWisp(7.3, i, 3, out)
      expect(out.y).toBeGreaterThanOrEqual(0)
      expect(out.y).toBeLessThanOrEqual(1)
      expect(out.opacity).toBeGreaterThanOrEqual(0)
    }
    expect(screenPage(0)).toBe(0)
    expect(screenPage(13, 4, 6)).toBe(2)
    expect(screenPage(24, 4, 6)).toBe(0)
  })
})
