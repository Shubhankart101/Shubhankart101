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
export const WEATHER_MODES = ['auto', 'clear', 'rain', 'storm', 'snow']
export const CONCRETE_WEATHERS = ['clear', 'rain', 'storm', 'snow']
export const IST_TIMEZONE = 'Asia/Kolkata'

export const SOVIET_TELEMETRY_NODES = [
  { id: 'MSK · МОСКВА', code: 'MSK', lat: 55.75, lon: 37.62, color: '#ff5a4a', dx: -1, dy: -0.9 },
  { id: 'BER · БЕРЛИН', code: 'BER', lat: 52.52, lon: 13.4, color: '#ffc648', dx: -1, dy: -0.45 },
  { id: 'WAW · ВАРШАВА', code: 'WAW', lat: 52.23, lon: 21.01, color: '#ffc648', dx: 1, dy: -0.7 },
  { id: 'PRG · ПРАГА', code: 'PRG', lat: 50.08, lon: 14.44, color: '#6fe65f', dx: -1, dy: 0.45 },
  { id: 'BON · БОНН', code: 'BON', lat: 50.73, lon: 7.1, color: '#9be8ff', dx: -1, dy: 0.1 },
  { id: 'PAR · ПАРИЖ', code: 'PAR', lat: 48.86, lon: 2.35, color: '#ff8e72', dx: -1, dy: 0.85 },
  { id: 'LON · ЛОНДОН', code: 'LON', lat: 51.51, lon: -0.13, color: '#ff8e72', dx: -1, dy: -0.8 },
  { id: 'WDC · ВАШИНГТОН', code: 'WDC', lat: 38.9, lon: -77.04, color: '#ff5a4a', dx: 1, dy: -0.5 },
  { id: 'HAV · ГАВАНА', code: 'HAV', lat: 23.11, lon: -82.37, color: '#6fe65f', dx: -1, dy: 0.65 },
  { id: 'DEL · ДЕЛИ', code: 'DEL', lat: 28.61, lon: 77.21, color: '#ffc648', dx: 1, dy: 0.55 },
  { id: 'PEK · ПЕКИН', code: 'PEK', lat: 39.9, lon: 116.4, color: '#9be8ff', dx: 1, dy: -0.55 },
  { id: 'TYO · ТОКИО', code: 'TYO', lat: 35.68, lon: 139.77, color: '#ff8e72', dx: 1, dy: 0.35 },
]

const istPartsFormatter = typeof Intl !== 'undefined'
  ? new Intl.DateTimeFormat('en-US', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: 'numeric',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  : null

const istMonthNamesFormatter = typeof Intl !== 'undefined'
  ? new Intl.DateTimeFormat('en-US', { timeZone: IST_TIMEZONE, month: 'short' })
  : null

export function getIstClockParts(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput)
  const validDate = Number.isNaN(date.valueOf()) ? new Date() : date
  let year = validDate.getUTCFullYear()
  let month = validDate.getUTCMonth() + 1
  let day = validDate.getUTCDate()
  let weekdayShort = 'Mon'
  let hour = 0
  let minute = 0
  let second = 0
  let monthShort = 'DEC'

  if (istPartsFormatter) {
    const parts = {}
    for (const part of istPartsFormatter.formatToParts(validDate)) {
      if (part.type !== 'literal') parts[part.type] = part.value
    }
    year = Number(parts.year) || year
    month = Number(parts.month) || month
    day = Number(parts.day) || day
    weekdayShort = String(parts.weekday || weekdayShort).toUpperCase()
    hour = (Number(parts.hour) || 0) % 24
    minute = Number(parts.minute) || 0
    second = Number(parts.second) || 0
    monthShort = (istMonthNamesFormatter?.format(validDate) || 'DEC').toUpperCase()
  }

  const monthIndex = Math.max(0, Math.min(11, month - 1))
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()
  const pad2 = (n) => String(n).padStart(2, '0')
  const dayKey = `${year}-${pad2(month)}-${pad2(day)}`
  const timeShort = `${pad2(hour)}:${pad2(minute)}`
  const timeLabel = `${timeShort}:${pad2(second)}`

  return {
    year,
    month,
    monthIndex,
    monthShort,
    day,
    weekdayShort,
    hour,
    minute,
    second,
    daysInMonth,
    firstWeekday,
    dayKey,
    dateLabel: `${weekdayShort} · ${pad2(day)} ${monthShort} ${year}`,
    timeShort,
    timeLabel,
  }
}

