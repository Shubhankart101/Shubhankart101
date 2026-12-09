import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { sound } from './sound.js'
import { buildSceneUrl, detectQualityTier, persistScenePrefs, readScenePrefs, restoreScenePrefs } from './scenePrefs.js'

describe('scene preferences', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
    sound.setMuted(false)
    sound.setEnvironment({ timeMode: 'auto', weather: 'auto' })
  })

  afterEach(() => {
    window.history.replaceState({}, '', '/')
    window.localStorage.clear()
    window.sessionStorage.clear()
    sound.setMuted(false)
    sound.setEnvironment({ timeMode: 'auto', weather: 'auto' })
  })

  it('saves environment and mute choices and restores them on the next visit', () => {
    const stop = persistScenePrefs()
    sound.setEnvironment({ timeMode: 'night', weather: 'storm' })
    sound.setMuted(true)
    stop()
    expect(readScenePrefs()).toMatchObject({ timeMode: 'night', weatherMode: 'storm', muted: true, audioOff: false })

    sound.setMuted(false)
    sound.setEnvironment({ timeMode: 'auto', weather: 'auto' })
    restoreScenePrefs()
    expect(sound.getEnvironment()).toMatchObject({ timeMode: 'night', weatherMode: 'storm' })
    expect(sound.isMuted()).toBe(true)
  })

  it('remembers an explicit audio opt-out and ignores corrupt storage', () => {
    window.sessionStorage.setItem('desk-ambience-off', '1')
    const stop = persistScenePrefs()
    sound.setEnvironment({ timeMode: 'dusk' })
    stop()
    expect(readScenePrefs().audioOff).toBe(true)

    window.localStorage.setItem('desk-scene-prefs', '{not json')
    expect(readScenePrefs()).toEqual({})
  })

  it('builds shareable links from the live environment', () => {
    sound.setEnvironment({ timeMode: 'dusk', weather: 'snow' })
    const link = new URL(buildSceneUrl({ classic: true, app: 'monitor' }))
    expect(link.searchParams.get('classic')).toBe('1')
    expect(link.searchParams.get('time')).toBe('dusk')
    expect(link.searchParams.get('weather')).toBe('snow')
    expect(link.searchParams.get('app')).toBe('monitor')
    expect(new URL(buildSceneUrl()).searchParams.has('classic')).toBe(false)
    expect(link.searchParams.has('city')).toBe(false)
  })

  it('opens the Moscow office from ?city=moscow and keeps it in shared links', () => {
    window.history.replaceState({}, '', '/?city=moscow')
    restoreScenePrefs()
    try {
      expect(sound.getCity()).toBe('moscow')
      expect(window.localStorage.getItem('desk-city')).toBe('moscow')
      expect(new URL(buildSceneUrl()).searchParams.get('city')).toBe('moscow')
    } finally {
      sound.setCity('nyc')
    }
    expect(new URL(buildSceneUrl()).searchParams.has('city')).toBe(false)
  })

  it('lets ?quality override and remember the graphics tier', () => {
    expect(detectQualityTier()).toBe('high')
    window.history.replaceState({}, '', '/?quality=low')
    expect(detectQualityTier()).toBe('low')
    window.history.replaceState({}, '', '/')
    expect(detectQualityTier()).toBe('low')
    window.history.replaceState({}, '', '/?quality=high')
    expect(detectQualityTier()).toBe('high')
  })
})
