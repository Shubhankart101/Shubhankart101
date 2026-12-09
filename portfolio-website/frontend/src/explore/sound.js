import {
  DEFAULT_WEATHER_COORDS,
  fetchLiveWeather,
  resolveTimePeriod,
  resolveWeather,
  TIME_MODES,
  WEATHER_MODES,
} from './secrets.js'
import { crowdGain, getOfficeActivity, hourForEnvironment } from './officeActivity.js'

// Tiny sound kit: UI blips use lightweight Web Audio cues;
// office ambience, mainframe hum, rain & log-on tracks use real recorded CC0 audio assets.
let context = null
let muted = false
let ambientOn = false
let ambientMode = 'office' // 'office' | 'rain' | 'off'
let ambientVolume = 0.78
let ambientBlocked = false

let envTimeMode = 'auto'
let envTimePeriod = resolveTimePeriod('auto')
let envWeatherMode = 'auto'
let envLiveWeather = 'clear'
let envWeather = resolveWeather('auto', 'clear')
let envWeatherMeta = {
  temperatureC: null,
  windKmh: null,
  conditionLabel: 'Syncing Live',
  locationLabel: DEFAULT_WEATHER_COORDS.label,
  updatedAt: '',
  source: 'init',
}
let envWeatherCoords = { ...DEFAULT_WEATHER_COORDS }
let weatherTimer = 0
let timeSyncTimer = 0
let weatherStarted = false
let typingActiveUntil = 0
let lastActivityStep = -1

const ambientLayers = {
  hvac: true,
  mainframe: true,
  keyboards: true,
  printer: true,
  traffic: true,
  birds: true,
  crickets: true,
  wind: true,
  thunder: true,
  clock: true,
  cooler: true,
  siren: true,
  murmur: true,
  elevator: true,
}

const PREFS_KEY = 'desk-audio-prefs'
function loadAudioPrefs() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PREFS_KEY) || '{}')
    if (['office', 'rain', 'off'].includes(saved.mode)) ambientMode = saved.mode
    if (typeof saved.volume === 'number') ambientVolume = Math.max(0, Math.min(1, saved.volume))
    if (saved.layers && typeof saved.layers === 'object') {
      Object.keys(ambientLayers).forEach((key) => {
        if (typeof saved.layers[key] === 'boolean') ambientLayers[key] = saved.layers[key]
      })
    }
  } catch { /* storage unavailable or corrupt */ }
}
function saveAudioPrefs() {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ mode: ambientOn ? ambientMode : 'off', volume: ambientVolume, layers: ambientLayers }))
  } catch { /* storage unavailable */ }
}
if (typeof window !== 'undefined') loadAudioPrefs()

const TIME_LAYER_WEIGHTS = {
  // Typing and printing follow the live headcount (see officeActivity.js), so only HVAC and the mainframe vary by period.
  morning: { hvac: 0.72, mainframe: 0.4, keyboards: 0.62, printer: 0.44 },
  day: { hvac: 0.74, mainframe: 0.42, keyboards: 0.62, printer: 0.44 },
  dusk: { hvac: 0.62, mainframe: 0.5, keyboards: 0.62, printer: 0.44 },
  night: { hvac: 0.48, mainframe: 0.72, keyboards: 0.62, printer: 0.44 },
}

export function getCurrentOfficeActivity() {
  return getOfficeActivity(hourForEnvironment(envTimeMode, envTimePeriod))
}

const AMBIENT_TRACKS = {
  hvac: { src: '/audio/office-ambience.mp3', weight: 0.72, mode: 'office' },
  mainframe: { src: '/audio/office-mainframe.mp3', weight: 0.42, mode: 'office' },
  keyboards: { src: '/audio/office-floor.mp3', weight: 0.46, mode: 'office' },
  printer: { src: '/audio/office-printer.mp3', weight: 0.34, mode: 'office' },
  rain: { src: '/audio/rain-ambience.mp3', weight: 0.8, mode: 'rain' },
  // Outside-the-window scene beds, sourced from CC0 recordings (see public/audio/CREDITS.md).
  traffic: { src: '/audio/ambience-traffic.mp3', weight: 0.2, mode: 'scene' },
  birds: { src: '/audio/ambience-birds.mp3', weight: 0.3, mode: 'scene' },
  crickets: { src: '/audio/ambience-crickets.mp3', weight: 0.3, mode: 'scene' },
  wind: { src: '/audio/ambience-wind.mp3', weight: 0.35, mode: 'scene' },
  thunder: { src: '/audio/ambience-thunder.mp3', weight: 0.4, mode: 'scene' },
  clock: { src: '/audio/ambience-clock.mp3', weight: 0.12, mode: 'scene' },
  cooler: { src: '/audio/ambience-cooler.mp3', weight: 0.15, mode: 'scene' },
  // New York office life: distant emergency sirens, a low murmur of colleagues, an elevator chime.
  siren: { src: '/audio/ambience-siren.mp3', weight: 0.18, mode: 'scene' },
  murmur: { src: '/audio/ambience-murmur.mp3', weight: 0.22, mode: 'scene' },
  elevator: { src: '/audio/ambience-elevator.mp3', weight: 0.2, mode: 'scene' },
}

