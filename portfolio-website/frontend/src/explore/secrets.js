export const DESK_SECRETS = [
  { id: 'lamp', label: 'Night Shift', hint: 'Toggle the desk lamp off and on' },
  { id: 'coffee', label: 'Caffeine Fix', hint: 'Sip /dev/coffee on the desk' },
  { id: 'terminal', label: 'Brave Sysadmin', hint: 'Run sudo rm -rf / in MacTerminal' },
  { id: 'arcade', label: 'CRT Operator', hint: 'Play a game on the CRT TV' },
  { id: 'shelf', label: 'Zero Gravity', hint: 'Poke a toy on the office shelf' },
]

const STORAGE_KEY = 'shubhankar-desk-secrets-v1'

export function readUnlockedSecrets() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return []
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter((id) => DESK_SECRETS.some((s) => s.id === id)) : []
  } catch {
    return []
  }
}

export function unlockSecret(id) {
  if (!DESK_SECRETS.some((item) => item.id === id)) return readUnlockedSecrets()
  const current = readUnlockedSecrets()
  if (current.includes(id)) return current
  const next = [...current, id]
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }
  } catch {
    // Ignore storage restriction
  }
  return next
}

export function hasAllSecrets(unlocked = []) {
  return DESK_SECRETS.every((item) => unlocked.includes(item.id))
}

export const GOLDEN_DISK_PROJECT = {
  title: 'MinistryOfDevOpsGold',
  slug: 'MinistryOfDevOpsGold',
  category: 'Easter Egg',
  summary: 'Unlocked golden release disk — 5/5 interactive desk secrets discovered.',
  description: 'You toggled the late-night lamp, sipped /dev/coffee, poked the shelf toys, tested the CRT arcade, and survived sudo rm -rf /. Production stayed online.',
  stack: ['Zero-Downtime', 'Chaos Tested', 'Easter Egg'],
  repo_url: 'https://github.com/Shubhankart101/Shubhankart101',
  demo_url: '',
}

export const TIME_MODES = ['auto', 'morning', 'day', 'dusk', 'night']
export const WEATHER_MODES = ['clear', 'rain', 'storm', 'snow']

export function resolveTimePeriod(modeOrHour = 'auto') {
  if (typeof modeOrHour === 'string') {
    const normalized = modeOrHour.trim().toLowerCase()
    if (normalized === 'morning' || normalized === 'day' || normalized === 'dusk' || normalized === 'night') {
      return normalized
    }
    if (normalized === 'auto' || normalized === '') {
      return resolveTimePeriod(new Date().getHours())
    }
    const parsed = Number(normalized)
    if (!Number.isNaN(parsed)) return resolveTimePeriod(parsed)
    return resolveTimePeriod(new Date().getHours())
  }
  const hour = modeOrHour instanceof Date ? modeOrHour.getHours() : Number(modeOrHour)
  const safeHour = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : new Date().getHours()
  if (safeHour >= 6 && safeHour < 10) return 'morning'
  if (safeHour >= 10 && safeHour < 17) return 'day'
  if (safeHour >= 17 && safeHour < 20) return 'dusk'
  return 'night'
}

