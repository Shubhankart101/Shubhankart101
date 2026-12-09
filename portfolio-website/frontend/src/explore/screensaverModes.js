// Five Soviet-era screensavers. Each mode is a pure canvas painter: draw(ctx, w, h, t, state) with state from init(w, h).
export const SCREENSAVERS = [
  { id: 'cosmos', name: 'Cosmos Vector', blurb: 'Starfield, orbiting capitals and the ЦОД-89 console' },
  { id: 'sputnik', name: 'Sputnik-1', blurb: 'The first satellite circling the globe, beeping' },
  { id: 'radar', name: 'Air Defence Radar', blurb: 'A phosphor sweep tracking contacts' },
  { id: 'cyrillic', name: 'Cyrillic Terminal Rain', blurb: 'Green phosphor characters falling down the tube' },
  { id: 'posters', name: 'Constructivist Posters', blurb: 'Slogan posters in red, black and cream' },
]

const PREF_KEY = 'desk-screensaver'
const IDS = SCREENSAVERS.map((item) => item.id)

export function getScreensaverPref() {
  try {
    const saved = window.localStorage.getItem(PREF_KEY)
    return saved === 'shuffle' || IDS.includes(saved) ? saved : 'cosmos'
  } catch {
    return 'cosmos'
  }
}

export function setScreensaverPref(value) {
  try { window.localStorage.setItem(PREF_KEY, value) } catch { /* storage unavailable */ }
}

export function resolveScreensaver(pref, random = Math.random) {
  if (pref === 'shuffle') return IDS[Math.floor(random() * IDS.length)]
  return IDS.includes(pref) ? pref : 'cosmos'
}

// How long the desk and the Mac wait before starting the screensaver (0 = never).
export const SAVER_DELAYS = [
  { ms: 60000, label: '1 min' },
  { ms: 120000, label: '2 min' },
  { ms: 300000, label: '5 min' },
  { ms: 0, label: 'Never' },
]
const DELAY_KEY = 'desk-screensaver-delay'

export function getSaverDelay() {
  try {
    const raw = window.localStorage.getItem(DELAY_KEY)
    const saved = Number(raw)
    return raw !== null && SAVER_DELAYS.some((item) => item.ms === saved) ? saved : 60000
  } catch {
    return 60000
  }
}

export function setSaverDelay(ms) {
  try { window.localStorage.setItem(DELAY_KEY, String(ms)) } catch { /* storage unavailable */ }
}

const FONT = "'Courier New', monospace"

function caption(ctx, w, h, title, sub) {
  ctx.textAlign = 'center'
  ctx.font = `700 ${Math.max(11, Math.round(w / 52))}px ${FONT}`
  ctx.fillStyle = 'rgba(239, 234, 224, 0.82)'
  ctx.fillText(title, w / 2, h - 34)
  ctx.font = `600 ${Math.max(9, Math.round(w / 70))}px ${FONT}`
  ctx.fillStyle = 'rgba(239, 234, 224, 0.5)'
  ctx.fillText(sub, w / 2, h - 16)
}