// Which outdoor bed plays for a given time of day and weather (office mode only).
export function getSceneLayerWeight(key, timePeriod, weather, city = 'nyc') {
  const wet = weather === 'rain' || weather === 'storm'
  if (city === 'moscow') {
    // Trams rattle past until the late evening; the Kremlin chimes ring through the window at any hour.
    if (key === 'siren') return timePeriod === 'night' ? 0.05 : wet ? 0.1 : 0.15
    if (key === 'elevator') return timePeriod === 'night' ? 0.3 : 0.22
  }
  switch (key) {
    case 'traffic': return timePeriod === 'night' ? 0.08 : wet ? 0.1 : timePeriod === 'dusk' ? 0.2 : 0.16
    case 'birds': return timePeriod === 'morning' && !wet && weather !== 'snow' ? 0.3 : 0
    case 'crickets': return timePeriod === 'night' && !wet && weather !== 'snow' ? 0.28 : 0
    case 'wind': return weather === 'snow' ? 0.4 : weather === 'storm' ? 0.3 : 0
    case 'thunder': return weather === 'storm' ? 0.4 : 0
    // The wall clock is easiest to hear in the quiet late hours; the water cooler burbles during the working day.
    case 'clock': return timePeriod === 'night' ? 0.22 : timePeriod === 'dusk' ? 0.14 : 0.08
    case 'cooler': return 0.16
    // The city never sleeps (sirens), but colleague chatter and elevator rides follow the working day.
    case 'siren': return timePeriod === 'night' ? 0.2 : timePeriod === 'dusk' ? 0.16 : 0.1
    // Murmur, elevator and cooler are scaled by the office headcount in computeLayerVolume.
    case 'murmur': return 0.26
    case 'elevator': return 0.2
    default: return 0
  }
}

const CUE_TRACKS = {
  typing: { src: '/audio/office-typing.mp3', weight: 0.85, maxMs: 2600 },
  printer: { src: '/audio/office-printer.mp3', weight: 0.82, maxMs: 3200 },
  bell: { src: '/audio/office-phone.mp3', weight: 0.8, maxMs: 2200 },
}

// The office can sit in New York or in a Soviet ministry in Moscow, across the river from the Kremlin.
export const CITIES = ['nyc', 'moscow']
const CITY_KEY = 'desk-city'
const MOSCOW_COORDS = { latitude: 55.7522, longitude: 37.6156, label: 'Moscow, RU' }
let envCity = (() => {
  try { return window.localStorage.getItem(CITY_KEY) === 'moscow' ? 'moscow' : 'nyc' } catch { return 'nyc' }
})()
if (envCity === 'moscow') envWeatherCoords = { ...MOSCOW_COORDS }

// In Moscow the floor swaps to real recordings of a Soviet-era office (see public/audio/CREDITS.md):
// typewriters instead of keyboards, a teleprinter instead of the laser printer, trams instead of sirens,
// a Russian-speaking corridor, an old Soviet wall clock, an Eastern Bloc phone bell and the Kremlin chimes.
const MOSCOW_AMBIENT = {
  keyboards: '/audio/moscow-typewriters.mp3',
  printer: '/audio/moscow-teletype.mp3',
  siren: '/audio/moscow-tram.mp3',
  murmur: '/audio/moscow-murmur.mp3',
  elevator: '/audio/moscow-chimes.mp3',
  clock: '/audio/moscow-clock.mp3',
}
const MOSCOW_CUES = {
  typing: '/audio/moscow-typewriters.mp3',
  printer: '/audio/moscow-teletype.mp3',
  bell: '/audio/moscow-phone.mp3',
}

export function ambientSource(key, city = envCity) {
  return (city === 'moscow' && MOSCOW_AMBIENT[key]) || AMBIENT_TRACKS[key]?.src
}

export function cueSource(kind, city = envCity) {
  return (city === 'moscow' && MOSCOW_CUES[kind]) || (CUE_TRACKS[kind] || CUE_TRACKS.typing).src
}