const BASE_PERIODS = {
  morning: {
    skyTop: '#31547c',
    skyMid: '#7c8db0',
    skyBottom: '#e7a977',
    horizonGlow: '#ffd29a',
    windowLit: '#ffefc2',
    windowCool: '#c8e4ff',
    windowDark: '#475c78',
    farColor: '#566886',
    spireColor: '#3f506c',
    ambientTint: '#fff2e2',
    sunOrMoonColor: '#ffe0a3',
    celestPos: [-2.4, 2.15, -3.62],
    celestSize: 0.24,
    isMoon: false,
    starsOpacity: 0.08,
    cloudTint: '#ffe3cc',
    cloudOpacity: 0.65,
    ambientIntensity: 0.45,
    ambientDimIntensity: 0.19,
    hemiGround: '#4a3d33',
    hemiIntensity: 0.52,
    hemiDimIntensity: 0.19,
    dirColor: '#fff1db',
    dirIntensity: 0.88,
    dirDimIntensity: 0.38,
    dirPosition: [-0.8, 2.5, 0.85],
    windowLightColor: '#ffcf96',
    windowLightIntensity: 0.72,
    fluorescentColor: '#f7f4ec',
    fluorescentIntensity: 0.9,
    windowGlowRatio: 0.28,
    beaconIntensity: 0.25,
    occupancy: 4,
    shiftLabel: 'Morning Standup',
    motesCount: 85,
  },
  day: {
    skyTop: '#3c78b4',
    skyMid: '#6ea8d8',
    skyBottom: '#9cccee',
    horizonGlow: '#d7eeff',
    windowLit: '#e6f5ff',
    windowCool: '#bde0ff',
    windowDark: '#4e7396',
    farColor: '#6580a0',
    spireColor: '#495c78',
    ambientTint: '#f4f8ff',
    sunOrMoonColor: '#fff9df',
    celestPos: [1.9, 2.52, -3.62],
    celestSize: 0.22,
    isMoon: false,
    starsOpacity: 0,
    cloudTint: '#ffffff',
    cloudOpacity: 0.78,
    ambientIntensity: 0.5,
    ambientDimIntensity: 0.22,
    hemiGround: '#3e3a35',
    hemiIntensity: 0.56,
    hemiDimIntensity: 0.22,
    dirColor: '#f4f8ff',
    dirIntensity: 0.92,
    dirDimIntensity: 0.42,
    dirPosition: [0.4, 2.6, 0.9],
    windowLightColor: '#d9eeff',
    windowLightIntensity: 0.82,
    fluorescentColor: '#f4f8ff',
    fluorescentIntensity: 1.0,
    windowGlowRatio: 0.16,
    beaconIntensity: 0.08,
    occupancy: 4,
    shiftLabel: 'Day Shift · Full Team',
    motesCount: 95,
  },
  dusk: {
    skyTop: '#1c2440',
    skyMid: '#593d5d',
    skyBottom: '#b0564f',
    horizonGlow: '#f29559',
    windowLit: '#ffd87a',
    windowCool: '#9ecbff',
    windowDark: '#1b1d28',
    farColor: '#3b3a5a',
    spireColor: '#26253d',
    ambientTint: '#ffe3cc',
    sunOrMoonColor: '#ff9654',
    celestPos: [-1.85, 1.38, -3.62],
    celestSize: 0.26,
    isMoon: false,
    starsOpacity: 0.35,
    cloudTint: '#d4858c',
    cloudOpacity: 0.6,
    ambientIntensity: 0.38,
    ambientDimIntensity: 0.15,
    hemiGround: '#342c2a',
    hemiIntensity: 0.44,
    hemiDimIntensity: 0.14,
    dirColor: '#ffe0c7',
    dirIntensity: 0.78,
    dirDimIntensity: 0.29,
    dirPosition: [0.35, 2.55, 0.92],
    windowLightColor: '#ff9f6e',
    windowLightIntensity: 0.55,
    fluorescentColor: '#f7ead6',
    fluorescentIntensity: 0.78,
    windowGlowRatio: 0.58,
    beaconIntensity: 0.85,
    occupancy: 3,
    shiftLabel: 'Dusk · Wrapping Up',
    motesCount: 42,
  },
  night: {
    skyTop: '#080c18',
    skyMid: '#11182c',
    skyBottom: '#1c2440',
    horizonGlow: '#2c3d66',
    windowLit: '#ffd87a',
    windowCool: '#9ac5ff',
    windowDark: '#131622',
    farColor: '#1f2338',
    spireColor: '#16192a',
    ambientTint: '#dbe7ff',
    sunOrMoonColor: '#eef4ff',
    celestPos: [2.15, 2.38, -3.62],
    celestSize: 0.19,
    isMoon: true,
    starsOpacity: 0.9,
    cloudTint: '#364466',
    cloudOpacity: 0.36,
    ambientIntensity: 0.28,
    ambientDimIntensity: 0.11,
    hemiGround: '#24242b',
    hemiIntensity: 0.3,
    hemiDimIntensity: 0.1,
    dirColor: '#d9e6ff',
    dirIntensity: 0.6,
    dirDimIntensity: 0.22,
    dirPosition: [0.4, 2.6, 0.9],
    windowLightColor: '#5c84bf',
    windowLightIntensity: 0.36,
    fluorescentColor: '#dfe8f7',
    fluorescentIntensity: 0.52,
    windowGlowRatio: 0.78,
    beaconIntensity: 1.0,
    occupancy: 1,
    shiftLabel: 'Night Shift · Skeleton Crew',
    motesCount: 16,
  },
}