function rng(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

// --- Sputnik-1 -------------------------------------------------------------------------------
const sputnik = {
  init() {
    const rand = rng(7)
    return { stars: Array.from({ length: 120 }, () => ({ x: rand(), y: rand(), r: 0.4 + rand() * 1.1, p: rand() * 6 })) }
  },
  draw(ctx, w, h, t, state) {
    ctx.fillStyle = '#02040a'
    ctx.fillRect(0, 0, w, h)
    state.stars.forEach((s) => {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.3 + s.p)
      ctx.fillStyle = '#e8f0ff'
      ctx.fillRect(s.x * w, s.y * h, s.r, s.r)
    })
    ctx.globalAlpha = 1
    const cx = w / 2
    const cy = h * 0.47
    const R = Math.min(w, h) * 0.2
    const glow = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.5)
    glow.addColorStop(0, 'rgba(90, 160, 255, 0.35)')
    glow.addColorStop(1, 'rgba(90, 160, 255, 0)')
    ctx.fillStyle = glow
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.5, 0, Math.PI * 2); ctx.fill()

    const body = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.4, R * 0.1, cx, cy, R)
    body.addColorStop(0, '#2f6fb5'); body.addColorStop(1, '#07182e')
    ctx.fillStyle = body
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(160, 210, 255, 0.28)'
    ctx.lineWidth = 1
    const spin = t * 0.25
    for (let i = 0; i < 6; i += 1) {
      const k = Math.abs(Math.cos(spin + (i * Math.PI) / 6))
      ctx.beginPath(); ctx.ellipse(cx, cy, R * k, R, 0, 0, Math.PI * 2); ctx.stroke()
    }
    for (let i = -2; i <= 2; i += 1) {
      const y = cy + (i * R) / 3
      const half = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2))
      ctx.beginPath(); ctx.ellipse(cx, y, half, half * 0.14, 0, 0, Math.PI * 2); ctx.stroke()
    }

    const a = t * 0.7
    const orbitRx = R * 1.85
    const orbitRy = R * 0.62
    const tilt = -0.35
    const lx = Math.cos(a) * orbitRx
    const ly = Math.sin(a) * orbitRy
    const sx = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt)
    const sy = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt)
    ctx.strokeStyle = 'rgba(255, 210, 120, 0.25)'
    ctx.beginPath(); ctx.ellipse(cx, cy, orbitRx, orbitRy, tilt, 0, Math.PI * 2); ctx.stroke()

    const behind = Math.sin(a) < 0 && Math.hypot(sx - cx, sy - cy) < R
    if (!behind) {
      const beep = Math.floor(t * 2) % 2 === 0 && (t * 2) % 1 < 0.55
      if (beep) {
        for (let k = 1; k <= 3; k += 1) {
          const phase = (t * 2) % 1
          ctx.strokeStyle = `rgba(255, 220, 140, ${0.5 - phase * 0.45 - k * 0.04})`
          ctx.beginPath(); ctx.arc(sx, sy, 10 + k * 16 + phase * 22, 0, Math.PI * 2); ctx.stroke()
        }
      }
      ctx.strokeStyle = '#dfe6ee'
      ctx.lineWidth = 1.2
      for (let k = 0; k < 4; k += 1) {
        const ang = (k * Math.PI) / 2 + Math.PI / 4 + a * 0.2
        ctx.beginPath()
        ctx.moveTo(sx, sy)
        ctx.lineTo(sx + Math.cos(ang) * 30, sy + Math.sin(ang) * 14)
        ctx.stroke()
      }
      const ball = ctx.createRadialGradient(sx - 2, sy - 2, 1, sx, sy, 7)
      ball.addColorStop(0, '#ffffff'); ball.addColorStop(1, '#8c97a6')
      ctx.fillStyle = ball
      ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill()
      if (beep) {
        ctx.fillStyle = '#ffd47a'
        ctx.font = `700 ${Math.max(12, Math.round(w / 48))}px ${FONT}`
        ctx.textAlign = 'left'
        ctx.fillText('БИП · БИП', sx + 20, sy - 14)
      }
    }
    ctx.lineWidth = 1
    caption(ctx, w, h, 'СПУТНИК-1 · 20.005 МГц · 4 ОКТЯБРЯ 1957', 'CLICK OR PRESS ANY KEY TO WAKE CONSOLE')
  },
}