let ambientElements = null // Map<key, HTMLAudioElement>
let crossfadeTimer = 0
const targetVolumes = new Map()
let activeCue = null
let gestureHooksAttached = false
const listeners = new Set()
const ambientListeners = new Set()
const envListeners = new Set()

function notifyAmbience() {
  ambientListeners.forEach((listener) => listener(ambientOn))
}

function getEnvironmentSnapshot() {
  return {
    city: envCity,
    timeMode: envTimeMode,
    timePeriod: envTimePeriod,
    weatherMode: envWeatherMode,
    weather: envWeather,
    liveWeather: envLiveWeather,
    weatherMeta: { ...envWeatherMeta },
  }
}

function notifyEnvironment() {
  const snapshot = getEnvironmentSnapshot()
  envListeners.forEach((listener) => listener(snapshot))
}

async function performWeatherFetch(coords = envWeatherCoords) {
  const result = await fetchLiveWeather(coords)
  envLiveWeather = result.weather || 'clear'
  envWeatherMeta = {
    temperatureC: result.temperatureC,
    windKmh: result.windKmh,
    conditionLabel: result.conditionLabel,
    locationLabel: result.locationLabel || coords.label,
    updatedAt: result.updatedAt,
    source: result.source,
  }
  const prevResolved = envWeather
  envWeather = resolveWeather(envWeatherMode, envLiveWeather)
  if (prevResolved !== envWeather) {
    if (ambientElements) applyAmbientLayerGains({ smooth: true })
    else if (ambientOn && !muted && ambientMode !== 'off') syncAmbientAudio({ smooth: true })
  }
  notifyEnvironment()
  return getEnvironmentSnapshot()
}

function stopActiveCue() {
  if (!activeCue) return
  window.clearTimeout(activeCue.timer)
  try {
    activeCue.el.pause?.()
    activeCue.el.removeAttribute?.('src')
    activeCue.el.load?.()
  } catch {
    // Ignore cleanup errors
  }
  activeCue = null
}

function handleUserGestureResume() {
  if (context && !muted && context.state === 'suspended') {
    context.resume?.().catch(() => {})
  }
  if (!muted && ambientOn && ambientMode !== 'off') {
    if (ambientBlocked || !ambientElements) {
      ambientBlocked = false
      syncAmbientAudio()
      notifyAmbience()
    }
  }
}

function attachGestureHooks() {
  if (gestureHooksAttached || typeof window === 'undefined') return
  gestureHooksAttached = true
  window.addEventListener('pointerdown', handleUserGestureResume, { passive: true, capture: true })
  window.addEventListener('keydown', handleUserGestureResume, { passive: true, capture: true })
  window.addEventListener('touchstart', handleUserGestureResume, { passive: true, capture: true })
}

