// Tiny sound kit: UI blips & late-80s/early-90s office cubicle soundscape are synthesized with Web Audio;
// the log-on music is recorded audio.
let context = null
let muted = false
let ambientOn = false
let ambientMode = 'office' // 'office' | 'rain' | 'off'
let ambientVolume = 0.65
const ambientLayers = {
  hvac: true,
  mainframe: true,
  keyboards: true,
  printer: true,
}

let ambientState = null
const listeners = new Set()
const ambientListeners = new Set()

function audio() {
  if (muted || typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  context ??= new AudioContextClass()
  if (context.state === 'suspended') context.resume()
  return context
}

function notifyAmbience() {
  ambientListeners.forEach((listener) => listener(ambientOn))
}

function playKeyboardBurst(ctx, masterGain) {
  if (!ctx || !masterGain || muted || !ambientOn || !ambientLayers.keyboards || ambientMode !== 'office') return
  const keys = 4 + Math.floor(Math.random() * 6)
  let offset = 0
  for (let i = 0; i < keys; i += 1) {
    const start = ctx.currentTime + offset
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1600 + Math.random() * 900, start)
    g.gain.setValueAtTime(0.014, start)
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.025)
    osc.connect(g).connect(masterGain)
    osc.start(start)
    osc.stop(start + 0.03)
    offset += 0.055 + Math.random() * 0.065
  }
}

function playPrinterZip(ctx, masterGain) {
  if (!ctx || !masterGain || muted || !ambientOn || !ambientLayers.printer || ambientMode !== 'office') return
  const start = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(340, start)
  osc.frequency.linearRampToValueAtTime(410, start + 0.16)
  osc.frequency.linearRampToValueAtTime(310, start + 0.34)
  g.gain.setValueAtTime(0.008, start)
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.36)
  osc.connect(g).connect(masterGain)
  osc.start(start)
  osc.stop(start + 0.38)
}

function stopAmbientNode() {
  if (!ambientState) return
  if (ambientState.eventTimer) window.clearInterval(ambientState.eventTimer)
  ambientState.nodes.forEach((node) => {
    try {
      node.stop?.()
      node.disconnect?.()
    } catch {
      // Ignore already stopped audio nodes
    }
  })
  try {
    ambientState.master.disconnect()
  } catch {
    // Ignore disconnect errors
  }
  ambientState = null
}

function applyAmbientLayerGains() {
  if (!ambientState) return
  ambientState.master.gain.value = ambientVolume
  if (ambientState.hvacGain) {
    ambientState.hvacGain.gain.value = ambientMode === 'rain' ? 0.042 : (ambientLayers.hvac ? 0.024 : 0)
  }
  if (ambientState.mainframeGain) {
    ambientState.mainframeGain.gain.value = ambientMode === 'office' && ambientLayers.mainframe ? 0.009 : 0
  }
}

function syncAmbientAudio() {
  if (muted || !ambientOn || ambientMode === 'off') {
    stopAmbientNode()
    return
  }
  const ctx = audio()
  if (!ctx) return
  if (ambientState) {
    applyAmbientLayerGains()
    return
  }
  try {
    const master = ctx.createGain()
    master.gain.value = ambientVolume
    master.connect(ctx.destination)

    // Layer 1: Warm 80s HVAC / Fluorescent or Night Rain noise buffer
    const length = Math.max(1, ctx.sampleRate * 2)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    }
    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = buffer
    noiseSource.loop = true
    const noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'lowpass'
    noiseFilter.frequency.value = ambientMode === 'rain' ? 540 : 310
    const hvacGain = ctx.createGain()
    hvacGain.gain.value = ambientMode === 'rain' ? 0.042 : (ambientLayers.hvac ? 0.024 : 0)
    noiseSource.connect(noiseFilter).connect(hvacGain).connect(master)
    noiseSource.start()

    // Layer 2: Subtle 92 Hz Mainframe cabinet turbine & 60 Hz transformer hum
    const humOsc = ctx.createOscillator()
    humOsc.type = 'triangle'
    humOsc.frequency.value = 92
    const humFilter = ctx.createBiquadFilter()
    humFilter.type = 'lowpass'
    humFilter.frequency.value = 180
    const mainframeGain = ctx.createGain()
    mainframeGain.gain.value = ambientMode === 'office' && ambientLayers.mainframe ? 0.009 : 0
    humOsc.connect(humFilter).connect(mainframeGain).connect(master)
    humOsc.start()

    // Layer 3: Periodic distant late-80s mechanical keyboard & dot-matrix printer events
    const eventTimer = window.setInterval(() => {
      if (muted || !ambientOn || ambientMode !== 'office') return
      const roll = Math.random()
      if (roll < 0.68) playKeyboardBurst(ctx, master)
      else playPrinterZip(ctx, master)
    }, 5200)

    ambientState = {
      master,
      hvacGain,
      mainframeGain,
      eventTimer,
      nodes: [noiseSource, noiseFilter, hvacGain, humOsc, humFilter, mainframeGain],
    }
  } catch {
    ambientState = null
  }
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
  unlock() { audio() },
  setMuted(value) {
    muted = value
    if (context) {
      if (muted) context.suspend?.().catch?.(() => {})
      else if (context.state === 'suspended') context.resume?.().catch?.(() => {})
    }
    syncAmbientAudio()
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
    const ctx = audio()
    if (!ctx) return
    if (ambientState?.master) {
      if (kind === 'printer') playPrinterZip(ctx, ambientState.master)
      else playKeyboardBurst(ctx, ambientState.master)
    } else if (kind === 'printer') {
      tone(360, 0.22, { type: 'sawtooth', volume: 0.015 })
    } else {
      for (let i = 0; i < 4; i += 1) tone(1900 + i * 180, 0.022, { type: 'triangle', volume: 0.018, delay: i * 0.06 })
    }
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
