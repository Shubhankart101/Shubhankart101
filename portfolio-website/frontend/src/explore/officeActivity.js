// How busy the office is at a given hour (0 = empty floor, 1 = everyone at their desks).
// Fully staffed 9:00-17:00 with a small lunchtime dip, filling up from 6:00 and emptying out by 20:00.
const CURVE = [
  [0, 0.03], [5, 0.03], [6, 0.08], [7, 0.3], [8, 0.65], [9, 1], [12, 0.92], [13, 0.82],
  [14, 1], [17, 1], [18, 0.55], [19, 0.25], [20, 0.12], [22, 0.05], [24, 0.03],
]

// Representative hour for the manual time-of-day presets.
const PRESET_HOURS = { morning: 8.5, day: 13, dusk: 18.5, night: 23 }

export function getOfficeActivity(hour) {
  const h = ((Number(hour) % 24) + 24) % 24
  for (let i = 1; i < CURVE.length; i += 1) {
    const [h1, a1] = CURVE[i]
    if (h <= h1) {
      const [h0, a0] = CURVE[i - 1]
      return a0 + ((a1 - a0) * (h - h0)) / (h1 - h0)
    }
  }
  return CURVE[CURVE.length - 1][1]
}

export function hourForEnvironment(timeMode, timePeriod, now = new Date()) {
  if (timeMode === 'auto') return now.getHours() + now.getMinutes() / 60
  return PRESET_HOURS[timePeriod] ?? 13
}

// Layers that follow the headcount, and how far they fall when the floor empties.
export const OFFICE_CROWD_LAYERS = {
  murmur: 1,
  elevator: 0.9,
  keyboards: 0.85,
  printer: 0.8,
  cooler: 0.6,
}

export function crowdGain(key, activity) {
  const depth = OFFICE_CROWD_LAYERS[key]
  if (depth === undefined) return 1
  return 1 - depth * (1 - activity)
}