function audio() {
  if (muted || typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  attachGestureHooks()
  context ??= new AudioContextClass()
  if (context.state === 'suspended') context.resume?.().catch(() => {})
  return context
}

function tryPlayAudioElement(el) {
  if (!el || typeof el.play !== 'function') return
  try {
    const res = el.play()
    if (res && typeof res.then === 'function') {
      res
        .then(() => {
          if (ambientBlocked) {
            ambientBlocked = false
            notifyAmbience()
          }
        })
        .catch((err) => {
          if (err?.name === 'NotAllowedError') {
            ambientBlocked = true
            notifyAmbience()
          }
        })
    }
  } catch (err) {
    if (err?.name === 'NotAllowedError') {
      ambientBlocked = true
      notifyAmbience()
    }
  }
}

function stopCrossfade() {
  if (crossfadeTimer && typeof window !== 'undefined') {
    window.clearInterval(crossfadeTimer)
  }
  crossfadeTimer = 0
}

function stopAmbientNode() {
  stopCrossfade()
  targetVolumes.clear()
  if (!ambientElements) return
  ambientElements.forEach((el) => {
    try {
      el.pause?.()
      el.removeAttribute?.('src')
      el.load?.()
    } catch {
      // Ignore audio teardown errors
    }
  })
  ambientElements = null
}

function computeLayerVolume(key, spec) {
  if (muted || !ambientOn || ambientMode === 'off') return 0
  if (ambientMode === 'rain') {
    if (key !== 'rain') return 0
    const rainWeight = envWeather === 'storm' ? 0.94 : spec.weight
    return Math.max(0, Math.min(1, rainWeight * ambientVolume))
  }
  if (key === 'rain') {
    if (envWeather !== 'rain' && envWeather !== 'storm') return 0
    const rainMix = envWeather === 'storm' ? 0.78 : 0.52
    return Math.max(0, Math.min(1, rainMix * ambientVolume))
  }
  if (spec.mode === 'scene') {
    if (ambientMode !== 'office' || !ambientLayers[key]) return 0
    const crowd = envCity === 'moscow' && key === 'elevator' ? 1 : crowdGain(key, getCurrentOfficeActivity())
    return Math.max(0, Math.min(1, getSceneLayerWeight(key, envTimePeriod, envWeather, envCity) * crowd * ambientVolume))
  }
  if (!ambientLayers[key]) return 0
  const periodWeights = TIME_LAYER_WEIGHTS[envTimePeriod] || TIME_LAYER_WEIGHTS.day
  const weight = (periodWeights[key] ?? spec.weight) * crowdGain(key, getCurrentOfficeActivity())
  return Math.max(0, Math.min(1, weight * ambientVolume))
}

function applyAmbientLayerGains({ smooth = false } = {}) {
  if (!ambientElements) return
  if (!smooth || typeof window === 'undefined') {
    stopCrossfade()
    ambientElements.forEach((el, key) => {
      const spec = AMBIENT_TRACKS[key]
      if (!spec) return
      const nextVol = computeLayerVolume(key, spec)
      targetVolumes.set(key, nextVol)
      el.volume = nextVol
      if (nextVol > 0 && el.paused && !muted && ambientOn) {
        tryPlayAudioElement(el)
      } else if (nextVol === 0 && !el.paused) {
        try { el.pause?.() } catch { /* ignore */ }
      }
    })
    return
  }

  ambientElements.forEach((el, key) => {
    const spec = AMBIENT_TRACKS[key]
    if (!spec) return
    const nextVol = computeLayerVolume(key, spec)
    targetVolumes.set(key, nextVol)
    if (nextVol > 0 && el.paused && !muted && ambientOn) {
      el.volume = Math.min(Number(el.volume) || 0, nextVol)
      tryPlayAudioElement(el)
    }
  })

  if (crossfadeTimer) return
  crossfadeTimer = window.setInterval(() => {
    if (!ambientElements) {
      stopCrossfade()
      return
    }
    let pending = false
    ambientElements.forEach((el, key) => {
      const goal = targetVolumes.get(key) ?? 0
      const current = Number(el.volume) || 0
      const diff = goal - current
      if (Math.abs(diff) <= 0.03) {
        el.volume = goal
        if (goal === 0 && !el.paused) {
          try { el.pause?.() } catch { /* ignore */ }
        }
      } else {
        pending = true
        el.volume = Math.max(0, Math.min(1, current + Math.sign(diff) * Math.min(Math.abs(diff), 0.05)))
      }
    })
    if (!pending) stopCrossfade()
  }, 50)
}

function syncAmbientAudio({ smooth = false } = {}) {
  if (muted || !ambientOn || ambientMode === 'off') {
    stopAmbientNode()
    stopActiveCue()
    return
  }
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') return
  attachGestureHooks()

  if (!ambientElements) {
    ambientElements = new Map()
    Object.entries(AMBIENT_TRACKS).forEach(([key, spec]) => {
      const el = new window.Audio(ambientSource(key))
      el.loop = true
      el.preload = spec.mode === 'scene' ? 'none' : 'auto'
      el.volume = computeLayerVolume(key, spec)
      ambientElements.set(key, el)
    })
    // Warm the outdoor beds when the browser is idle so a weather change doesn't stall on the network.
    const warm = () => ambientElements?.forEach((el, key) => {
      if (AMBIENT_TRACKS[key]?.mode === 'scene') { el.preload = 'auto'; el.load?.() }
    })
    if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 8000 })
    else window.setTimeout(warm, 3000)
  }
  applyAmbientLayerGains({ smooth })
}

function playRecordedCue(kind) {
  if (kind === 'typing' && !muted) {
    typingActiveUntil = Math.max(typingActiveUntil, Date.now() + (CUE_TRACKS.typing?.maxMs ?? 2600))
  }
  if (muted || typeof window === 'undefined' || typeof window.Audio !== 'function') return
  const spec = CUE_TRACKS[kind] || CUE_TRACKS.typing
  stopActiveCue()
  const el = new window.Audio(cueSource(kind))
  el.volume = Math.max(0.25, Math.min(1, spec.weight * Math.max(0.55, ambientVolume)))
  const timer = window.setTimeout(() => stopActiveCue(), envCity === 'moscow' && kind === 'bell' ? 3600 : spec.maxMs)
  el.addEventListener?.('ended', () => {
    if (activeCue?.el === el) stopActiveCue()
  })
  activeCue = { el, timer }
  tryPlayAudioElement(el)
}