// --- Air defence radar -----------------------------------------------------------------------
const radar = {
  init() {
    const rand = rng(21)
    return { blips: Array.from({ length: 7 }, (_, i) => ({ r: 0.2 + rand() * 0.75, a: rand() * Math.PI * 2, id: 4 + i * 3, km: 8 + Math.round(rand() * 60), drift: (rand() - 0.5) * 0.02 })) }
  },
  draw(ctx, w, h, t, state) {
    ctx.fillStyle = '#020a04'
    ctx.fillRect(0, 0, w, h)
    const cx = w / 2
    const cy = h * 0.47
    const R = Math.min(w, h) * 0.38
    ctx.strokeStyle = 'rgba(70, 255, 120, 0.35)'
    ctx.lineWidth = 1
    for (let i = 1; i <= 4; i += 1) { ctx.beginPath(); ctx.arc(cx, cy, (R * i) / 4, 0, Math.PI * 2); ctx.stroke() }
    ctx.beginPath()
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R)
    ctx.stroke()
    for (let d = 0; d < 360; d += 10) {
      const ang = (d * Math.PI) / 180
      const len = d % 30 === 0 ? 10 : 5
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R)
      ctx.lineTo(cx + Math.cos(ang) * (R + len), cy + Math.sin(ang) * (R + len))
      ctx.stroke()
    }

    const sweep = (t * 1.1) % (Math.PI * 2)
    for (let i = 0; i < 36; i += 1) {
      const a0 = sweep - i * 0.035
      ctx.fillStyle = `rgba(70, 255, 120, ${0.22 * (1 - i / 36)})`
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0 - 0.035, a0); ctx.closePath(); ctx.fill()
    }
    ctx.strokeStyle = 'rgba(160, 255, 190, 0.9)'
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R); ctx.stroke()

    ctx.font = `600 ${Math.max(9, Math.round(w / 78))}px ${FONT}`
    ctx.textAlign = 'left'
    state.blips.forEach((b) => {
      const ang = b.a + b.drift * t
      const since = (((sweep - ang) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
      const glow = Math.max(0, 1 - since / 4.6)
      if (glow <= 0.02) return
      const x = cx + Math.cos(ang) * R * b.r
      const y = cy + Math.sin(ang) * R * b.r
      ctx.fillStyle = `rgba(190, 255, 205, ${glow})`
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = `rgba(120, 255, 160, ${glow * 0.8})`
      ctx.fillText(`ЦЕЛЬ ${String(b.id).padStart(2, '0')} · ${b.km} КМ`, x + 8, y - 6)
    })
    caption(ctx, w, h, 'ПВО · РАДИОЛОКАТОР П-12 · СЕКТОР 360°', 'CLICK OR PRESS ANY KEY TO WAKE CONSOLE')
  },
}

// --- Cyrillic terminal rain ------------------------------------------------------------------
const GLYPHS = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789ЭВМСОЮЗ★'.split('')
const cyrillic = {
  init(w) {
    const size = 16
    const cols = Math.ceil(w / size)
    const rand = rng(99)
    return { size, drops: Array.from({ length: cols }, () => ({ y: -rand() * 40, speed: 0.25 + rand() * 0.55 })), last: 0, started: false }
  },
  draw(ctx, w, h, t, state) {
    if (!state.started) { ctx.fillStyle = '#010802'; ctx.fillRect(0, 0, w, h); state.started = true }
    ctx.fillStyle = 'rgba(1, 8, 2, 0.16)'
    ctx.fillRect(0, 0, w, h)
    ctx.font = `700 ${state.size}px ${FONT}`
    ctx.textAlign = 'left'
    const rows = h / state.size
    state.drops.forEach((drop, col) => {
      const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      ctx.fillStyle = 'rgba(60, 255, 110, 0.9)'
      ctx.fillText(glyph, col * state.size, (drop.y - 1) * state.size)
      ctx.fillStyle = 'rgba(210, 255, 225, 0.95)'
      ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], col * state.size, drop.y * state.size)
      drop.y += drop.speed
      if (drop.y > rows + 4 && Math.random() > 0.975) { drop.y = -Math.random() * 10; drop.speed = 0.25 + Math.random() * 0.55 }
    })
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
    ctx.fillRect(0, h - 50, w, 50)
    caption(ctx, w, h, 'ТЕРМИНАЛ ЭВМ СОЮЗ-1989 · СЕАНС ЗАБЛОКИРОВАН', 'CLICK OR PRESS ANY KEY TO WAKE CONSOLE')
  },
}

// --- Constructivist posters ------------------------------------------------------------------
const POSTERS = [
  { bg: '#c8261c', ink: '#0d0d0d', accent: '#f1e6cf', ru: 'ВПЕРЁД К ЗВЁЗДАМ', en: 'FORWARD TO THE STARS', shape: 'star' },
  { bg: '#f1e6cf', ink: '#0d0d0d', accent: '#c8261c', ru: 'ТРУД · МИР · МАЙ', en: 'LABOUR · PEACE · MAY', shape: 'wedge' },
  { bg: '#101010', ink: '#f1e6cf', accent: '#c8261c', ru: 'АВТОМАТИЗАЦИЯ — СИЛА', en: 'AUTOMATION IS POWER', shape: 'gear' },
  { bg: '#c8261c', ink: '#f1e6cf', accent: '#0d0d0d', ru: 'ДЕПЛОЙ ПО ПЛАНУ', en: 'DEPLOY ACCORDING TO THE PLAN', shape: 'bars' },
]
const SLIDE_SECONDS = 6

