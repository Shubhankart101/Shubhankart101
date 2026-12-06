// Tiny sound kit: UI blips & rich late-80s/early-90s office cubicle soundscape synthesized with Web Audio;
// the log-on music is recorded audio.
let context = null
let muted = false
let ambientOn = false
let ambientMode = 'office' // 'office' | 'rain' | 'off'
let ambientVolume = 0.78
const ambientLayers = {
  hvac: true,
  mainframe: true,
  keyboards: true,
  printer: true,
}

let ambientState = null
let gestureHooksAttached = false
const listeners = new Set()
const ambientListeners = new Set()

function notifyAmbience() {
  ambientListeners.forEach((listener) => listener(ambientOn))
}

function createPinkNoiseBuffer(ctx, seconds = 3) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    b3 = 0.86650 * b3 + white * 0.3104856
    b4 = 0.55000 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.0168980
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
    b6 = white * 0.115926
    // Smooth loop seam in the last 256 samples
    data[i] = Math.max(-0.95, Math.min(0.95, pink))
  }
  return buffer
}

function handleUserGestureResume() {
  if (!context || muted) return
  if (context.state === 'suspended') {
    context.resume?.().then(() => {
      if (ambientOn && !ambientState) syncAmbientAudio()
      notifyAmbience()
    }).catch(() => {})
  } else if (ambientOn && !ambientState) {
    syncAmbientAudio()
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
  if (!context) {
    context = new AudioContextClass()
    context.addEventListener?.('statechange', notifyAmbience)
  }
  if (context.state === 'suspended') {
    context.resume?.().then(() => {
      notifyAmbience()
    }).catch(() => {})
  }
  return context
}

function playSingleKeystroke(ctx, dest, when, isSpace = false) {
  if (!ctx?.createBufferSource || !ctx?.createBiquadFilter || !ctx?.createGain) return
  try {
    // Buckling-spring click transient using short shaped noise + tactile pop
    const clickDur = isSpace ? 0.032 : 0.022
    const buf = ctx.createBuffer(1, Math.max(1, Math.ceil(ctx.sampleRate * clickDur)), ctx.sampleRate)
    const ch = buf.getChannelData(0)
    for (let i = 0; i < ch.length; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp((-i / ch.length) * 5.2)
    }
    const src = ctx.createBufferSource()
    src.buffer = buf

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(isSpace ? 920 : 2500 + Math.random() * 1400, when)
    bp.Q.setValueAtTime(1.5, when)

    const clickGain = ctx.createGain()
    clickGain.gain.setValueAtTime(isSpace ? 0.24 : 0.22 + Math.random() * 0.08, when)
    clickGain.gain.exponentialRampToValueAtTime(0.0005, when + clickDur)

    src.connect(bp).connect(clickGain).connect(dest)
    src.start(when)

    // Spring body thock
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(isSpace ? 210 : 880 + Math.random() * 340, when)
    osc.frequency.exponentialRampToValueAtTime(isSpace ? 95 : 290, when + 0.024)
    oscGain.gain.setValueAtTime(isSpace ? 0.14 : 0.11, when)
    oscGain.gain.exponentialRampToValueAtTime(0.0005, when + 0.026)
    osc.connect(oscGain).connect(dest)
    osc.start(when)
    osc.stop(when + 0.028)
  } catch {
    // Ignore partially mocked test Web Audio contexts
  }
}

function playKeyboardBurst(ctx, dest) {
  if (!ctx || !dest || muted || !ambientOn || !ambientLayers.keyboards || ambientMode !== 'office') return
  const keys = 6 + Math.floor(Math.random() * 8)
  let offset = 0
  for (let i = 0; i < keys; i += 1) {
    const isSpace = i > 0 && i % 5 === 0
    playSingleKeystroke(ctx, dest, ctx.currentTime + offset, isSpace)
    offset += (isSpace ? 0.095 : 0.055) + Math.random() * 0.07
  }
}

function playPrinterZip(ctx, dest) {
  if (!ctx || !dest || muted || !ambientOn || !ambientLayers.printer || ambientMode !== 'office') return
  if (!ctx.createOscillator || !ctx.createGain) return
  try {
    // Epson FX-80 9-pin dot-matrix head pass + tractor feed zip
    const start = ctx.currentTime
    const pulses = 11
    for (let i = 0; i < pulses; i += 1) {
      const t = start + i * 0.036
      const pinOsc = ctx.createOscillator()
      const pinGain = ctx.createGain()
      pinOsc.type = 'sawtooth'
      pinOsc.frequency.setValueAtTime(430 + (i % 3) * 65, t)
      pinGain.gain.setValueAtTime(0.11, t)
      pinGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.028)
      pinOsc.connect(pinGain).connect(dest)
      pinOsc.start(t)
      pinOsc.stop(t + 0.03)
    }

    // Paper advance servo sweep
    const feedStart = start + pulses * 0.036 + 0.05
    const feedOsc = ctx.createOscillator()
    const feedGain = ctx.createGain()
    feedOsc.type = 'sawtooth'
    feedOsc.frequency.setValueAtTime(290, feedStart)
    feedOsc.frequency.linearRampToValueAtTime(490, feedStart + 0.14)
    feedOsc.frequency.linearRampToValueAtTime(320, feedStart + 0.24)
    feedGain.gain.setValueAtTime(0.09, feedStart)
    feedGain.gain.exponentialRampToValueAtTime(0.0005, feedStart + 0.25)
    feedOsc.connect(feedGain).connect(dest)
    feedOsc.start(feedStart)
    feedOsc.stop(feedStart + 0.26)
  } catch {
    // Ignore partially mocked test contexts
  }
}