function tone(frequency, duration, { type = 'square', volume = 0.04, delay = 0 } = {}) {
  const ctx = audio()
  if (!ctx) return
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

function noiseBurst(duration, delay, volume = 0.05) {
  const ctx = audio()
  if (!ctx) return
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length)
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1800
  gain.gain.value = volume
  source.buffer = buffer
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start(ctx.currentTime + delay)
}

let track = null

function playTrack(src, { volume = 0.8, onEnd } = {}) {
  let ended = false
  let fallbackTimer = 0
  const finish = () => {
    window.clearTimeout(fallbackTimer)
    if (!ended) { ended = true; onEnd?.() }
  }
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') {
    fallbackTimer = window?.setTimeout?.(finish, 1500) ?? 0
    return () => { ended = true; window?.clearTimeout?.(fallbackTimer) }
  }
  track?.stop(0.3)
  const element = new window.Audio(src)
  element.volume = volume
  const fallback = () => {
    window.clearTimeout(fallbackTimer)
    fallbackTimer = window.setTimeout(finish, 1500)
  }
  const play = () => {
    window.clearTimeout(fallbackTimer)
    try {
      const promise = element.play()
      if (promise?.catch) promise.catch(fallback)
      else fallback()
    } catch { fallback() }
  }
  if (muted) fallback()
  else play()
  const unsubscribe = sound.subscribe((isMuted) => (isMuted ? element.pause() : play()))
  let fadeTimer = 0
  const current = {
    stop(fade = 0.8) {
      ended = true
      window.clearTimeout(fallbackTimer)
      unsubscribe()
      if (track === current) track = null
      window.clearInterval(fadeTimer)
      const steps = Math.max(1, Math.round(fade * 20))
      const drop = element.volume / steps
      let left = steps
      fadeTimer = window.setInterval(() => {
        left -= 1
        element.volume = Math.max(0, element.volume - drop)
        if (left <= 0) { window.clearInterval(fadeTimer); element.pause(); element.removeAttribute('src'); element.load?.() }
      }, 50)
    },
  }
  element.addEventListener('ended', () => { unsubscribe(); if (track === current) track = null; finish() })
  element.addEventListener('error', fallback)
  track = current
  return (fade) => current.stop(fade)
}

// Boot (and log-off) music rotates through these songs; credits live in public/audio/CREDITS.md.
export const BOOT_PLAYLIST = [
  { src: '/audio/kalinka.mp3', title: 'KALINKA.WAV', volume: 0.75 },
  { src: '/audio/song-red-cavalry.mp3', title: 'REDCAVALRY.WAV', volume: 0.8 },
  { src: '/audio/song-my-army.mp3', title: 'MYARMY.WAV', volume: 0.8 },
  { src: '/audio/song-lets-go.mp3', title: 'LETSGO.WAV', volume: 0.8 },
  { src: '/audio/song-red-army-strongest.mp3', title: 'REDARMY.WAV', volume: 0.8 },
  { src: '/audio/song-partisan.mp3', title: 'PARTISAN.WAV', volume: 0.8 },
  { src: '/audio/song-bella-ciao.mp3', title: 'BELLACIAO.WAV', volume: 0.8 },
]
// The State Anthem of the USSR is reserved for logging in; the desk opens when it ends.
export const LOGIN_TRACK = { src: '/audio/anthem.mp3', title: 'ANTHEM.WAV', volume: 0.8 }

// The rotation position persists, so every boot (and every return visit) plays the next song.
const BOOT_CURSOR_KEY = 'boot-playlist-cursor'
let bootCursor = (() => {
  try { return Number.parseInt(window.localStorage.getItem(BOOT_CURSOR_KEY), 10) || 0 } catch { return 0 }
})()
export function nextBootTrack() {
  const item = BOOT_PLAYLIST[bootCursor % BOOT_PLAYLIST.length]
  bootCursor = (bootCursor + 1) % BOOT_PLAYLIST.length
  try { window.localStorage.setItem(BOOT_CURSOR_KEY, String(bootCursor)) } catch { /* private mode */ }
  return item
}