export const DEFAULT_WEATHER_COORDS = {
  latitude: 28.6139,
  longitude: 77.209,
  label: 'New Delhi, IN',
}

export function resolveWeather(mode = 'auto', liveWeather = 'clear') {
  const normalized = String(mode || 'auto').trim().toLowerCase()
  if (normalized === 'auto' || normalized === '') {
    return CONCRETE_WEATHERS.includes(liveWeather) ? liveWeather : 'clear'
  }
  return CONCRETE_WEATHERS.includes(normalized) ? normalized : 'clear'
}

export function mapWmoCodeToWeather(code = 0) {
  const n = Number(code)
  if (!Number.isFinite(n)) return 'clear'
  if (n >= 95) return 'storm'
  if ((n >= 71 && n <= 77) || n === 85 || n === 86) return 'snow'
  if ((n >= 51 && n <= 67) || (n >= 80 && n <= 82)) return 'rain'
  return 'clear'
}

export function describeWmoCode(code = 0) {
  const n = Number(code)
  if (!Number.isFinite(n)) return 'Clear Sky'
  if (n >= 95) return 'Thunderstorm'
  if ((n >= 71 && n <= 77) || n === 85 || n === 86) return 'Snowfall'
  if (n >= 80 && n <= 82) return 'Rain Showers'
  if (n >= 61 && n <= 67) return 'Rain'
  if (n >= 51 && n <= 57) return 'Drizzle'
  if (n === 45 || n === 48) return 'Fog / Mist'
  if (n === 3) return 'Overcast'
  if (n === 1 || n === 2) return 'Partly Cloudy'
  return 'Clear Sky'
}

