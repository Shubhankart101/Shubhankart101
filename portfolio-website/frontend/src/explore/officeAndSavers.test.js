import { describe, expect, it } from 'vitest'
import { crowdGain, getOfficeActivity, hourForEnvironment } from './officeActivity.js'
import { SAVER_DELAYS, SAVER_MODES, SCREENSAVERS, getSaverDelay, resolveScreensaver, setSaverDelay } from './screensaverModes.js'
import { BOOT_PLAYLIST, LOGIN_TRACK, ambientSource, cueSource, getSceneLayerWeight, nextBootTrack, playSaverPlaylist, sovietRadio } from './sound.js'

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

  it('remembers the idle delay chosen on the Mac and rejects unknown values', () => {
    window.localStorage.removeItem('desk-screensaver-delay')
    expect(getSaverDelay()).toBe(60000)
    setSaverDelay(0)
    expect(getSaverDelay()).toBe(0)
    window.localStorage.setItem('desk-screensaver-delay', '1234')
    expect(getSaverDelay()).toBe(60000)
    expect(SAVER_DELAYS.map((item) => item.ms)).toContain(300000)
    window.localStorage.removeItem('desk-screensaver-delay')
  })
})

describe('boot playlist', () => {
  it('rotates every boot song (never the anthem) and remembers its place across visits', () => {
    const seen = BOOT_PLAYLIST.map(() => nextBootTrack())
    expect(new Set(seen).size).toBe(BOOT_PLAYLIST.length)
    expect(seen).not.toContain(LOGIN_TRACK)
    expect(BOOT_PLAYLIST.map((t) => t.src)).not.toContain(LOGIN_TRACK.src)
    const stored = Number(window.localStorage.getItem('boot-playlist-cursor'))
    expect(nextBootTrack()).toBe(BOOT_PLAYLIST[stored])
  })
})

describe('moscow office', () => {
  it('swaps the New York loops for Soviet ministry recordings only in Moscow', () => {
    expect(ambientSource('keyboards', 'nyc')).not.toMatch(/moscow-/)
    expect(ambientSource('keyboards', 'moscow')).toBe('/audio/moscow-typewriters.mp3')
    expect(ambientSource('printer', 'moscow')).toBe('/audio/moscow-teletype.mp3')
    expect(ambientSource('elevator', 'moscow')).toBe('/audio/moscow-chimes.mp3')
    expect(cueSource('bell', 'moscow')).toBe('/audio/moscow-phone.mp3')
    expect(cueSource('bell', 'nyc')).not.toMatch(/moscow-/)
  })

  it('keeps the Kremlin chimes audible and the tram quiet at night', () => {
    expect(getSceneLayerWeight('elevator', 'night', 'clear', 'moscow')).toBeGreaterThan(getSceneLayerWeight('elevator', 'night', 'clear', 'nyc'))
    expect(getSceneLayerWeight('siren', 'night', 'clear', 'moscow')).toBeLessThan(getSceneLayerWeight('siren', 'day', 'clear', 'moscow'))
  })

  it('radio plays only the uploaded songs, wraps when tuning and remembers a clamped volume', () => {
    const created = []
    const original = window.Audio
    window.Audio = class {
      constructor(src) { this.src = src; this.volume = 1; created.push(this) }
      addEventListener() {}
      removeAttribute() {}
      load() {}
      play() { return Promise.resolve() }
      pause() {}
    }
    try {
      sovietRadio.stop()
      const start = sovietRadio.getState().index
      sovietRadio.tune(-1)
      expect(sovietRadio.getState().index).toBe((start - 1 + BOOT_PLAYLIST.length) % BOOT_PLAYLIST.length)
      for (let i = 0; i < BOOT_PLAYLIST.length; i += 1) sovietRadio.tune(1)
      expect(created.map((el) => el.src)).not.toContain(LOGIN_TRACK.src)
      sovietRadio.setVolume(1.7)
      expect(sovietRadio.getState().volume).toBe(1)
      sovietRadio.setVolume(0.25)
      expect(created.at(-1).volume).toBe(0.25)
      expect(window.localStorage.getItem('desk-radio-volume')).toBe('0.25')

      sovietRadio.play()
      expect(sovietRadio.getState().playing).toBe(true)
      const before = created.length
      playSaverPlaylist()()
      expect(created.length).toBe(before)
    } finally {
      sovietRadio.stop()
      window.Audio = original
    }
  })
})