// The Moscow desk radio: western music is banned, so it only broadcasts the boot songs (never the
// anthem) on its own audio element with a persisted volume, pausing while the site is muted.
const RADIO_VOLUME_KEY = 'desk-radio-volume'
let radioEl = null
let radioUnsubscribeMute = null
let radioTicker = 0
let radioState = {
  index: 0,
  playing: false,
  position: 0,
  duration: 0,
  volume: (() => {
    try {
      const saved = Number.parseFloat(window.localStorage.getItem(RADIO_VOLUME_KEY))
      return Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.6
    } catch { return 0.6 }
  })(),
}
const radioListeners = new Set()
function setRadioState(patch) {
  radioState = { ...radioState, ...patch }
  radioListeners.forEach((listener) => listener(radioState))
}
function radioLoad(index) {
  if (typeof window === 'undefined' || typeof window.Audio !== 'function') return null
  const item = BOOT_PLAYLIST[(index + BOOT_PLAYLIST.length) % BOOT_PLAYLIST.length]
  radioEl?.pause()
  const el = new window.Audio(item.src)
  el.volume = radioState.volume
  el.addEventListener('loadedmetadata', () => { if (el === radioEl) setRadioState({ duration: el.duration * 1000 || 0 }) })
  el.addEventListener('ended', () => { if (el === radioEl) sovietRadio.tune(1) })
  radioEl = el
  return el
}
function radioStartPlayback() {
  if (!radioEl || muted) return
  try {
    const promise = radioEl.play()
    if (promise?.catch) promise.catch(() => {})
  } catch { /* autoplay blocked */ }
}
export const sovietRadio = {
  tracks: BOOT_PLAYLIST,
  getState: () => radioState,
  subscribe(listener) {
    radioListeners.add(listener)
    return () => radioListeners.delete(listener)
  },
  play() {
    if (!radioEl) radioLoad(radioState.index)
    radioUnsubscribeMute ??= sound.subscribe((isMuted) => {
      if (isMuted) radioEl?.pause()
      else if (radioState.playing) radioStartPlayback()
    })
    if (typeof window !== 'undefined' && !radioTicker) {
      radioTicker = window.setInterval(() => {
        if (radioEl && radioState.playing) setRadioState({ position: (radioEl.currentTime || 0) * 1000 })
      }, 500)
    }
    setRadioState({ playing: true })
    radioStartPlayback()
  },
  pause() {
    radioEl?.pause()
    setRadioState({ playing: false })
  },
  toggle() {
    if (radioState.playing) sovietRadio.pause()
    else sovietRadio.play()
  },
  tune(delta = 1) {
    const index = (radioState.index + delta + BOOT_PLAYLIST.length) % BOOT_PLAYLIST.length
    setRadioState({ index, position: 0, duration: 0 })
    radioLoad(index)
    if (radioState.playing) radioStartPlayback()
  },
  setVolume(value) {
    const volume = Math.max(0, Math.min(1, Number(value) || 0))
    if (radioEl) radioEl.volume = volume
    setRadioState({ volume })
    try { window.localStorage.setItem(RADIO_VOLUME_KEY, String(volume)) } catch { /* private mode */ }
  },
  stop() {
    radioEl?.pause()
    if (radioEl) { radioEl.removeAttribute('src'); radioEl.load?.() }
    radioEl = null
    radioUnsubscribeMute?.()
    radioUnsubscribeMute = null
    if (radioTicker) window.clearInterval(radioTicker)
    radioTicker = 0
    setRadioState({ playing: false, position: 0 })
  },
}

// Plays the given playlist entry; the caller advances when it ends.
export const playPlaylistTrack = (item, onEnd) => playTrack(item.src, { volume: item.volume, onEnd })
export const playKalinka = (onEnd) => playPlaylistTrack(BOOT_PLAYLIST[0], onEnd)
export const playAnthem = (onEnd) => playPlaylistTrack(LOGIN_TRACK, onEnd)

// Screensaver radio: plays the boot songs back to back (never the anthem) until the returned stop() runs.
// While muted it waits for unmute instead of skipping ahead, and it gives up if every song fails to load.
export function playSaverPlaylist() {
  // The Moscow desk radio already plays the same songs; let it carry on rather than talking over it.
  if (radioState.playing) return () => {}
  let stopped = false
  let stopCurrent = () => {}
  let waitForUnmute = null
  let quickEnds = 0
  const playNext = () => {
    if (stopped) return
    if (muted) {
      waitForUnmute = sound.subscribe((isMuted) => {
        if (isMuted) return
        waitForUnmute?.()
        waitForUnmute = null
        playNext()
      })
      return
    }
    const startedAt = Date.now()
    stopCurrent = playPlaylistTrack(nextBootTrack(), () => {
      quickEnds = Date.now() - startedAt < 5000 ? quickEnds + 1 : 0
      if (quickEnds < BOOT_PLAYLIST.length) playNext()
    })
  }
  playNext()
  return (fade = 0.8) => {
    stopped = true
    waitForUnmute?.()
    stopCurrent(fade)
  }
}

