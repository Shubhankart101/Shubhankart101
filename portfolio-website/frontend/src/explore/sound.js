// Tiny sound kit: UI blips are synthesized with Web Audio; the log-on music is recorded audio.
let context = null
let muted = false
let ambientOn = false
let ambientNode = null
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

function stopAmbientNode() {
  if (!ambientNode) return
  try {
    ambientNode.source.stop()
    ambientNode.source.disconnect()
    ambientNode.gain.disconnect()
  } catch {
    // Ignore stop errors if context already closed
  }
  ambientNode = null
}

function syncAmbientAudio() {
  if (muted || !ambientOn) {
    stopAmbientNode()
    return
  }
  const ctx = audio()
  if (!ctx || ambientNode) return
  try {
    const length = Math.max(1, ctx.sampleRate * 2)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 380
    const gain = ctx.createGain()
    gain.gain.value = 0.035
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start()
    ambientNode = { source, gain }
  } catch {
    ambientNode = null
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

// Recorded music for the log-on screen, served from public/audio. Only one track plays at a time,
// and the HUD mute pauses it (and resumes it on unmute). `onEnd` fires once when the track finishes,
// or straight away-ish if it can't play (muted, blocked or missing), so callers never get stuck.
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
  setAmbience(value) {
    ambientOn = Boolean(value)
    syncAmbientAudio()
    ambientListeners.forEach((listener) => listener(ambientOn))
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
    // Drive seek + read: a run of head clicks over a low motor hum.
    tone(70, 1.1, { type: 'sawtooth', volume: 0.012 })
    for (let index = 0; index < 9; index += 1) noiseBurst(0.025, 0.12 + index * 0.09 + (index % 3) * 0.02, 0.09)
  },
  coin: () => { tone(988, 0.06); tone(1319, 0.12, { delay: 0.06 }) },
  // An office phone ring: two short bursts of a 440/480 Hz trill.
  ring: () => { for (let burst = 0; burst < 2; burst += 1) for (let pulse = 0; pulse < 8; pulse += 1) tone(pulse % 2 ? 440 : 480, 0.04, { type: 'sine', volume: 0.03, delay: burst * 0.42 + pulse * 0.04 }) },
  // Radio static between stations.
  tune: () => { noiseBurst(0.28, 0, 0.06); tone(1400, 0.05, { type: 'sine', volume: 0.015, delay: 0.24 }) },
  over: () => { tone(330, 0.15); tone(262, 0.15, { delay: 0.15 }); tone(196, 0.3, { delay: 0.3 }) },
}