export async function fetchLiveWeather({
  latitude = DEFAULT_WEATHER_COORDS.latitude,
  longitude = DEFAULT_WEATHER_COORDS.longitude,
  label = DEFAULT_WEATHER_COORDS.label,
  signal,
} = {}) {
  const fallback = {
    weather: 'clear',
    temperatureC: null,
    windKmh: null,
    isDay: 1,
    code: 0,
    conditionLabel: 'Clear Sky',
    locationLabel: label,
    updatedAt: '',
    source: 'fallback',
  }
  if (typeof fetch !== 'function') return fallback
  const timeoutCtrl = !signal && typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = timeoutCtrl ? setTimeout(() => timeoutCtrl.abort(), 5000) : 0
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,weather_code,wind_speed_10m,is_day&timezone=auto`
    const response = await fetch(url, { signal: signal || timeoutCtrl?.signal })
    if (!response?.ok) return fallback
    const data = await response.json()
    const current = data?.current
    if (!current || typeof current.weather_code === 'undefined') return fallback
    return {
      weather: mapWmoCodeToWeather(current.weather_code),
      temperatureC: Number.isFinite(Number(current.temperature_2m)) ? Math.round(Number(current.temperature_2m)) : null,
      windKmh: Number.isFinite(Number(current.wind_speed_10m)) ? Math.round(Number(current.wind_speed_10m)) : null,
      isDay: Number(current.is_day) === 0 ? 0 : 1,
      code: Number(current.weather_code),
      conditionLabel: describeWmoCode(current.weather_code),
      locationLabel: label,
      updatedAt: current.time || new Date().toISOString(),
      source: 'open-meteo',
    }
  } catch {
    return fallback
  } finally {
    if (timer) clearTimeout(timer)
  }
}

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
    skyTop: '#264f7c',
    skyMid: '#8a89a6',
    skyBottom: '#f2a261',
    horizonGlow: '#ffcf86',
    windowLit: '#ffefc2',
    windowCool: '#c8e4ff',
    windowDark: '#3f5470',
    farColor: '#566886',
    spireColor: '#3f506c',
    ambientTint: '#ffdfb8',
    sunOrMoonColor: '#ffda7a',
    celestPos: [-1.85, 1.82, -3.61],
    celestSize: 0.27,
    isMoon: false,
    starsOpacity: 0.08,
    cloudTint: '#ffe3cc',
    cloudOpacity: 0.72,
    ambientIntensity: 0.56,
    ambientDimIntensity: 0.22,
    hemiGround: '#4a3a2c',
    hemiIntensity: 0.62,
    hemiDimIntensity: 0.22,
    dirColor: '#ffd49c',
    dirIntensity: 1.05,
    dirDimIntensity: 0.42,
    dirPosition: [-0.95, 2.4, 0.85],
    windowLightColor: '#ffb76b',
    windowLightIntensity: 1.05,
    fluorescentColor: '#fff0da',
    fluorescentIntensity: 0.92,
    windowGlowRatio: 0.28,
    beaconIntensity: 0.25,
    occupancy: 4,
    shiftLabel: 'Morning Standup',
    motesCount: 85,
  },
  day: {
    skyTop: '#1c65b8',
    skyMid: '#59a6e8',
    skyBottom: '#9fd4fa',
    horizonGlow: '#dff2ff',
    windowLit: '#e6f5ff',
    windowCool: '#bde0ff',
    windowDark: '#4e7396',
    farColor: '#5f7ea3',
    spireColor: '#435b7a',
    ambientTint: '#eef6ff',
    sunOrMoonColor: '#fff6cc',
    celestPos: [1.35, 2.02, -3.61],
    celestSize: 0.25,
    isMoon: false,
    starsOpacity: 0,
    cloudTint: '#ffffff',
    cloudOpacity: 0.85,
    ambientIntensity: 0.62,
    ambientDimIntensity: 0.26,
    hemiGround: '#46413b',
    hemiIntensity: 0.68,
    hemiDimIntensity: 0.25,
    dirColor: '#f7fbff',
    dirIntensity: 1.08,
    dirDimIntensity: 0.46,
    dirPosition: [0.4, 2.6, 0.9],
    windowLightColor: '#cde8ff',
    windowLightIntensity: 1.0,
    fluorescentColor: '#f5f9ff',
    fluorescentIntensity: 1.08,
    windowGlowRatio: 0.16,
    beaconIntensity: 0.08,
    occupancy: 4,
    shiftLabel: 'Day Shift · Full Team',
    motesCount: 95,
  },
  dusk: {
    skyTop: '#1a1a42',
    skyMid: '#7c3468',
    skyBottom: '#e66c4c',
    horizonGlow: '#ff9d5c',
    windowLit: '#ffd87a',
    windowCool: '#9ecbff',
    windowDark: '#1b1d28',
    farColor: '#3f355c',
    spireColor: '#251e3d',
    ambientTint: '#ffc7dc',
    sunOrMoonColor: '#ff7e47',
    celestPos: [-1.45, 1.62, -3.61],
    celestSize: 0.29,
    isMoon: false,
    starsOpacity: 0.42,
    cloudTint: '#e38092',
    cloudOpacity: 0.68,
    ambientIntensity: 0.36,
    ambientDimIntensity: 0.15,
    hemiGround: '#34242b',
    hemiIntensity: 0.42,
    hemiDimIntensity: 0.14,
    dirColor: '#ffa885',
    dirIntensity: 0.72,
    dirDimIntensity: 0.28,
    dirPosition: [-0.35, 2.45, 0.92],
    windowLightColor: '#ff7d57',
    windowLightIntensity: 0.85,
    fluorescentColor: '#ffdcc4',
    fluorescentIntensity: 0.72,
    windowGlowRatio: 0.64,
    beaconIntensity: 0.88,
    occupancy: 3,
    shiftLabel: 'Dusk · Wrapping Up',
    motesCount: 42,
  },
  night: {
    skyTop: '#040712',
    skyMid: '#0a1228',
    skyBottom: '#162344',
    horizonGlow: '#293e70',
    windowLit: '#ffd87a',
    windowCool: '#9ac5ff',
    windowDark: '#0f1320',
    farColor: '#1a2038',
    spireColor: '#121629',
    ambientTint: '#a6c0f0',
    sunOrMoonColor: '#f2f7ff',
    celestPos: [1.55, 1.94, -3.61],
    celestSize: 0.24,
    isMoon: true,
    starsOpacity: 0.96,
    cloudTint: '#364466',
    cloudOpacity: 0.38,
    ambientIntensity: 0.20,
    ambientDimIntensity: 0.08,
    hemiGround: '#1a1c26',
    hemiIntensity: 0.22,
    hemiDimIntensity: 0.08,
    dirColor: '#b5ceff',
    dirIntensity: 0.42,
    dirDimIntensity: 0.16,
    dirPosition: [0.4, 2.6, 0.9],
    windowLightColor: '#5c84bf',
    windowLightIntensity: 0.45,
    fluorescentColor: '#9eb4db',
    fluorescentIntensity: 0.36,
    windowGlowRatio: 0.84,
    beaconIntensity: 1.0,
    occupancy: 2,
    shiftLabel: 'Night Shift · Mixed On-Call Crew',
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
  const safeWeather = resolveWeather(weather, 'clear')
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