export const sound = {
  isMuted: () => muted,
  unlock() {
    const ctx = audio()
    handleUserGestureResume()
    if (ambientOn && !ambientElements) syncAmbientAudio()
    notifyAmbience()
    return ctx
  },
  getAudioState() {
    if (muted) return 'muted'
    if (!ambientOn || ambientMode === 'off') return 'off'
    if (ambientBlocked) return 'suspended'
    return 'running'
  },
  setMuted(value) {
    muted = value
    if (context) {
      if (muted) context.suspend?.().catch?.(() => {})
      else if (context.state === 'suspended') context.resume?.().catch?.(() => {})
    }
    syncAmbientAudio()
    notifyAmbience()
    listeners.forEach((listener) => listener(muted))
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  isAmbienceOn: () => ambientOn,
  getAmbienceMode: () => (ambientOn ? ambientMode : 'off'),
  getAmbienceLayers: () => ({ ...ambientLayers }),
  getAmbienceVolume: () => ambientVolume,
  setAmbience(value) {
    ambientOn = Boolean(value)
    if (ambientOn && ambientMode === 'off') ambientMode = 'office'
    syncAmbientAudio()
    saveAudioPrefs()
    notifyAmbience()
  },
  setAmbienceMode(mode) {
    if (mode === 'off') {
      ambientOn = false
      ambientMode = 'off'
    } else {
      ambientMode = mode === 'rain' ? 'rain' : 'office'
      ambientOn = true
    }
    stopAmbientNode()
    ambientBlocked = false
    syncAmbientAudio()
    saveAudioPrefs()
    notifyAmbience()
  },
  setAmbienceLayer(layer, enabled) {
    if (Object.hasOwn(ambientLayers, layer)) {
      ambientLayers[layer] = Boolean(enabled)
      applyAmbientLayerGains()
      saveAudioPrefs()
      notifyAmbience()
    }
  },
  setAmbienceVolume(val) {
    const num = Number(val)
    if (!Number.isNaN(num)) {
      ambientVolume = Math.max(0, Math.min(1, num))
      applyAmbientLayerGains()
      saveAudioPrefs()
      notifyAmbience()
    }
  },
  triggerOfficeCue(kind = 'typing') {
    playRecordedCue(kind)
  },
  noteKeystroke(durationMs = 260) {
    if (!muted) typingActiveUntil = Math.max(typingActiveUntil, Date.now() + durationMs)
  },
  isTypingActive() {
    return !muted && Date.now() < typingActiveUntil
  },
  setEnvironment({ timeMode, timePeriod, weather } = {}) {
    if (timeMode !== undefined) {
      envTimeMode = TIME_MODES.includes(timeMode) ? timeMode : 'auto'
      envTimePeriod = resolveTimePeriod(envTimeMode)
    } else if (timePeriod !== undefined) {
      if (timePeriod === 'auto') {
        envTimeMode = 'auto'
        envTimePeriod = resolveTimePeriod('auto')
      } else {
        envTimePeriod = resolveTimePeriod(timePeriod)
        envTimeMode = envTimePeriod
      }
    }
    if (weather !== undefined && WEATHER_MODES.includes(weather)) {
      envWeatherMode = weather
      envWeather = resolveWeather(envWeatherMode, envLiveWeather)
    }
    if (ambientElements) applyAmbientLayerGains({ smooth: true })
    else if (ambientOn && !muted && ambientMode !== 'off') syncAmbientAudio({ smooth: true })
    notifyEnvironment()
    notifyAmbience()
    return getEnvironmentSnapshot()
  },
  getEnvironment() {
    return getEnvironmentSnapshot()
  },
  getCity: () => envCity,
  setCity(value) {
    const next = value === 'moscow' ? 'moscow' : 'nyc'
    if (next === envCity) return
    envCity = next
    try { window.localStorage.setItem(CITY_KEY, next) } catch { /* private mode */ }
    if (next !== 'moscow') sovietRadio.stop()
    // Rebuild the ambience with the other city's recordings and fetch that city's weather.
    stopActiveCue()
    stopAmbientNode()
    syncAmbientAudio({ smooth: true })
    envWeatherCoords = next === 'moscow' ? { ...MOSCOW_COORDS } : { ...DEFAULT_WEATHER_COORDS }
    if (weatherStarted) performWeatherFetch(envWeatherCoords)
    notifyEnvironment()
    notifyAmbience()
  },
  startLiveWeatherSync() {
    if (typeof window === 'undefined') return undefined
    if (!weatherStarted) {
      weatherStarted = true
      performWeatherFetch(envWeatherCoords)
      weatherTimer = window.setInterval(() => {
        performWeatherFetch(envWeatherCoords)
      }, 5 * 60 * 1000)
      timeSyncTimer = window.setInterval(() => {
        if (envTimeMode !== 'auto') return
        const nextPeriod = resolveTimePeriod('auto')
        const nextActivity = Math.round(getCurrentOfficeActivity() * 20)
        if (nextPeriod !== envTimePeriod || nextActivity !== lastActivityStep) {
          lastActivityStep = nextActivity
          envTimePeriod = nextPeriod
          if (ambientElements) applyAmbientLayerGains({ smooth: true })
          else if (ambientOn && !muted && ambientMode !== 'off') syncAmbientAudio({ smooth: true })
          notifyEnvironment()
        }
      }, 15 * 1000)
    }
    return () => {
      if (weatherTimer) window.clearInterval(weatherTimer)
      if (timeSyncTimer) window.clearInterval(timeSyncTimer)
      weatherTimer = 0
      timeSyncTimer = 0
      weatherStarted = false
    }
  },
  refreshLiveWeather() {
    return performWeatherFetch(envWeatherCoords)
  },
  useLocalBrowserWeather() {
    envWeatherMode = 'auto'
    envWeather = resolveWeather('auto', envLiveWeather)
    notifyEnvironment()
    if (typeof navigator === 'undefined' || !navigator.geolocation?.getCurrentPosition) {
      return performWeatherFetch(envWeatherCoords)
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          envWeatherCoords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            label: 'Your Location',
          }
          resolve(await performWeatherFetch(envWeatherCoords))
        },
        async () => {
          resolve(await performWeatherFetch(envWeatherCoords))
        },
        { timeout: 5000, maximumAge: 300000 },
      )
    })
  },
  getLayerVolumes() {
    return {
      hvac: computeLayerVolume('hvac', AMBIENT_TRACKS.hvac),
      mainframe: computeLayerVolume('mainframe', AMBIENT_TRACKS.mainframe),
      keyboards: computeLayerVolume('keyboards', AMBIENT_TRACKS.keyboards),
      printer: computeLayerVolume('printer', AMBIENT_TRACKS.printer),
      rain: computeLayerVolume('rain', AMBIENT_TRACKS.rain),
      traffic: computeLayerVolume('traffic', AMBIENT_TRACKS.traffic),
      birds: computeLayerVolume('birds', AMBIENT_TRACKS.birds),
      crickets: computeLayerVolume('crickets', AMBIENT_TRACKS.crickets),
      wind: computeLayerVolume('wind', AMBIENT_TRACKS.wind),
      thunder: computeLayerVolume('thunder', AMBIENT_TRACKS.thunder),
      siren: computeLayerVolume('siren', AMBIENT_TRACKS.siren),
      murmur: computeLayerVolume('murmur', AMBIENT_TRACKS.murmur),
      elevator: computeLayerVolume('elevator', AMBIENT_TRACKS.elevator),
    }
  },
  subscribeEnvironment(listener) {
    envListeners.add(listener)
    return () => envListeners.delete(listener)
  },
  subscribeAmbience(listener) {
    ambientListeners.add(listener)
    return () => ambientListeners.delete(listener)
  },
  startGame: () => {
    tone(523, 0.07, { volume: 0.035 })
    tone(659, 0.07, { delay: 0.07, volume: 0.035 })
    tone(784, 0.12, { delay: 0.14, volume: 0.04 })
  },
  paddle: () => tone(520, 0.035, { type: 'triangle', volume: 0.025 }),
  hover: () => tone(1320, 0.04, { volume: 0.015 }),
  click: () => tone(660, 0.06, { volume: 0.03 }),
  back: () => tone(440, 0.07, { volume: 0.03 }),
  blip: (frequency = 880) => tone(frequency, 0.05, { volume: 0.03 }),
  lamp: () => { noiseBurst(0.03, 0, 0.12); tone(180, 0.05, { type: 'triangle', volume: 0.05 }) },
  floppy() {
    tone(70, 1.1, { type: 'sawtooth', volume: 0.012 })
    for (let index = 0; index < 9; index += 1) noiseBurst(0.025, 0.12 + index * 0.09 + (index % 3) * 0.02, 0.09)
  },
  coin: () => { tone(988, 0.06); tone(1319, 0.12, { delay: 0.06 }) },
  ring: () => { for (let burst = 0; burst < 2; burst += 1) for (let pulse = 0; pulse < 8; pulse += 1) tone(pulse % 2 ? 440 : 480, 0.04, { type: 'sine', volume: 0.03, delay: burst * 0.42 + pulse * 0.04 }) },
  tune: () => { noiseBurst(0.28, 0, 0.06); tone(1400, 0.05, { type: 'sine', volume: 0.015, delay: 0.24 }) },
  over: () => { tone(330, 0.15); tone(262, 0.15, { delay: 0.15 }); tone(196, 0.3, { delay: 0.3 }) },
}
