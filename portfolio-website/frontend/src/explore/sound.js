// Tiny sound kit: UI blips use lightweight Web Audio cues;
// office ambience, mainframe hum, rain & log-on tracks use real recorded CC0 audio assets.
let context = null
let muted = false
let ambientOn = false
let ambientMode = 'office' // 'office' | 'rain' | 'off'
let ambientVolume = 0.78
let ambientBlocked = false

const ambientLayers = {
  hvac: true,
  mainframe: true,
  keyboards: true,
  printer: true,
}

const AMBIENT_TRACKS = {
  hvac: { src: '/audio/office-ambience.mp3', weight: 0.72, mode: 'office' },
  mainframe: { src: '/audio/office-mainframe.mp3', weight: 0.42, mode: 'office' },
  keyboards: { src: '/audio/office-floor.mp3', weight: 0.46, mode: 'office' },
  printer: { src: '/audio/office-printer.mp3', weight: 0.34, mode: 'office' },
  rain: { src: '/audio/rain-ambience.mp3', weight: 0.8, mode: 'rain' },
}

const CUE_TRACKS = {
  typing: { src: '/audio/office-typing.mp3', weight: 0.85, maxMs: 2600 },
  printer: { src: '/audio/office-printer.mp3', weight: 0.82, maxMs: 3200 },
  bell: { src: '/audio/office-phone.mp3', weight: 0.8, maxMs: 2200 },
}

let ambientElements = null // Map<key, HTMLAudioElement>
let activeCue = null
let gestureHooksAttached = false
const listeners = new Set()
const ambientListeners = new Set()

function notifyAmbience() {
  ambientListeners.forEach((listener) => listener(ambientOn))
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

function stopAmbientNode() {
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
  if (muted || !ambientOn || ambientMode !== spec.mode) return 0
  if (key !== 'rain' && !ambientLayers[key]) return 0
  return Math.max(0, Math.min(1, spec.weight * ambientVolume))
}

function applyAmbientLayerGains() {
  if (!ambientElements) return
  ambientElements.forEach((el, key) => {
    const spec = AMBIENT_TRACKS[key]
    if (!spec) return
    const nextVol = computeLayerVolume(key, spec)
    el.volume = nextVol
    if (nextVol > 0 && el.paused && !muted && ambientOn) {
      tryPlayAudioElement(el)
    } else if (nextVol === 0 && !el.paused) {
      try { el.pause?.() } catch { /* ignore */ }
    }
  })
}

function syncAmbientAudio() {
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
      if (spec.mode !== ambientMode) return
      const el = new window.Audio(spec.src)
      el.loop = true
      el.preload = 'auto'
      el.volume = computeLayerVolume(key, spec)
      ambientElements.set(key, el)
    })
  }
  applyAmbientLayerGains()
}

function playRecordedCue(kind) {
  if (muted || typeof window === 'undefined' || typeof window.Audio !== 'function') return
  const spec = CUE_TRACKS[kind] || CUE_TRACKS.typing
  stopActiveCue()
  const el = new window.Audio(spec.src)
  el.volume = Math.max(0.25, Math.min(1, spec.weight * Math.max(0.55, ambientVolume)))
  const timer = window.setTimeout(() => stopActiveCue(), spec.maxMs)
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

// "Kalinka" plays over the boot screen; the log-on screen appears when it ends.
export const playKalinka = (onEnd) => playTrack('/audio/kalinka.mp3', { volume: 0.75, onEnd })
// The State Anthem of the USSR plays after Guest logs in; the desk opens when it ends.
export const playAnthem = (onEnd) => playTrack('/audio/anthem.mp3', { volume: 0.8, onEnd })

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
    notifyAmbience()
  },
  setAmbienceLayer(layer, enabled) {
    if (Object.hasOwn(ambientLayers, layer)) {
      ambientLayers[layer] = Boolean(enabled)
      applyAmbientLayerGains()
      notifyAmbience()
    }
  },
  setAmbienceVolume(val) {
    const num = Number(val)
    if (!Number.isNaN(num)) {
      ambientVolume = Math.max(0, Math.min(1, num))
      applyAmbientLayerGains()
      notifyAmbience()
    }
  },
  triggerOfficeCue(kind = 'typing') {
    playRecordedCue(kind)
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