function drawShape(ctx, kind, cx, cy, size, t, poster) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(Math.sin(t * 0.4) * 0.12)
  if (kind === 'star') {
    ctx.fillStyle = poster.accent
    ctx.beginPath()
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? size : size * 0.42
      const a = (i * Math.PI) / 5 - Math.PI / 2
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = poster.ink
    ctx.beginPath(); ctx.arc(0, 0, size * 0.18, 0, Math.PI * 2); ctx.fill()
  } else if (kind === 'wedge') {
    ctx.fillStyle = poster.accent
    ctx.beginPath(); ctx.moveTo(-size, size * 0.5); ctx.lineTo(size, -size * 0.2); ctx.lineTo(-size, -size * 0.55); ctx.closePath(); ctx.fill()
    ctx.fillStyle = poster.ink
    ctx.beginPath(); ctx.arc(size * 0.35, -size * 0.1, size * 0.28, 0, Math.PI * 2); ctx.fill()
  } else if (kind === 'gear') {
    ctx.rotate(t * 0.35)
    ctx.fillStyle = poster.accent
    for (let i = 0; i < 12; i += 1) { ctx.rotate(Math.PI / 6); ctx.fillRect(-size * 0.09, -size, size * 0.18, size * 0.28) }
    ctx.beginPath(); ctx.arc(0, 0, size * 0.82, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = poster.bg
    ctx.beginPath(); ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2); ctx.fill()
  } else {
    ctx.fillStyle = poster.accent
    for (let i = 0; i < 5; i += 1) ctx.fillRect(-size, -size * 0.8 + i * size * 0.36, size * (0.6 + (i % 3) * 0.4), size * 0.22)
    ctx.fillStyle = poster.ink
    ctx.beginPath(); ctx.arc(size * 0.55, 0, size * 0.34, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

const posters = {
  init() { return {} },
  draw(ctx, w, h, t) {
    const index = Math.floor(t / SLIDE_SECONDS) % POSTERS.length
    const local = t % SLIDE_SECONDS
    const poster = POSTERS[index]
    const slide = Math.min(1, local / 0.9)
    const ease = 1 - (1 - slide) ** 3
    const fade = local > SLIDE_SECONDS - 0.5 ? (SLIDE_SECONDS - local) / 0.5 : 1

    ctx.fillStyle = '#050505'
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = fade
    const pw = Math.min(w * 0.7, h * 0.78 * 0.75 * 1.4)
    const ph = Math.min(h * 0.82, pw * 1.05)
    const px = (w - pw) / 2
    const py = (h - ph) / 2 - 6 + (1 - ease) * 40
    ctx.fillStyle = poster.bg
    ctx.fillRect(px, py, pw, ph)
    ctx.save()
    ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip()
    ctx.fillStyle = poster.ink
    ctx.save()
    ctx.translate(px + pw * 0.5, py + ph * 0.42)
    ctx.rotate(-0.42)
    ctx.fillRect(-pw, -ph * 0.05 + (1 - ease) * -90, pw * 2, ph * 0.1)
    ctx.fillRect(-pw, ph * 0.12 + (1 - ease) * 90, pw * 2, ph * 0.03)
    ctx.restore()
    drawShape(ctx, poster.shape, px + pw * 0.5, py + ph * 0.4, Math.min(pw, ph) * 0.27 * (0.7 + 0.3 * ease), t, poster)
    ctx.restore()
    ctx.textAlign = 'center'
    ctx.fillStyle = poster.bg === '#f1e6cf' ? '#0d0d0d' : '#f1e6cf'
    ctx.font = `800 ${Math.max(14, Math.round(pw / 14))}px ${FONT}`
    ctx.fillText(poster.ru, px + pw / 2, py + ph * 0.8)
    ctx.font = `700 ${Math.max(9, Math.round(pw / 30))}px ${FONT}`
    ctx.fillText(poster.en, px + pw / 2, py + ph * 0.8 + Math.max(16, pw / 22))
    ctx.globalAlpha = 1
    caption(ctx, w, h, `ПЛАКАТ ${index + 1}/${POSTERS.length} · ГОСИЗДАТ`, 'CLICK OR PRESS ANY KEY TO WAKE CONSOLE')
  },
}

export const SAVER_MODES = { sputnik, radar, cyrillic, posters }
