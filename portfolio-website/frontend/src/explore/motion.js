// Deterministic, allocation-free helpers for the ambient prop motion. All take elapsed seconds.

const TAU = Math.PI * 2

// Faint CRT brightness wobble around 1; amplitude is the peak deviation.
export function crtFlicker(t, amplitude = 0.03, seed = 0) {
  return 1 + amplitude * (0.6 * Math.sin(t * 61 + seed) + 0.4 * Math.sin(t * 23.7 + seed * 1.7))
}

export function cursorVisible(t, rate = 1.1) {
  return Math.floor(t * rate * 2) % 2 === 0
}

// Slow offset (0..1) that wraps every `period` seconds; used for paper feeding out of a printer.
export function paperFeed(t, period = 14, activeShare = 0.4) {
  const phase = (t % period) / period
  if (phase >= activeShare) return 0
  const k = phase / activeShare
  return k * k * (3 - 2 * k)
}

// Lamp filament shimmer; only noticeable at night so callers scale it by `night`.
export function lampFlicker(t, night = 1, seed = 0) {
  const dip = Math.max(0, Math.sin(t * 2.3 + seed) * Math.sin(t * 5.9 + seed * 2.1) - 0.7)
  return 1 - night * (0.025 * Math.sin(t * 37 + seed) + dip * 0.35)
}

// Handheld camera sway in world units, written into `out` ({x, y}). Returns zero when disabled.
export function handheldSway(t, enabled, out, amplitude = 0.004) {
  if (!enabled) {
    out.x = 0
    out.y = 0
    return out
  }
  out.x = Math.sin(t * 0.83) * amplitude + Math.sin(t * 1.91 + 1.3) * amplitude * 0.4
  out.y = Math.sin(t * 0.67 + 0.6) * amplitude * 0.7 + Math.sin(t * 2.3) * amplitude * 0.25
  return out
}

// Steam wisp state for index i of n: rises, drifts, and fades, looping with its own phase.
export function steamWisp(t, i, n, out) {
  const life = ((t * 0.22 + i / n) % 1 + 1) % 1
  out.y = life
  out.x = Math.sin(life * TAU + i * 1.9) * 0.5 * life
  out.opacity = Math.sin(life * Math.PI) * 0.5
  return out
}

// Neighbour monitor cycles between a few screen "pages" every few seconds.
export function screenPage(t, pages = 4, seconds = 6) {
  return Math.floor(t / seconds) % pages
}