const WEATHER_TWEAKS = {
  clear: {
    skyDesat: 0,
    skyDarken: 1,
    cloudTintOverride: null,
    cloudOpacityMult: 1,
    cloudSpeed: 0.045,
    ambientMult: 1,
    dirMult: 1,
    windowLightMult: 1,
    rainCount: 0,
    snowCount: 0,
    motesMult: 1,
    wetSheenOpacity: 0,
    lightningChance: 0,
    windTilt: 0,
    extraWindowGlow: 0,
    trafficActiveBoost: 0,
  },
  rain: {
    skyDesat: 0.48,
    skyDarken: 0.74,
    cloudTintOverride: '#556578',
    cloudOpacityMult: 1.35,
    cloudSpeed: 0.095,
    ambientMult: 0.84,
    dirMult: 0.78,
    windowLightMult: 0.72,
    rainCount: 220,
    snowCount: 0,
    motesMult: 0,
    wetSheenOpacity: 0.16,
    lightningChance: 0,
    windTilt: 0.16,
    extraWindowGlow: 0.12,
    trafficActiveBoost: 0.25,
  },
  storm: {
    skyDesat: 0.65,
    skyDarken: 0.5,
    cloudTintOverride: '#2c3545',
    cloudOpacityMult: 1.55,
    cloudSpeed: 0.16,
    ambientMult: 0.7,
    dirMult: 0.65,
    windowLightMult: 0.55,
    rainCount: 420,
    snowCount: 0,
    motesMult: 0,
    wetSheenOpacity: 0.24,
    lightningChance: 1,
    windTilt: 0.28,
    extraWindowGlow: 0.2,
    trafficActiveBoost: 0.4,
  },
  snow: {
    skyDesat: 0.52,
    skyDarken: 0.94,
    cloudTintOverride: '#b8c7d8',
    cloudOpacityMult: 1.25,
    cloudSpeed: 0.032,
    ambientMult: 0.96,
    dirMult: 0.9,
    windowLightMult: 1.08,
    rainCount: 0,
    snowCount: 260,
    motesMult: 0.2,
    wetSheenOpacity: 0.08,
    lightningChance: 0,
    windTilt: 0.08,
    extraWindowGlow: 0.1,
    trafficActiveBoost: 0.15,
  },
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t)
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t)
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t)
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`
}

function tintSkyColor(hex, desat, darken) {
  const num = parseInt(hex.slice(1), 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  const gray = r * 0.3 + g * 0.59 + b * 0.11
  const nr = Math.min(255, Math.max(0, Math.round((r * (1 - desat) + gray * desat) * darken)))
  const ng = Math.min(255, Math.max(0, Math.round((g * (1 - desat) + gray * desat) * darken)))
  const nb = Math.min(255, Math.max(0, Math.round((b * (1 - desat) + gray * desat) * darken)))
  return `#${((1 << 24) + (nr << 16) + (ng << 8) + nb).toString(16).slice(1)}`
}