function playDistantDeskBell(ctx, dest) {
  if (!ctx || !dest || muted || !ambientOn || ambientMode !== 'office') return
  if (!ctx.createOscillator || !ctx.createGain || !ctx.createBiquadFilter) return
  try {
    const start = ctx.currentTime
    const lpf = ctx.createBiquadFilter()
    lpf.type = 'lowpass'
    lpf.frequency.value = 1100
    lpf.connect(dest)

    for (let ring = 0; ring < 2; ring += 1) {
      const base = start + ring * 0.28
      ;[440, 480].forEach((freq) => {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, base)
        g.gain.setValueAtTime(0.045, base)
        g.gain.exponentialRampToValueAtTime(0.0005, base + 0.18)
        osc.connect(g).connect(lpf)
        osc.start(base)
        osc.stop(base + 0.19)
      })
    }
  } catch {
    // Ignore partially mocked test contexts
  }
}

function stopAmbientNode() {
  if (!ambientState) return
  if (ambientState.firstCueTimer) window.clearTimeout(ambientState.firstCueTimer)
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
    ambientState.master?.disconnect?.()
    ambientState.compressor?.disconnect?.()
  } catch {
    // Ignore disconnect errors
  }
  ambientState = null
}

function applyAmbientLayerGains() {
  if (!ambientState) return
  ambientState.master.gain.value = ambientVolume
  if (ambientState.hvacGain) {
    ambientState.hvacGain.gain.value = ambientMode === 'rain' ? 0.26 : (ambientLayers.hvac ? 0.22 : 0)
  }
  if (ambientState.fluorescentGain) {
    ambientState.fluorescentGain.gain.value = ambientMode === 'office' && ambientLayers.hvac ? 0.045 : 0
  }
  if (ambientState.mainframeGain) {
    ambientState.mainframeGain.gain.value = ambientMode === 'office' && ambientLayers.mainframe ? 0.18 : 0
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

    const compressor = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null
    if (compressor) {
      compressor.threshold.value = -16
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.005
      compressor.release.value = 0.15
      master.connect(compressor).connect(ctx.destination)
    } else {
      master.connect(ctx.destination)
    }

    // Layer 1: Warm audible 80s office AC air-handler + fluorescent room tone (or Night Rain)
    const buffer = createPinkNoiseBuffer(ctx, 3)
    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = buffer
    noiseSource.loop = true

    const airFilter = ctx.createBiquadFilter()
    airFilter.type = 'bandpass'
    airFilter.frequency.value = ambientMode === 'rain' ? 1150 : 480
    airFilter.Q.value = ambientMode === 'rain' ? 0.45 : 0.65

    const hvacGain = ctx.createGain()
    hvacGain.gain.value = ambientMode === 'rain' ? 0.26 : (ambientLayers.hvac ? 0.22 : 0)
    noiseSource.connect(airFilter).connect(hvacGain).connect(master)
    noiseSource.start()

    // Subtle 120 Hz + 240 Hz ceiling fluorescent fixture ballast hum
    const ballastLow = ctx.createOscillator()
    ballastLow.type = 'sine'
    ballastLow.frequency.value = 120
    const ballastHigh = ctx.createOscillator()
    ballastHigh.type = 'sine'
    ballastHigh.frequency.value = 240
    const ballastHighTrim = ctx.createGain()
    ballastHighTrim.gain.value = 0.4
    const fluorescentGain = ctx.createGain()
    fluorescentGain.gain.value = ambientMode === 'office' && ambientLayers.hvac ? 0.045 : 0
    ballastLow.connect(fluorescentGain)
    ballastHigh.connect(ballastHighTrim).connect(fluorescentGain)
    fluorescentGain.connect(master)
    ballastLow.start()
    ballastHigh.start()

    // Layer 2: Audible ES-1840 Mainframe blower turbine & spinning reel drive
    const turbineRoot = ctx.createOscillator()
    turbineRoot.type = 'triangle'
    turbineRoot.frequency.value = 164
    const turbineHarm = ctx.createOscillator()
    turbineHarm.type = 'sine'
    turbineHarm.frequency.value = 328
    const harmTrim = ctx.createGain()
    harmTrim.gain.value = 0.42

    const blowerAir = ctx.createBufferSource()
    blowerAir.buffer = buffer
    blowerAir.loop = true
    const blowerFilter = ctx.createBiquadFilter()
    blowerFilter.type = 'bandpass'
    blowerFilter.frequency.value = 620
    blowerFilter.Q.value = 2.0
    const blowerTrim = ctx.createGain()
    blowerTrim.gain.value = 0.55

    const mainframeGain = ctx.createGain()
    mainframeGain.gain.value = ambientMode === 'office' && ambientLayers.mainframe ? 0.18 : 0

    turbineRoot.connect(mainframeGain)
    turbineHarm.connect(harmTrim).connect(mainframeGain)
    blowerAir.connect(blowerFilter).connect(blowerTrim).connect(mainframeGain)
    mainframeGain.connect(master)
    turbineRoot.start()
    turbineHarm.start()
    blowerAir.start()

    // Immediate opening keyboard cue so switching on 80s Office gives instant audible feedback
    const firstCueTimer = window.setTimeout(() => {
      if (muted || !ambientOn) return
      if (ambientMode === 'office' && ambientLayers.keyboards) playKeyboardBurst(ctx, master)
    }, 350)

    // Layer 3: Natural cubicle rhythm — mechanical keyboards, dot-matrix passes & distant phone rings
    const eventTimer = window.setInterval(() => {
      if (muted || !ambientOn || ambientMode !== 'office') return
      const roll = Math.random()
      if (roll < 0.62) playKeyboardBurst(ctx, master)
      else if (roll < 0.9) playPrinterZip(ctx, master)
      else playDistantDeskBell(ctx, master)
    }, 2400)

    ambientState = {
      master,
      compressor,
      hvacGain,
      fluorescentGain,
      mainframeGain,
      firstCueTimer,
      eventTimer,
      nodes: [
        noiseSource,
        airFilter,
        hvacGain,
        ballastLow,
        ballastHigh,
        ballastHighTrim,
        fluorescentGain,
        turbineRoot,
        turbineHarm,
        harmTrim,
        blowerAir,
        blowerFilter,
        blowerTrim,
        mainframeGain,
      ],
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
  unlock() {
    const ctx = audio()
    handleUserGestureResume()
    if (ambientOn && !ambientState) syncAmbientAudio()
    notifyAmbience()
    return ctx
  },
  getAudioState() {
    if (muted) return 'muted'
    if (!ambientOn || ambientMode === 'off') return 'off'
    if (!context) return 'idle'
    return context.state === 'running' ? 'running' : 'suspended'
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
    const dest = ambientState?.master || ctx.destination
    if (kind === 'printer') {
      playPrinterZip(ctx, dest)
    } else if (kind === 'bell') {
      playDistantDeskBell(ctx, dest)
    } else {
      const keys = 5 + Math.floor(Math.random() * 5)
      let offset = 0
      for (let i = 0; i < keys; i += 1) {
        playSingleKeystroke(ctx, dest, ctx.currentTime + offset, i === keys - 1)
        offset += 0.065 + Math.random() * 0.055
      }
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
