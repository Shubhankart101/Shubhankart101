// Pure locomotion helpers shared by the 3D desk and Legacy desk characters.
// Angles are radians; positive rotation.x swings a hanging limb backwards (-z), so forward = negative.

export function gaitPose(phase, blend = 1) {
  const s = Math.sin(phase)
  const c = Math.cos(phase)
  // Knees flex only while that leg swings forward (cosine of its own phase is positive).
  const kneeL = blend * (0.08 + 0.62 * Math.max(0, c))
  const kneeR = blend * (0.08 + 0.62 * Math.max(0, -c))
  return {
    hipL: -s * 0.42 * blend,
    hipR: s * 0.42 * blend,
    kneeL,
    kneeR,
    armL: s * 0.42 * blend,
    armR: -s * 0.42 * blend,
    elbowL: -(0.12 + 0.28 * Math.max(0, -s)) * blend,
    elbowR: -(0.12 + 0.28 * Math.max(0, s)) * blend,
    bob: Math.abs(Math.sin(phase)) * 0.04 * blend,
    sway: s * 0.045 * blend,
    twist: -s * 0.08 * blend,
    roll: s * 0.03 * blend,
  }
}

export function blinkScale(t, seed = 0) {
  const period = 3.2 + ((seed * 1.37) % 1.8)
  const phase = (t + seed * 3.1) % period
  const length = 0.15
  if (phase > length) return 1
  return 1 - Math.sin((Math.PI * phase) / length) * 0.92
}

export function breathe(t, seed = 0) {
  return Math.sin(t * 1.55 + seed)
}

// Ease a walker in and out of waypoints instead of snapping to full speed.
export function arrivalFactor(distance, slowRadius = 0.9, floor = 0.3) {
  return Math.min(1, Math.max(floor, distance / slowRadius))
}

// Irregular finger rhythm so typing is not a perfect sine wave.
export function keystroke(t, speed, seed = 0) {
  return Math.sin(t * speed + seed) * (0.55 + 0.45 * Math.sin(t * 2.3 + seed * 1.7))
}
