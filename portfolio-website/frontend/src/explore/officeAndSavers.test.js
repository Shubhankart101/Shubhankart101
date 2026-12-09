import { describe, expect, it } from 'vitest'
import { crowdGain, getOfficeActivity, hourForEnvironment } from './officeActivity.js'
import { SAVER_MODES, SCREENSAVERS, resolveScreensaver } from './screensaverModes.js'
import { SOVIET_PLAYLIST, nextBootTrack, trackAfter } from './sound.js'

function fakeContext() {
  const gradient = { addColorStop() {} }
  const target = {
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
    measureText: () => ({ width: 10 }),
  }
  return new Proxy(target, {
    get: (obj, key) => (key in obj ? obj[key] : () => {}),
    set: () => true,
  })
}

describe('office activity', () => {
  it('is full from 9 to 5, ramps in the morning and empties out in the evening and at night', () => {
    expect(getOfficeActivity(10)).toBeGreaterThan(0.95)
    expect(getOfficeActivity(15.5)).toBe(1)
    expect(getOfficeActivity(7)).toBeLessThan(getOfficeActivity(8.5))
    expect(getOfficeActivity(8.5)).toBeLessThan(1)
    expect(getOfficeActivity(18.5)).toBeLessThan(0.5)
    expect(getOfficeActivity(23)).toBeLessThan(0.1)
    expect(getOfficeActivity(3)).toBeLessThan(0.1)
  })

  it('scales crowd layers with headcount and leaves other layers alone', () => {
    expect(crowdGain('murmur', 1)).toBe(1)
    expect(crowdGain('murmur', 0.03)).toBeLessThan(0.1)
    expect(crowdGain('keyboards', 0.5)).toBeGreaterThan(crowdGain('keyboards', 0.1))
    expect(crowdGain('hvac', 0.03)).toBe(1)
  })

  it('maps manual time presets to a representative hour', () => {
    expect(getOfficeActivity(hourForEnvironment('day', 'day'))).toBeGreaterThan(0.8)
    expect(getOfficeActivity(hourForEnvironment('night', 'night'))).toBeLessThan(0.1)
    expect(hourForEnvironment('auto', 'day', new Date(2026, 0, 1, 14, 30))).toBe(14.5)
  })
})

describe('soviet screensavers', () => {
  it('offers five choices, each of which paints without errors', () => {
    expect(SCREENSAVERS).toHaveLength(5)
    const modes = SCREENSAVERS.filter((item) => item.id !== 'cosmos')
    expect(modes.map((item) => item.id).sort()).toEqual(Object.keys(SAVER_MODES).sort())
    modes.forEach((item) => {
      const mode = SAVER_MODES[item.id]
      const state = mode.init(640, 437)
      for (let t = 0; t < 14; t += 1.7) expect(() => mode.draw(fakeContext(), 640, 437, t, state)).not.toThrow()
    })
  })

  it('resolves shuffle to one of the five and falls back to cosmos', () => {
    const ids = SCREENSAVERS.map((item) => item.id)
    expect(ids).toContain(resolveScreensaver('shuffle', () => 0.99))
    expect(resolveScreensaver('shuffle', () => 0)).toBe(ids[0])
    expect(resolveScreensaver('nope')).toBe('cosmos')
    expect(resolveScreensaver('radar')).toBe('radar')
  })
})

describe('boot playlist', () => {
  it('starts with Kalinka, rotates, and gives the log-on a different tune', () => {
    const first = nextBootTrack()
    expect(first).toBe(SOVIET_PLAYLIST[0])
    expect(trackAfter(first)).not.toBe(first)
    expect(nextBootTrack()).toBe(SOVIET_PLAYLIST[1 % SOVIET_PLAYLIST.length])
  })
})