export function getEnvironmentProfile(timePeriod = 'auto', weather = 'clear') {
  const period = resolveTimePeriod(timePeriod)
  const safeWeather = WEATHER_MODES.includes(weather) ? weather : 'clear'
  const base = BASE_PERIODS[period]
  const w = WEATHER_TWEAKS[safeWeather]

  const skyTop = tintSkyColor(base.skyTop, w.skyDesat, w.skyDarken)
  const skyMid = tintSkyColor(base.skyMid, w.skyDesat, w.skyDarken)
  const skyBottom = safeWeather === 'snow' && period === 'day'
    ? '#d6e3f0'
    : tintSkyColor(base.skyBottom, w.skyDesat, w.skyDarken)
  const horizonGlow = tintSkyColor(base.horizonGlow, w.skyDesat * 0.85, w.skyDarken)
  const cloudTint = w.cloudTintOverride ? mixHex(base.cloudTint, w.cloudTintOverride, 0.72) : base.cloudTint
  const ambientTint = safeWeather === 'storm'
    ? mixHex(base.ambientTint, '#99b0cc', 0.45)
    : safeWeather === 'rain'
      ? mixHex(base.ambientTint, '#b4c6dc', 0.3)
      : safeWeather === 'snow'
        ? mixHex(base.ambientTint, '#e3efff', 0.35)
        : base.ambientTint

  return {
    timePeriod: period,
    weather: safeWeather,
    period,
    skyTop,
    skyBottom,
    windowLit: base.windowLit,
    windowDark: base.windowDark,
    ambientTint,
    sky: {
      top: skyTop,
      mid: skyMid,
      bottom: skyBottom,
      horizonGlow,
      sunOrMoonColor: base.sunOrMoonColor,
      celestPos: base.celestPos,
      celestSize: base.celestSize,
      celestOpacity: safeWeather === 'storm' ? 0.15 : safeWeather === 'rain' ? 0.28 : safeWeather === 'snow' ? 0.45 : 1,
      isMoon: base.isMoon,
      starsOpacity: safeWeather === 'clear' ? base.starsOpacity : 0,
    },
    clouds: {
      tint: cloudTint,
      opacity: Math.min(0.92, base.cloudOpacity * w.cloudOpacityMult),
      speed: w.cloudSpeed,
      density: safeWeather === 'clear' ? 1 : 1.35,
    },
    skyline: {
      farColor: tintSkyColor(base.farColor, w.skyDesat * 0.4, Math.max(0.55, w.skyDarken)),
      spireColor: tintSkyColor(base.spireColor, w.skyDesat * 0.4, Math.max(0.55, w.skyDarken)),
      nearColor: base.windowDark,
      windowLit: base.windowLit,
      windowCool: base.windowCool,
      windowGlowRatio: Math.min(0.92, base.windowGlowRatio + w.extraWindowGlow),
      beaconIntensity: period === 'night' || period === 'dusk' || safeWeather === 'storm' ? base.beaconIntensity : 0.08,
      trafficOpacity: period === 'night' || period === 'dusk' ? 0.92 : Math.min(0.65, w.trafficActiveBoost),
    },
    lighting: {
      ambientColor: ambientTint,
      ambientIntensity: base.ambientIntensity * w.ambientMult,
      ambientDimIntensity: base.ambientDimIntensity * w.ambientMult,
      hemiSky: ambientTint,
      hemiGround: base.hemiGround,
      hemiIntensity: base.hemiIntensity * w.ambientMult,
      hemiDimIntensity: base.hemiDimIntensity * w.ambientMult,
      dirColor: base.dirColor,
      dirIntensity: base.dirIntensity * w.dirMult,
      dirDimIntensity: base.dirDimIntensity * w.dirMult,
      dirPosition: base.dirPosition,
      windowLightColor: safeWeather === 'storm' ? '#85a4d0' : safeWeather === 'snow' ? '#dcebff' : base.windowLightColor,
      windowLightIntensity: base.windowLightIntensity * w.windowLightMult,
      fluorescentColor: base.fluorescentColor,
      fluorescentIntensity: base.fluorescentIntensity * (safeWeather === 'storm' ? 0.92 : 1),
    },
    weatherFx: {
      rainCount: w.rainCount,
      snowCount: w.snowCount,
      motesCount: Math.round(base.motesCount * w.motesMult),
      wetSheenOpacity: w.wetSheenOpacity,
      lightningChance: w.lightningChance,
      windTilt: w.windTilt,
    },
    crowd: {
      occupancy: period === 'dusk' && safeWeather === 'storm' ? 2 : base.occupancy,
      shiftLabel: base.shiftLabel,
    },
  }
}

export function getSkyPalette(input = new Date().getHours()) {
  const profile = getEnvironmentProfile(input, 'clear')
  return {
    period: profile.period,
    skyTop: profile.skyTop,
    skyBottom: profile.skyBottom,
    windowLit: profile.windowLit,
    windowDark: profile.windowDark,
    ambientTint: profile.ambientTint,
  }
}
