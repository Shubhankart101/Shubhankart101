import { useEffect, useState, useSyncExternalStore } from 'react'
import { sound } from './sound.js'
import { TIME_MODES, WEATHER_MODES } from './secrets.js'

const STORAGE_KEY = 'desk-scene-prefs'
const QUALITY_KEY = 'desk-quality'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function readStore(key) {
  try { return window.localStorage?.getItem(key) } catch { return null }
}

function writeStore(key, value) {
  try { window.localStorage?.setItem(key, value) } catch { /* storage may be blocked */ }
}

function readAudioOptOut() {
  try { return window.sessionStorage?.getItem('desk-ambience-off') === '1' } catch { return false }
}

export function readScenePrefs() {
  const raw = readStore(STORAGE_KEY)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    const prefs = {}
    if (TIME_MODES.includes(parsed.timeMode)) prefs.timeMode = parsed.timeMode
    if (WEATHER_MODES.includes(parsed.weatherMode)) prefs.weatherMode = parsed.weatherMode
    if (typeof parsed.muted === 'boolean') prefs.muted = parsed.muted
    if (typeof parsed.audioOff === 'boolean') prefs.audioOff = parsed.audioOff
    return prefs
  } catch {
    return {}
  }
}

// Applies the visitor's last scene choices once at startup so Legacy and 3D open in the same state.
// Explicit ?time= / ?weather= links still win because both views apply them after this runs.
export function restoreScenePrefs() {
  if (typeof window === 'undefined') return
  const prefs = readScenePrefs()
  if (prefs.timeMode || prefs.weatherMode) {
    sound.setEnvironment?.({ timeMode: prefs.timeMode, weather: prefs.weatherMode })
  }
  if (prefs.muted) sound.setMuted?.(true)
  try {
    if (prefs.audioOff) window.sessionStorage?.setItem('desk-ambience-off', '1')
  } catch { /* ignore */ }
  try {
    const city = new URLSearchParams(window.location.search).get('city')?.toLowerCase()
    if (city === 'moscow' || city === 'nyc') sound.setCity?.(city)
  } catch { /* ignore */ }
}

// The office city (New York or Moscow) lives in sound.js, which swaps the ambience with it.
export function useCity() {
  return useSyncExternalStore(sound.subscribeEnvironment, sound.getCity, () => 'nyc')
}

export function persistScenePrefs() {
  if (typeof window === 'undefined') return () => {}
  const save = () => {
    const env = sound.getEnvironment()
    writeStore(STORAGE_KEY, JSON.stringify({
      timeMode: env.timeMode,
      weatherMode: env.weatherMode,
      muted: sound.isMuted(),
      audioOff: readAudioOptOut(),
    }))
  }
  const unsubscribers = [
    sound.subscribeEnvironment(save),
    sound.subscribeAmbience(save),
    sound.subscribe(save),
  ]
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
}

export function buildSceneUrl({ classic = false, app } = {}) {
  const url = new URL(window.location.href)
  const env = sound.getEnvironment()
  url.hash = ''
  if (classic) url.searchParams.set('classic', '1')
  else url.searchParams.delete('classic')
  url.searchParams.set('time', env.timeMode)
  url.searchParams.set('weather', env.weatherMode)
  if (env.city === 'moscow') url.searchParams.set('city', 'moscow')
  else url.searchParams.delete('city')
  if (app) url.searchParams.set('app', app)
  return url.toString()
}

export async function copySceneLink(options) {
  const link = buildSceneUrl(options)
  try {
    await navigator.clipboard.writeText(link)
    return { ok: true, link }
  } catch {
    return { ok: false, link }
  }
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches)
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion)
  useEffect(() => {
    const query = window.matchMedia?.(REDUCED_MOTION_QUERY)
    if (!query?.addEventListener) return undefined
    const onChange = (event) => setReduced(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

// Skyline FX (parallax drift, window flicker, traffic) is a visitor toggle that Low FX always overrides.
const SKYLINE_FX_KEY = 'desk-skyline-fx'
const skylineFx = { enabled: readStore(SKYLINE_FX_KEY) !== 'off', lowFx: false }
const skylineListeners = new Set()

export function isSkylineFxActive() {
  return skylineFx.enabled && !skylineFx.lowFx
}

function notifySkylineFx() {
  skylineListeners.forEach((listener) => listener())
}

export function setSkylineFxEnabled(enabled) {
  skylineFx.enabled = Boolean(enabled)
  writeStore(SKYLINE_FX_KEY, skylineFx.enabled ? 'on' : 'off')
  notifySkylineFx()
}

export function setSkylineLowFx(lowFx) {
  if (skylineFx.lowFx === Boolean(lowFx)) return
  skylineFx.lowFx = Boolean(lowFx)
  notifySkylineFx()
}

export function subscribeSkylineFx(listener) {
  skylineListeners.add(listener)
  return () => skylineListeners.delete(listener)
}

export function useSkylineFx() {
  return useSyncExternalStore(subscribeSkylineFx, isSkylineFxActive, () => false)
}

export function getSkylineFxEnabled() {
  return skylineFx.enabled
}

// ?quality=low|high overrides everything and is remembered; otherwise infer from the device.
export function detectQualityTier() {
  if (typeof window === 'undefined') return 'high'
  try {
    const requested = new URLSearchParams(window.location.search).get('quality')?.toLowerCase()
    if (requested === 'low' || requested === 'high') {
      writeStore(QUALITY_KEY, requested)
      return requested
    }
  } catch { /* ignore */ }
  const stored = readStore(QUALITY_KEY)
  if (stored === 'low' || stored === 'high') return stored
  const nav = window.navigator || {}
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)
  const weakDevice = (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) || (nav.deviceMemory && nav.deviceMemory <= 2)
  if (nav.connection?.saveData || weakDevice || (coarse && window.innerWidth <= 820)) return 'low'
  return 'high'
}
