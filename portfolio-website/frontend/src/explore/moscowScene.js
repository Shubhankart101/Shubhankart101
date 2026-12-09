// Canvas painters for the Moscow office: the view across the river to the Kremlin, and the Soviet
// ministry's wall props. Everything is drawn procedurally so the city switch costs no downloads.
import { getEnvironmentProfile } from './secrets.js'
import { MONO_FONT, PIXEL_FONT } from './deskHooks.js'

const LIGHT = { morning: 0.85, day: 1, dusk: 0.62, night: 0.32 }

// The user's Soviet posters (public/posters, 256px wide), hung around the Moscow office.
export const MOSCOW_POSTERS = {
  lenin: { file: 'posters/poster-lenin-banner.jpg', aspect: 388 / 256 },
  peace: { file: 'posters/poster-name-of-peace.jpg', aspect: 363 / 256 },
  sputnik: { file: 'posters/poster-sputnik-october.jpg', aspect: 364 / 256 },
  motherland: { file: 'posters/poster-defend-motherland.jpg', aspect: 360 / 256 },
  mayDay: { file: 'posters/poster-may-day.jpg', aspect: 368 / 256 },
  progress: { file: 'posters/poster-peace-progress.jpg', aspect: 502 / 256 },
}

export function shade(hex, k) {
  const n = Number.parseInt(hex.slice(1), 16)
  const channel = (shift) => Math.min(255, Math.round(((n >> shift) & 255) * k))
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}

export function rgba(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

export function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

function star(ctx, cx, cy, r, lit, color = null) {
  ctx.save()
  if (lit && !color) { ctx.shadowColor = '#ff2a1a'; ctx.shadowBlur = r * 2.6 }
  ctx.fillStyle = color ?? (lit ? '#ff3b2a' : '#a3241b')
  ctx.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 === 0 ? r : r * 0.42
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
  if (!color) {
    ctx.shadowBlur = 0
    ctx.strokeStyle = '#d9b44a'
    ctx.lineWidth = Math.max(0.8, r * 0.1)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- Painting helpers (light falls from the left, the afternoon sun over Zamoskvorechye) ----------

export function boxShade(ctx, x, width, top, bottom, color, k, split = 0.6) {
  ctx.fillStyle = shade(color, k)
  ctx.fillRect(x, top, width * split, bottom - top)
  ctx.fillStyle = shade(color, k * 0.7)
  ctx.fillRect(x + width * split, top, width * (1 - split), bottom - top)
}

export function roundShade(ctx, x, width, top, bottom, color, k) {
  const g = ctx.createLinearGradient(x, 0, x + width, 0)
  g.addColorStop(0, shade(color, k * 0.66))
  g.addColorStop(0.32, shade(color, k * 1.06))
  g.addColorStop(0.7, shade(color, k * 0.8))
  g.addColorStop(1, shade(color, k * 0.52))
  ctx.fillStyle = g
  ctx.fillRect(x, top, width, bottom - top)
}

export function archWindow(ctx, x, y, halfWidth, height) {
  ctx.beginPath()
  ctx.moveTo(x - halfWidth, y + height)
  ctx.lineTo(x - halfWidth, y + halfWidth)
  ctx.arc(x, y + halfWidth, halfWidth, Math.PI, 0)
  ctx.lineTo(x + halfWidth, y + height)
  ctx.closePath()
  ctx.fill()
}

function onionPath(ctx, cx, base, r) {
  ctx.beginPath()
  ctx.moveTo(cx - r * 0.55, base)
  ctx.bezierCurveTo(cx - r * 1.25, base - r * 0.9, cx - r * 0.2, base - r * 1.5, cx, base - r * 2.2)
  ctx.bezierCurveTo(cx + r * 0.2, base - r * 1.5, cx + r * 1.25, base - r * 0.9, cx + r * 0.55, base)
  ctx.closePath()
}

const GOLD = { color: '#d6a636' }
const SILVER = { color: '#b9bec4' }

// An onion dome lit from the left; St Basil's domes get their spiral, chequer, zigzag or ribbed paint.
function onionDome(ctx, cx, base, r, { color, color2 = color, pattern = 'plain', k = 1, cross = true }) {
  ctx.save()
  onionPath(ctx, cx, base, r)
  ctx.clip()
  ctx.fillStyle = shade(color, k)
  ctx.fillRect(cx - r * 1.4, base - r * 2.3, r * 2.8, r * 2.4)
  ctx.strokeStyle = shade(color2, k)
  ctx.fillStyle = shade(color2, k)
  if (pattern === 'spiral') {
    ctx.lineWidth = r * 0.26
    for (let i = -4; i <= 4; i += 1) {
      const x = cx + i * r * 0.55
      ctx.beginPath()
      ctx.moveTo(x - r, base + 2)
      ctx.quadraticCurveTo(x, base - r * 1.1, x + r * 0.7, base - r * 2.3)
      ctx.stroke()
    }
  } else if (pattern === 'check') {
    const cell = r * 0.36
    for (let row = 0; row * cell < r * 2.3; row += 1) {
      for (let col = -5; col <= 5; col += 1) {
        if (Math.abs(row + col) % 2 === 0) ctx.fillRect(cx + col * cell, base - (row + 1) * cell, cell, cell)
      }
    }
  } else if (pattern === 'zigzag') {
    ctx.lineWidth = r * 0.16
    for (let y = base - r * 0.3; y > base - r * 2.3; y -= r * 0.42) {
      ctx.beginPath()
      let up = 0
      for (let x = cx - r * 1.3; x <= cx + r * 1.3; x += r * 0.26) {
        ctx.lineTo(x, y - up * r * 0.2)
        up = 1 - up
      }
      ctx.stroke()
    }
  } else if (pattern === 'ribbed') {
    ctx.lineWidth = r * 0.14
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath()
      ctx.moveTo(cx + i * r * 0.32, base + 2)
      ctx.quadraticCurveTo(cx + i * r * 0.42, base - r * 1.2, cx, base - r * 2.25)
      ctx.stroke()
    }
  }
  const light = ctx.createLinearGradient(cx - r * 1.2, 0, cx + r * 1.2, 0)
  light.addColorStop(0, 'rgba(0,0,0,.22)')
  light.addColorStop(0.32, 'rgba(255,250,225,.45)')
  light.addColorStop(0.55, 'rgba(255,250,225,0)')
  light.addColorStop(1, 'rgba(0,0,0,.5)')
  ctx.fillStyle = light
  ctx.fillRect(cx - r * 1.4, base - r * 2.3, r * 2.8, r * 2.4)
  ctx.restore()
  if (cross) {
    const bar = Math.max(1, r * 0.1)
    ctx.fillStyle = shade('#d9b44a', Math.max(k, 0.65))
    ctx.fillRect(cx - bar / 2, base - r * 2.95, bar, r * 0.8)
    ctx.fillRect(cx - r * 0.24, base - r * 2.75, r * 0.48, bar)
  }
}

function drum(ctx, cx, top, bottom, half, color, k, s) {
  roundShade(ctx, cx - half, half * 2, top, bottom, color, k)
  if (bottom - top > 8 * s) {
    ctx.fillStyle = 'rgba(24,20,18,.6)'
    for (let i = -1; i <= 1; i += 1) archWindow(ctx, cx + i * half * 0.52, top + (bottom - top) * 0.28, Math.max(0.8, half * 0.13), (bottom - top) * 0.46)
  }
  ctx.fillStyle = shade('#f4efe2', k)
  ctx.fillRect(cx - half - s, top - 1.5 * s, half * 2 + 2 * s, 1.5 * s)
}

function domedChapel(ctx, cx, drumBottom, domeBase, r, dome, k, s) {
  drum(ctx, cx, domeBase, drumBottom, r * 0.62, dome.drum ?? '#efe8d8', k, s)
  onionDome(ctx, cx, domeBase, r, { ...dome, k: dome === GOLD ? Math.max(k, 0.7) : k })
}

// Tiled tent roof with its rows of little dormers (слуховые окна).
function tentRoof(ctx, cx, base, half, top, color, k, s, snow = false) {
  ctx.fillStyle = shade(color, k * 1.05)
  ctx.beginPath()
  ctx.moveTo(cx - half, base)
  ctx.lineTo(cx, top)
  ctx.lineTo(cx, base)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = shade(color, k * 0.64)
  ctx.beginPath()
  ctx.moveTo(cx, base)
  ctx.lineTo(cx, top)
  ctx.lineTo(cx + half, base)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = snow ? 'rgba(245,248,252,.7)' : 'rgba(0,0,0,.16)'
  ctx.lineWidth = Math.max(1, s)
  for (let i = 1; i < 7; i += 1) {
    const t = i / 7
    const y = base - (base - top) * t
    const hw = half * (1 - t)
    ctx.beginPath()
    ctx.moveTo(cx - hw, y)
    ctx.lineTo(cx + (snow ? 0 : hw), y)
    ctx.stroke()
  }
  if (half < 7 * s) return
  const rows = [[0.2, 2], [0.48, 1]]
  rows.forEach(([t, count]) => {
    const y = base - (base - top) * t
    const hw = half * (1 - t)
    const d = Math.max(2, half * 0.15 * (1 - t))
    for (let i = 0; i < count; i += 1) {
      const x = count === 1 ? cx - hw * 0.35 : cx - hw * (0.6 - i * 0.75)
      ctx.fillStyle = shade('#efe6d4', k)
      ctx.beginPath()
      ctx.moveTo(x - d, y)
      ctx.lineTo(x, y - d * 1.9)
      ctx.lineTo(x + d, y)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(25,20,18,.75)'
      ctx.fillRect(x - d * 0.35, y - d * 0.95, d * 0.7, d * 0.95)
    }
  })
}

// Swallowtail ("Ghibelline") merlons, each with its loophole and a shaded return.
function merlons(ctx, x0, x1, base, mw, mh, brick, k, snow = false) {
  const step = mw * 1.55
  for (let x = x0; x + mw <= x1 + 0.5; x += step) {
    ctx.fillStyle = shade(brick, k)
    ctx.beginPath()
    ctx.moveTo(x, base)
    ctx.lineTo(x, base - mh)
    ctx.lineTo(x + mw * 0.5, base - mh * 0.6)
    ctx.lineTo(x + mw, base - mh)
    ctx.lineTo(x + mw, base)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = shade(brick, k * 0.66)
    ctx.fillRect(x + mw * 0.74, base - mh * 0.86, mw * 0.26, mh * 0.86)
    if (mh > 9) {
      ctx.fillStyle = 'rgba(25,6,4,.55)'
      ctx.fillRect(x + mw * 0.42, base - mh * 0.45, mw * 0.16, mh * 0.3)
    }
    if (snow) {
      ctx.fillStyle = 'rgba(245,248,252,.85)'
      ctx.fillRect(x, base - mh - 1, mw * 0.38, 2)
      ctx.fillRect(x + mw * 0.62, base - mh - 1, mw * 0.38, 2)
    }
  }
}

// Overhanging machicolations with a white-stone belt and merlons on top of a tower shaft.
function crown(ctx, x, width, y, c) {
  const { brick, trim, k, s } = c
  const over = 3 * s
  ctx.fillStyle = shade(brick, k * 0.92)
  ctx.fillRect(x - over, y - 7 * s, width + over * 2, 7 * s)
  ctx.fillStyle = 'rgba(0,0,0,.38)'
  for (let i = x - over + 2 * s; i < x + width + over - 3 * s; i += 6 * s) ctx.fillRect(i, y - 2.5 * s, 3 * s, 2.5 * s)
  ctx.fillStyle = shade(trim, k * 0.95)
  ctx.fillRect(x - over, y - 7 * s, width + over * 2, 1.3 * s)
  merlons(ctx, x - over, x + width + over, y - 7 * s, 5 * s, 7 * s, brick, k, c.snow)
}

function clockFace(ctx, cx, cy, r, k, s) {
  ctx.fillStyle = shade('#f1ead6', k)
  ctx.beginPath()
  ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = shade('#1d2b4c', Math.max(k, 0.55))
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d9b44a'
  ctx.lineWidth = Math.max(1, s * 1.2)
  ctx.stroke()
  ctx.fillStyle = '#e3c25a'
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6
    ctx.fillRect(cx + Math.cos(a) * r * 0.78 - 0.6 * s, cy + Math.sin(a) * r * 0.78 - 0.6 * s, 1.2 * s, 1.2 * s)
  }
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + r * 0.42, cy - r * 0.25)
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx - r * 0.1, cy - r * 0.72)
  ctx.stroke()
}

// A Kremlin tower: brick shaft (square or round), machicolated crown, stacked tiers, a tiled tent with
// a little lookout lantern, then a ruby star or a gilded weather-vane.
function kremlinTower(ctx, cx, p, c) {
  const { k, s, brick, roof, trim } = c
  const half = (p.width * s) / 2
  if (p.round) roundShade(ctx, cx - half, half * 2, p.shaftTop, p.base, brick, k)
  else boxShade(ctx, cx - half, half * 2, p.shaftTop, p.base, brick, k)
  ctx.fillStyle = 'rgba(28,8,6,.6)'
  for (let y = p.shaftTop + 16 * s; y < p.base - 12 * s; y += 24 * s) {
    ctx.fillRect(cx - half * 0.4, y, 1.6 * s, 7 * s)
    ctx.fillRect(cx + half * 0.25, y + 9 * s, 1.6 * s, 7 * s)
  }
  crown(ctx, cx - half, half * 2, p.shaftTop, c)
  let y = p.shaftTop - 14 * s
  let tierHalf = half * 0.8
  for (const [frac, height, kind] of p.tiers ?? []) {
    tierHalf = half * frac
    const top = y - height * s
    if (kind === 'octagon') roundShade(ctx, cx - tierHalf, tierHalf * 2, top, y, brick, k)
    else boxShade(ctx, cx - tierHalf, tierHalf * 2, top, y, brick, k)
    ctx.fillStyle = shade(trim, k)
    ctx.fillRect(cx - tierHalf - s, top, tierHalf * 2 + 2 * s, 2 * s)
    ctx.fillRect(cx - tierHalf, top, 1.4 * s, y - top)
    ctx.fillRect(cx + tierHalf - 1.4 * s, top, 1.4 * s, y - top)
    if (kind === 'clock') {
      clockFace(ctx, cx - tierHalf * 0.08, (top + y) / 2, Math.min(tierHalf * 0.6, (y - top) * 0.36), k, s)
    } else {
      const aw = Math.max(1.5 * s, tierHalf * 0.2)
      ctx.fillStyle = shade(trim, k)
      archWindow(ctx, cx - tierHalf * 0.2, top + (y - top) * 0.22, aw + s, (y - top) * 0.62)
      ctx.fillStyle = 'rgba(20,12,10,.82)'
      archWindow(ctx, cx - tierHalf * 0.2, top + (y - top) * 0.22 + s, aw, (y - top) * 0.62 - s)
    }
    if (p.pinnacles) {
      for (const side of [-1, 1]) {
        const px = cx + side * tierHalf
        ctx.fillStyle = shade(trim, k)
        ctx.beginPath()
        ctx.moveTo(px - 2 * s, top)
        ctx.lineTo(px, top - 11 * s)
        ctx.lineTo(px + 2 * s, top)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#d9b44a'
        ctx.fillRect(px - 0.8 * s, top - 13 * s, 1.6 * s, 2.5 * s)
      }
    }
    y = top
  }
  const tentHalf = tierHalf * 1.12
  tentRoof(ctx, cx, y, tentHalf, p.tentTop, roof, k, s, c.snow)
  const lw = Math.max(2 * s, tentHalf * 0.2)
  boxShade(ctx, cx - lw, lw * 2, p.tentTop - 4 * s, p.tentTop + 6 * s, brick, k)
  ctx.fillStyle = shade(trim, k)
  ctx.fillRect(cx - lw - s, p.tentTop - 5 * s, lw * 2 + 2 * s, 1.5 * s)
  tentRoof(ctx, cx, p.tentTop - 5 * s, lw * 1.15, p.tentTop - 17 * s, roof, k, s)
  const tip = p.tentTop - 17 * s
  ctx.fillStyle = shade('#c9a24a', Math.max(k, 0.6))
  if (p.top === 'star') {
    const r = (p.starSize ?? 8) * s
    ctx.fillRect(cx - 0.6 * s, tip - 5 * s, 1.2 * s, 5 * s)
    star(ctx, cx, tip - 5 * s - r * 0.85, r, c.night)
  } else {
    ctx.fillRect(cx - 0.6 * s, tip - 13 * s, 1.2 * s, 13 * s)
    ctx.beginPath()
    ctx.arc(cx, tip - 4 * s, 1.6 * s, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx + 0.6 * s, tip - 13 * s)
    ctx.lineTo(cx + 7 * s, tip - 11.5 * s)
    ctx.lineTo(cx + 0.6 * s, tip - 9 * s)
    ctx.closePath()
    ctx.fill()
  }
}

// The river wall: brick courses, rain-streaking and a long run of merlons.
function kremlinWall(ctx, x0, x1, wallTop, wallBase, c, rand) {
  const { brick, k, s, lowFx } = c
  const g = ctx.createLinearGradient(0, wallTop, 0, wallBase)
  g.addColorStop(0, shade(brick, k * 1.02))
  g.addColorStop(1, shade(brick, k * 0.72))
  ctx.fillStyle = g
  ctx.fillRect(x0, wallTop, x1 - x0, wallBase - wallTop)
  if (!lowFx) {
    ctx.fillStyle = 'rgba(40,10,6,.14)'
    let row = 0
    for (let y = wallTop + 4 * s; y < wallBase; y += 4 * s) {
      ctx.fillRect(x0, y, x1 - x0, 0.8 * s)
      for (let x = x0 + (row % 2) * 5 * s; x < x1; x += 10 * s) ctx.fillRect(x, y - 4 * s, 0.7 * s, 4 * s)
      row += 1
    }
    for (let i = 0; i < 70; i += 1) {
      const x = x0 + rand() * (x1 - x0)
      ctx.fillStyle = `rgba(30,8,4,${0.05 + rand() * 0.08})`
      ctx.fillRect(x, wallTop + 3 * s, (3 + rand() * 14) * s, (wallBase - wallTop) * (0.25 + rand() * 0.6))
    }
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = `rgba(255,190,160,${0.04 + rand() * 0.05})`
      ctx.fillRect(x0 + rand() * (x1 - x0), wallTop + rand() * (wallBase - wallTop) * 0.7, (10 + rand() * 30) * s, (6 + rand() * 14) * s)
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,.25)'
  ctx.fillRect(x0, wallTop, x1 - x0, 2 * s)
  merlons(ctx, x0, x1, wallTop, 8 * s, 12 * s, brick, k, c.snow)
}

function treeLine(ctx, x0, x1, base, c, rand) {
  const { k, s, snow } = c
  for (let x = x0; x < x1; x += (9 + rand() * 13) * s) {
    const r = (9 + rand() * 9) * s
    const cy = base - r * 0.75
    ctx.fillStyle = shade('#3a2c22', k)
    ctx.fillRect(x - s, cy, 2 * s, base - cy)
    ctx.fillStyle = snow ? shade('#6d655c', k) : shade('#2c4527', k)
    ctx.beginPath()
    ctx.arc(x, cy, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = snow ? 'rgba(242,246,250,.75)' : shade('#4b6d3c', k)
    ctx.beginPath()
    ctx.arc(x - r * 0.3, cy - r * 0.32, r * 0.56, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Kremlin embankment: asphalt with Volgas and Moskviches, lamp standards and the granite river wall.
function embankment(ctx, w, roadTop, roadBase, riverTop, c, rand) {
  const { k, s, night, lowFx } = c
  ctx.fillStyle = shade('#56585b', k)
  ctx.fillRect(0, roadTop, w, roadBase - roadTop)
  ctx.fillStyle = 'rgba(235,235,225,.45)'
  for (let x = 0; x < w; x += 26 * s) ctx.fillRect(x, (roadTop + roadBase) / 2, 12 * s, 0.8 * s)
  const colors = ['#2b2f36', '#e8e2d0', '#7a1f1f', '#3d5a7a', '#c9b27a', '#2e4a3a', '#1e1e1e']
  for (let i = 0; i < (lowFx ? 7 : 16); i += 1) {
    const x = rand() * w
    const cw = (15 + rand() * 4) * s
    const lane = rand() > 0.5
    const y = lane ? roadTop + 3 * s : (roadTop + roadBase) / 2 + 2 * s
    ctx.fillStyle = shade(colors[i % colors.length], k)
    ctx.fillRect(x, y + 3 * s, cw, 4 * s)
    ctx.fillRect(x + cw * 0.22, y, cw * 0.52, 3.5 * s)
    ctx.fillStyle = night ? 'rgba(255,220,150,.5)' : 'rgba(160,190,210,.7)'
    ctx.fillRect(x + cw * 0.26, y + 0.8 * s, cw * 0.44, 2 * s)
    ctx.fillStyle = '#111'
    ctx.fillRect(x + cw * 0.15, y + 6.4 * s, 2.4 * s, 1.6 * s)
    ctx.fillRect(x + cw * 0.72, y + 6.4 * s, 2.4 * s, 1.6 * s)
    if (night) {
      ctx.fillStyle = lane ? '#ffefc0' : '#ff3a2a'
      ctx.fillRect(lane ? x + cw - 1.5 * s : x, y + 4 * s, 1.5 * s, 1.5 * s)
    }
  }
  ctx.fillStyle = shade('#8c8079', k)
  ctx.fillRect(0, roadBase, w, riverTop - roadBase)
  ctx.fillStyle = shade('#b4a89e', k)
  ctx.fillRect(0, roadBase, w, 2.5 * s)
  ctx.fillStyle = 'rgba(0,0,0,.16)'
  for (let x = 0; x < w; x += 18 * s) ctx.fillRect(x, roadBase + 3 * s, 0.8 * s, riverTop - roadBase - 3 * s)
  ctx.fillRect(0, (roadBase + riverTop) / 2 + s, w, 0.8 * s)
  const lamps = []
  for (let x = 40 * s; x < w; x += 120 * s) {
    lamps.push(x)
    ctx.fillStyle = shade('#2a2c2e', k)
    ctx.fillRect(x - 0.8 * s, roadBase - 26 * s, 1.6 * s, 26 * s)
    ctx.fillRect(x - 6 * s, roadBase - 26 * s, 12 * s, 1.2 * s)
    for (const side of [-1, 1]) {
      ctx.fillStyle = night ? '#ffe2a0' : shade('#d8d4c8', k)
      ctx.beginPath()
      ctx.arc(x + side * 6 * s, roadBase - 24 * s, 2 * s, 0, Math.PI * 2)
      ctx.fill()
      if (night && !lowFx) {
        const glow = ctx.createRadialGradient(x + side * 6 * s, roadBase - 24 * s, 0, x + side * 6 * s, roadBase - 24 * s, 16 * s)
        glow.addColorStop(0, 'rgba(255,214,140,.55)')
        glow.addColorStop(1, 'rgba(255,214,140,0)')
        ctx.fillStyle = glow
        ctx.fillRect(x + side * 6 * s - 16 * s, roadBase - 40 * s, 32 * s, 32 * s)
      }
    }
  }
  return lamps
}

const RIVER = {
  morning: ['#91a6b8', '#4f6478'],
  day: ['#7f9db6', '#3d566d'],
  dusk: ['#a5807c', '#35334a'],
  night: ['#1c243a', '#070b15'],
}

// The Moskva: sky-tinted water carrying a rippled mirror image of the embankment, wall and towers.
function river(ctx, w, h, top, lamps, c, rand) {
  const { s, night, lowFx, timePeriod } = c
  const tint = RIVER[timePeriod] ?? RIVER.day
  const base = ctx.createLinearGradient(0, top, 0, h)
  base.addColorStop(0, tint[0])
  base.addColorStop(1, tint[1])
  ctx.fillStyle = base
  ctx.fillRect(0, top, w, h - top)
  const span = Math.min(h - top, top)
  const step = lowFx ? 3 : 1
  ctx.save()
  ctx.globalAlpha = night ? 0.6 : 0.42
  for (let dy = 0; dy < span; dy += step) {
    const sy = Math.max(0, top - dy - step)
    const wobble = Math.sin(dy * 0.42) * (1 + dy * 0.05) * s
    ctx.drawImage(ctx.canvas, 0, sy, w, step, wobble, top + dy, w, step)
  }
  ctx.restore()
  const fade = ctx.createLinearGradient(0, top, 0, h)
  fade.addColorStop(0, rgba(tint[1], 0.05))
  fade.addColorStop(1, rgba(tint[1], 0.75))
  ctx.fillStyle = fade
  ctx.fillRect(0, top, w, h - top)
  if (night) {
    for (const x of lamps) {
      for (let y = top + 2 * s; y < h; y += 3 * s) {
        const t = (y - top) / (h - top)
        ctx.fillStyle = `rgba(255,205,120,${0.42 * (1 - t)})`
        ctx.fillRect(x - 3 * s + Math.sin(y * 1.7) * 1.2 * s, y, (2 + rand() * 5) * s, 1.2 * s)
      }
    }
  }
  const glints = lowFx ? 140 : 480
  for (let i = 0; i < glints; i += 1) {
    const t = rand() ** 1.4
    const y = top + 3 * s + t * (h - top - 3 * s)
    const len = (5 + rand() * 18) * (1 + t * 2) * s
    ctx.fillStyle = night ? `rgba(180,200,230,${0.05 + rand() * 0.06})` : `rgba(255,255,255,${0.07 + rand() * 0.12})`
    ctx.fillRect(rand() * w, y, len, Math.max(0.8, s * (0.6 + t)))
    ctx.fillStyle = 'rgba(0,0,0,.08)'
    ctx.fillRect(rand() * w, y + s, len, Math.max(0.8, s * (0.6 + t)))
  }
  ctx.fillStyle = 'rgba(0,0,0,.32)'
  ctx.fillRect(0, top, w, 2 * s)
}

// A white Moskva river tram heading downstream, with its wake.
function riverTram(ctx, x, y, c) {
  const { k, s, night } = c
  ctx.fillStyle = 'rgba(255,255,255,.35)'
  for (let i = 0; i < 6; i += 1) ctx.fillRect(x + 64 * s + i * 14 * s, y + 7 * s + i * 1.2 * s, (24 - i * 2) * s, 0.9 * s)
  ctx.fillStyle = shade('#efeee8', k)
  ctx.beginPath()
  ctx.moveTo(x, y + 2 * s)
  ctx.lineTo(x + 66 * s, y + 2 * s)
  ctx.lineTo(x + 62 * s, y + 9 * s)
  ctx.lineTo(x + 5 * s, y + 9 * s)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = shade('#2f4f7a', k)
  ctx.fillRect(x + 3 * s, y + 6 * s, 60 * s, 1.4 * s)
  boxShade(ctx, x + 12 * s, 44 * s, y - 6 * s, y + 2 * s, '#f4f2ea', k, 0.75)
  ctx.fillStyle = night ? 'rgba(255,224,150,.95)' : 'rgba(40,60,80,.8)'
  for (let i = 0; i < 9; i += 1) ctx.fillRect(x + 14 * s + i * 4.8 * s, y - 4 * s, 3 * s, 3 * s)
  ctx.fillStyle = shade('#c8102e', Math.max(k, 0.6))
  ctx.fillRect(x + 2 * s, y - 8 * s, 0.8 * s, 10 * s)
  ctx.fillRect(x + 2.8 * s, y - 8 * s, 5 * s, 3 * s)
}

// St Basil's on Vasilyevsky Spusk: galleried red base, the central tented church and eight painted domes.
function stBasils(ctx, cx, base, c) {
  const { k, lowFx } = c
  const s = c.s * 1.3
  const red = '#a8432f'
  const white = '#efe6d4'
  const deck = base - 40 * s
  // Separate tented bell tower on the right.
  boxShade(ctx, cx + 62 * s, 16 * s, deck - 56 * s, base, red, k)
  ctx.fillStyle = 'rgba(30,12,8,.7)'
  archWindow(ctx, cx + 70 * s, deck - 50 * s, 3 * s, 12 * s)
  tentRoof(ctx, cx + 70 * s, deck - 56 * s, 9 * s, deck - 100 * s, '#3f6b52', k, s, c.snow)
  onionDome(ctx, cx + 70 * s, deck - 100 * s, 4 * s, { ...GOLD, k: Math.max(k, 0.7) })
  // Galleried base with its arcade.
  boxShade(ctx, cx - 64 * s, 128 * s, deck, base, red, k, 0.62)
  ctx.fillStyle = shade(white, k)
  ctx.fillRect(cx - 64 * s, deck, 128 * s, 2 * s)
  ctx.fillRect(cx - 64 * s, base - 14 * s, 128 * s, 1.5 * s)
  ctx.fillStyle = 'rgba(30,10,8,.6)'
  for (let x = cx - 58 * s; x < cx + 60 * s; x += 10 * s) archWindow(ctx, x, deck + 8 * s, 2.6 * s, 14 * s)
  // Eight chapels with painted onion domes: the back and side ones sit behind the central tent.
  const chapels = [
    [-34, 124, 15, { color: '#d4a537', color2: '#2f6e3f', pattern: 'zigzag' }],
    [34, 124, 15, { color: '#2f5fa8', color2: '#ece4cc', pattern: 'spiral' }],
    [-54, 104, 12, { color: '#2e7d4f', color2: '#e3c04a', pattern: 'spiral' }],
    [54, 104, 12, { color: '#c0392b', color2: '#2e7d4f', pattern: 'check' }],
    [-18, 90, 11, { color: '#3f8a5a', color2: '#e9d27a', pattern: 'ribbed' }],
    [18, 90, 11, { color: '#b3261e', color2: '#f0e6c8', pattern: 'zigzag' }],
  ]
  const chapel = ([dx, height, r, dome]) => {
    const x = cx + dx * s
    const domeBase = base - height * s
    boxShade(ctx, x - r * 0.75 * s, r * 1.5 * s, domeBase + 12 * s, deck, red, k)
    ctx.fillStyle = shade(white, k)
    ctx.beginPath()
    ctx.arc(x, domeBase + 12 * s, r * 0.75 * s, Math.PI, 0)
    ctx.fill()
    drum(ctx, x, domeBase, domeBase + 12 * s, r * 0.6 * s, '#e4d6bc', k, s)
    onionDome(ctx, x, domeBase, r * s, { ...dome, k })
  }
  chapels.slice(0, 4).forEach(chapel)
  // Central church: octagon, ring of kokoshniks, patterned tent and a small gilded cupola.
  boxShade(ctx, cx - 16 * s, 32 * s, deck - 80 * s, deck, red, k)
  ctx.fillStyle = 'rgba(30,10,8,.6)'
  archWindow(ctx, cx - 6 * s, deck - 64 * s, 2.5 * s, 14 * s)
  archWindow(ctx, cx + 5 * s, deck - 64 * s, 2.5 * s, 14 * s)
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = shade(i < 3 ? white : '#d8ccb6', k)
    ctx.beginPath()
    ctx.arc(cx - 13 * s + i * 6.5 * s, deck - 80 * s, 3.4 * s, Math.PI, 0)
    ctx.fill()
  }
  const tentBase = deck - 84 * s
  const tentTop = deck - 172 * s
  tentRoof(ctx, cx, tentBase, 15 * s, tentTop, '#d6c7a6', k, s, c.snow)
  if (!lowFx) {
    ctx.fillStyle = shade('#2f7a4e', k)
    for (let row = 1; row < 7; row += 1) {
      const t = row / 7
      const y = tentBase - (tentBase - tentTop) * t
      const hw = 15 * s * (1 - t)
      for (let x = cx - hw + 2 * s; x < cx + hw - 2 * s; x += 5 * s) {
        ctx.beginPath()
        ctx.moveTo(x, y - 3 * s)
        ctx.lineTo(x + 1.6 * s, y - 5 * s)
        ctx.lineTo(x + 3.2 * s, y - 3 * s)
        ctx.lineTo(x + 1.6 * s, y - 1 * s)
        ctx.closePath()
        ctx.fill()
      }
    }
  }
  drum(ctx, cx, tentTop - 2 * s, tentTop + 6 * s, 3 * s, white, k, s)
  onionDome(ctx, cx, tentTop - 2 * s, 5 * s, { ...GOLD, k: Math.max(k, 0.7) })
  chapels.slice(4).forEach(chapel)
}

// ---------- Far layer: the city beyond, softened by distance ----------

function stalinTower(ctx, cx, top, base, bw, c, rand) {
  const { k, s, night, lowFx, env } = c
  const stone = '#bdb4a2'
  const span = base - top
  const tiers = [[1.6, 0.4], [1.0, 0.62], [0.62, 0.77], [0.4, 0.86], [0.26, 0.91]]
  for (const [wf, hf] of tiers) {
    const t = base - span * hf
    const half = (bw * wf) / 2
    boxShade(ctx, cx - half, half * 2, t, base, stone, k, 0.62)
    ctx.fillStyle = shade('#f4efe2', k)
    ctx.fillRect(cx - half - s, t, half * 2 + 2 * s, 1.5 * s)
    if (!lowFx) {
      for (let y = t + 5 * s; y < base - 3 * s; y += 6 * s) {
        for (let x = cx - half + 3 * s; x < cx + half - 3 * s; x += 5 * s) {
          const glow = rand() < (night ? env.skyline.windowGlowRatio * 0.7 : 0.03)
          ctx.fillStyle = glow ? 'rgba(255,214,140,.85)' : 'rgba(40,44,50,.32)'
          ctx.fillRect(x, y, 2 * s, 3 * s)
        }
      }
    }
    for (const side of [-1, 1]) {
      ctx.fillStyle = shade(stone, k)
      ctx.beginPath()
      ctx.moveTo(cx + side * half - 2 * s, t)
      ctx.lineTo(cx + side * half, t - 7 * s)
      ctx.lineTo(cx + side * half + 2 * s, t)
      ctx.fill()
    }
  }
  const spireBase = base - span * 0.91
  ctx.fillStyle = shade('#d7c48a', k)
  ctx.beginPath()
  ctx.moveTo(cx - bw * 0.08, spireBase)
  ctx.lineTo(cx, top + 10 * s)
  ctx.lineTo(cx + bw * 0.08, spireBase)
  ctx.closePath()
  ctx.fill()
  star(ctx, cx, top + 6 * s, Math.max(3, 5 * s), night)
}

function drawFarLayer(ctx, w, h, c) {
  const { k, s, night, lowFx, env } = c
  const rand = seeded(1917)
  const base = h * 0.68
  for (let x = 0; x < w; x += w * (0.024 + rand() * 0.03)) {
    const bw = w * (0.02 + rand() * 0.028)
    const bh = h * (0.14 + rand() * 0.14)
    boxShade(ctx, x, bw, base - bh, base, rand() > 0.5 ? '#8f959b' : '#a39f94', k * 0.95, 0.72)
    if (!lowFx) {
      for (let wy = base - bh + 5 * s; wy < base - 3 * s; wy += 7 * s) {
        for (let wx = x + 3 * s; wx < x + bw - 3 * s; wx += 6 * s) {
          const glow = rand() < (night ? env.skyline.windowGlowRatio * 0.8 : 0.04)
          ctx.fillStyle = glow ? 'rgba(255,214,140,.85)' : 'rgba(20,26,34,.26)'
          ctx.fillRect(wx, wy, 2.5 * s, 3 * s)
        }
      }
    }
  }
  // Power-station chimneys across the river, smoke drifting east.
  for (const [fx, top] of [[0.575, 0.3], [0.595, 0.27]]) {
    const cx = fx * w
    for (let y = h * top; y < base; y += 10 * s) {
      ctx.fillStyle = shade(Math.round((y - h * top) / (10 * s)) % 2 ? '#d9d4c8' : '#a8342a', k)
      ctx.fillRect(cx - 3.5 * s, y, 7 * s, 10 * s)
    }
    for (let i = 0; i < 9; i += 1) {
      ctx.fillStyle = `rgba(214,218,222,${0.26 - i * 0.025})`
      ctx.beginPath()
      ctx.arc(cx + i * 10 * s, h * top - 6 * s - i * 4 * s, (5 + i * 2.6) * s, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  // Ostankino TV tower far off to the north.
  const ox = 0.665 * w
  ctx.fillStyle = shade('#c3c0b7', k)
  ctx.beginPath()
  ctx.moveTo(ox - 9 * s, base)
  ctx.lineTo(ox - 3 * s, h * 0.12)
  ctx.lineTo(ox + 3 * s, h * 0.12)
  ctx.lineTo(ox + 9 * s, base)
  ctx.closePath()
  ctx.fill()
  ctx.fillRect(ox - 8 * s, h * 0.3, 16 * s, 9 * s)
  ctx.fillRect(ox - 1, h * 0.02, 2, h * 0.1)
  if (night) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(ox - 2 * s, h * 0.02, 4 * s, 4 * s) }
  // Hotel Rossiya: the long white Soviet slab behind St Basil's.
  boxShade(ctx, w * 0.885, w * 0.115, h * 0.5, base, '#d9d6cc', k, 0.85)
  for (let y = h * 0.5 + 5 * s; y < base; y += 6 * s) {
    for (let x = w * 0.888; x < w; x += 5 * s) {
      ctx.fillStyle = night && rand() < 0.5 ? 'rgba(255,214,140,.85)' : 'rgba(40,48,56,.35)'
      ctx.fillRect(x, y, 3 * s, 3 * s)
    }
  }
  // Stalin's "Seven Sisters": Hotel Ukraina, the Foreign Ministry, Moscow University and Kotelnicheskaya.
  const sisters = [[0.045, 0.2, 0.05], [0.18, 0.25, 0.046], [0.31, 0.36, 0.03], [0.965, 0.22, 0.045]]
  sisters.forEach(([fx, top, fw]) => stalinTower(ctx, fx * w, h * top, base, fw * w, c, rand))
}

// ---------- Middle layer: palaces and cathedrals inside the walls ----------

function sovietFlag(ctx, x, poleTop, poleLength, fw, fh, c) {
  const { k, s } = c
  ctx.fillStyle = shade('#d8d4c8', k)
  ctx.fillRect(x - 0.7 * s, poleTop, 1.4 * s, poleLength)
  ctx.fillStyle = shade('#c8102e', Math.max(k, 0.6))
  ctx.beginPath()
  ctx.moveTo(x, poleTop)
  ctx.quadraticCurveTo(x + fw * 0.5, poleTop - fh * 0.2, x + fw, poleTop + fh * 0.1)
  ctx.lineTo(x + fw, poleTop + fh * 1.1)
  ctx.quadraticCurveTo(x + fw * 0.5, poleTop + fh * 0.8, x, poleTop + fh)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  ctx.fillRect(x + fw * 0.45, poleTop - fh * 0.1, fw * 0.25, fh * 1.05)
  star(ctx, x + fw * 0.2, poleTop + fh * 0.22, fh * 0.1, false, '#f2c84b')
  ctx.fillStyle = '#f2c84b'
  ctx.fillRect(x + fw * 0.14, poleTop + fh * 0.36, fh * 0.16, fh * 0.12)
}

function windowRow(ctx, x0, x1, y, height, bay, c, rand, arched = true) {
  const { k, s, night } = c
  for (let x = x0 + bay / 2; x < x1 - bay * 0.3; x += bay) {
    const hw = Math.max(1.2 * s, bay * 0.2)
    ctx.fillStyle = shade('#f7f1e2', k)
    if (arched) archWindow(ctx, x, y - s, hw + s, height + 2 * s)
    else ctx.fillRect(x - hw - s, y - s, hw * 2 + 2 * s, height + 2 * s)
    ctx.fillStyle = night && rand() < 0.55 ? 'rgba(255,214,140,.92)' : shade('#3c4650', k)
    if (arched) archWindow(ctx, x, y, hw, height)
    else ctx.fillRect(x - hw, y, hw * 2, height)
  }
}

function grandPalace(ctx, x0, x1, roofLine, base, c, rand) {
  const { k, s } = c
  const facade = '#e9d59f'
  const width = x1 - x0
  // Terem Palace's cluster of little gilded domes peeking over the roof behind.
  for (let i = 0; i < 9; i += 1) {
    const cx = x0 + width * 0.66 + i * 7 * s
    const domeBase = roofLine - (16 + (i % 3) * 5) * s
    domedChapel(ctx, cx, roofLine, domeBase, (3.5 + (i % 2)) * s, GOLD, k, s)
  }
  boxShade(ctx, x0, width, roofLine, base, facade, k, 0.95)
  ctx.fillStyle = shade('#f7f1e2', k)
  const bays = 26
  const bay = (width * 0.95) / bays
  for (let i = 0; i <= bays; i += 1) ctx.fillRect(x0 + i * bay - 0.6 * s, roofLine + 3 * s, 1.2 * s, base - roofLine)
  windowRow(ctx, x0, x0 + width * 0.95, roofLine + 9 * s, 20 * s, bay, c, rand)
  windowRow(ctx, x0, x0 + width * 0.95, roofLine + 40 * s, 16 * s, bay, c, rand)
  ctx.fillStyle = shade('#f7f1e2', k)
  ctx.fillRect(x0 - 2 * s, roofLine - 2 * s, width + 4 * s, 3 * s)
  ctx.fillRect(x0, roofLine + 34 * s, width, 2 * s)
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  ctx.fillRect(x0, roofLine + 1 * s, width, 2.5 * s)
  ctx.fillStyle = shade('#5d8470', k)
  ctx.beginPath()
  ctx.moveTo(x0 - 2 * s, roofLine - 2 * s)
  ctx.lineTo(x0 + 10 * s, roofLine - 13 * s)
  ctx.lineTo(x1 - 10 * s, roofLine - 13 * s)
  ctx.lineTo(x1 + 2 * s, roofLine - 2 * s)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.12)'
  for (let x = x0 + 12 * s; x < x1 - 10 * s; x += 7 * s) ctx.fillRect(x, roofLine - 13 * s, 0.8 * s, 11 * s)
  // Central belvedere carrying the state flag.
  const bx = (x0 + x1) / 2
  const bw = width * 0.15
  boxShade(ctx, bx - bw / 2, bw, roofLine - 38 * s, roofLine - 8 * s, facade, k, 0.9)
  windowRow(ctx, bx - bw / 2, bx + bw / 2, roofLine - 32 * s, 16 * s, bw / 5, c, rand)
  ctx.fillStyle = shade('#f7f1e2', k)
  ctx.fillRect(bx - bw / 2 - 2 * s, roofLine - 40 * s, bw + 4 * s, 2.5 * s)
  ctx.fillStyle = shade('#5d8470', k)
  ctx.beginPath()
  ctx.moveTo(bx - bw / 2 - 2 * s, roofLine - 40 * s)
  ctx.lineTo(bx - bw / 2 + 6 * s, roofLine - 48 * s)
  ctx.lineTo(bx + bw / 2 - 6 * s, roofLine - 48 * s)
  ctx.lineTo(bx + bw / 2 + 2 * s, roofLine - 40 * s)
  ctx.closePath()
  ctx.fill()
  sovietFlag(ctx, bx, roofLine - 84 * s, 36 * s, 22 * s, 13 * s, c)
}

// White-stone cathedral: arched zakomary gables, slit windows and gilded or silver domes on drums.
function cathedral(ctx, cx, half, bodyTop, base, domes, c) {
  const { k, s } = c
  const stone = '#eee6d3'
  boxShade(ctx, cx - half, half * 2, bodyTop, base, stone, k, 0.62)
  const bays = 4
  const seg = (half * 2) / bays
  for (let i = 0; i < bays; i += 1) {
    const x = cx - half + seg * (i + 0.5)
    ctx.fillStyle = shade(stone, i < 3 ? k : k * 0.7)
    ctx.beginPath()
    ctx.arc(x, bodyTop, seg / 2, Math.PI, 0)
    ctx.fill()
    ctx.strokeStyle = 'rgba(120,100,70,.35)'
    ctx.lineWidth = Math.max(1, s)
    ctx.stroke()
    ctx.fillStyle = 'rgba(40,34,28,.55)'
    archWindow(ctx, x, bodyTop + 10 * s, 1.6 * s, 12 * s)
  }
  for (const [dx, domeBase, r, dome] of domes) {
    domedChapel(ctx, cx + dx * s, bodyTop - seg * 0.3, domeBase, r * s, dome, k, s)
  }
}

function ivanTheGreat(ctx, cx, h, base, c) {
  const { k, s } = c
  const white = '#f2eee3'
  // Assumption Belfry and the Filaret annex beside the pillar.
  boxShade(ctx, cx + 12 * s, 36 * s, h * 0.47, base, white, k)
  ctx.fillStyle = 'rgba(30,26,22,.75)'
  archWindow(ctx, cx + 22 * s, h * 0.47 + 8 * s, 4 * s, 18 * s)
  archWindow(ctx, cx + 36 * s, h * 0.47 + 8 * s, 4 * s, 18 * s)
  ctx.fillStyle = shade('#f7f3ea', k)
  ctx.fillRect(cx + 10 * s, h * 0.47 - 2 * s, 40 * s, 2.5 * s)
  domedChapel(ctx, cx + 30 * s, h * 0.47, h * 0.47 - 13 * s, 8 * s, GOLD, k, s)
  const tiers = [[19, 0.68, 0.42], [16, 0.42, 0.31], [13, 0.31, 0.235]]
  for (const [half, from, to] of tiers) {
    const yb = h * from
    const yt = h * to
    roundShade(ctx, cx - half * s, half * 2 * s, yt, yb, white, k)
    ctx.fillStyle = shade('#fbf8f0', k)
    ctx.fillRect(cx - half * s - 2 * s, yt - 2 * s, half * 2 * s + 4 * s, 3 * s)
    ctx.fillStyle = 'rgba(0,0,0,.14)'
    ctx.fillRect(cx - half * s, yt + 1 * s, half * 2 * s, 2 * s)
    const archTop = yt + 6 * s
    const archHeight = Math.min(26 * s, (yb - yt) * 0.4)
    for (const i of [-1, 0, 1]) {
      ctx.fillStyle = 'rgba(30,26,22,.78)'
      archWindow(ctx, cx + i * half * 0.55 * s, archTop, half * 0.17 * s, archHeight)
      ctx.fillStyle = shade('#b0843c', Math.max(k, 0.55))
      ctx.beginPath()
      ctx.arc(cx + i * half * 0.55 * s, archTop + half * 0.17 * s + 3 * s, half * 0.11 * s, Math.PI, 0)
      ctx.fill()
    }
  }
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillStyle = shade('#fbf8f0', i > 0 ? k * 0.75 : k)
    ctx.beginPath()
    ctx.arc(cx + i * 4.6 * s, h * 0.235, 2.6 * s, Math.PI, 0)
    ctx.fill()
  }
  drum(ctx, cx, h * 0.175, h * 0.235, 9 * s, white, k, s)
  onionDome(ctx, cx, h * 0.175, 11 * s, { ...GOLD, k: Math.max(k, 0.72) })
}

function drawMiddleLayer(ctx, w, h, c) {
  const { k, s, night } = c
  const rand = seeded(1147)
  const base = h * 0.66
  // Kremlin Presidium (Building 14) and the Senate dome flying the red flag.
  boxShade(ctx, w * 0.665, w * 0.13, h * 0.535, base, '#dcc79c', k, 0.9)
  ctx.fillStyle = shade('#f3ecda', k)
  ctx.fillRect(w * 0.663, h * 0.535 - 2 * s, w * 0.134, 2.5 * s)
  windowRow(ctx, w * 0.665, w * 0.795, h * 0.535 + 6 * s, 11 * s, 9 * s, c, rand, false)
  windowRow(ctx, w * 0.665, w * 0.795, h * 0.535 + 24 * s, 11 * s, 9 * s, c, rand, false)
  boxShade(ctx, w * 0.585, w * 0.08, h * 0.55, base, '#e5cf98', k, 0.9)
  windowRow(ctx, w * 0.585, w * 0.665, h * 0.55 + 6 * s, 10 * s, 9 * s, c, rand, false)
  const sx = w * 0.625
  roundShade(ctx, sx - 22 * s, 44 * s, h * 0.5, h * 0.55, '#e5cf98', k)
  const dome = ctx.createLinearGradient(sx - 26 * s, 0, sx + 26 * s, 0)
  dome.addColorStop(0, shade('#3f6e52', k * 0.8))
  dome.addColorStop(0.35, shade('#5f9472', k * 1.05))
  dome.addColorStop(1, shade('#2b4a38', k * 0.7))
  ctx.fillStyle = dome
  ctx.beginPath()
  ctx.ellipse(sx, h * 0.5, 24 * s, 24 * s, 0, Math.PI, Math.PI * 2)
  ctx.fill()
  roundShade(ctx, sx - 4 * s, 8 * s, h * 0.5 - 34 * s, h * 0.5 - 22 * s, '#e5cf98', k)
  sovietFlag(ctx, sx, h * 0.5 - 76 * s, 44 * s, 30 * s, 18 * s, c)
  grandPalace(ctx, w * 0.1, w * 0.335, h * 0.45, base, c, rand)
  cathedral(ctx, w * 0.372, 26 * s, h * 0.52, base, [
    [-15, h * 0.47, 6, GOLD], [15, h * 0.47, 6, GOLD], [-7, h * 0.445, 7, GOLD], [7, h * 0.445, 7, GOLD], [0, h * 0.415, 9, GOLD],
  ], c)
  cathedral(ctx, w * 0.54, 36 * s, h * 0.5, base, [
    [-22, h * 0.445, 10, GOLD], [22, h * 0.445, 10, GOLD], [0, h * 0.405, 13, GOLD],
  ], c)
  cathedral(ctx, w * 0.425, 30 * s, h * 0.505, base, [
    [-18, h * 0.455, 8, SILVER], [18, h * 0.455, 8, SILVER], [0, h * 0.42, 11, GOLD],
  ], c)
  ivanTheGreat(ctx, w * 0.478, h, base, c)
  // The Red Square wall climbing to Spasskaya, seen end-on beyond the corner tower.
  const wallTop = h * 0.6
  ctx.fillStyle = shade(c.brick, k * 0.85)
  ctx.fillRect(w * 0.84, wallTop, w * 0.04, base - wallTop)
  merlons(ctx, w * 0.84, w * 0.88, wallTop, 6 * s, 9 * s, c.brick, k * 0.85, c.snow)
  kremlinTower(ctx, w * 0.877, {
    base, shaftTop: h * 0.45, width: 46, pinnacles: true, tentTop: h * 0.17, top: 'star', starSize: 9,
    tiers: [[0.86, 40, 'clock'], [0.7, 30], [0.52, 24, 'octagon']],
  }, c)
  if (night) {
    const wash = ctx.createLinearGradient(0, base, 0, h * 0.1)
    wash.addColorStop(0, `rgba(255,196,120,${c.timePeriod === 'night' ? 0.24 : 0.1})`)
    wash.addColorStop(1, 'rgba(255,196,120,0)')
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
  }
}

// ---------- Near layer: the river wall, St Basil's, the embankment and the Moskva ----------

const RIVER_TOWERS = [
  { x: 0.012, width: 40, shaftTop: 0.48, tiers: [[0.82, 24], [0.66, 20], [0.5, 16, 'octagon']], tentTop: 0.25, top: 'star', starSize: 8 }, // Borovitskaya
  { x: 0.085, width: 62, round: true, shaftTop: 0.43, tiers: [[0.72, 30, 'octagon']], tentTop: 0.19, top: 'star', starSize: 10 }, // Vodovzvodnaya
  { x: 0.225, width: 34, shaftTop: 0.5, tiers: [[0.78, 22]], tentTop: 0.33, top: 'vane' }, // Blagoveshchenskaya
  { x: 0.365, width: 44, shaftTop: 0.49, tiers: [[0.78, 24]], tentTop: 0.29, top: 'vane', gate: true }, // Taynitskaya
  { x: 0.5, width: 28, shaftTop: 0.535, tiers: [], tentTop: 0.4, top: 'vane' }, // First Nameless
  { x: 0.595, width: 32, shaftTop: 0.52, tiers: [[0.8, 20]], tentTop: 0.35, top: 'vane' }, // Second Nameless
  { x: 0.71, width: 36, shaftTop: 0.51, tiers: [[0.82, 18], [0.6, 16, 'octagon']], tentTop: 0.36, top: 'vane' }, // Petrovskaya
  { x: 0.835, width: 42, round: true, shaftTop: 0.45, tiers: [[0.66, 26, 'octagon']], tentTop: 0.2, top: 'vane' }, // Beklemishevskaya
]

function drawNearLayer(ctx, w, h, c) {
  const { k, s, night, snow } = c
  const rand = seeded(1485)
  const wallTop = h * 0.585
  const wallBase = h * 0.705
  const roadTop = h * 0.712
  const roadBase = h * 0.752
  const riverTop = h * 0.79
  const wallEnd = w * 0.835
  // Vasilyevsky Spusk rising towards Red Square.
  ctx.fillStyle = snow ? shade('#e4e8ec', k) : shade('#5c7444', k)
  ctx.beginPath()
  ctx.moveTo(wallEnd, h * 0.665)
  ctx.lineTo(w, h * 0.64)
  ctx.lineTo(w, roadTop)
  ctx.lineTo(wallEnd, roadTop)
  ctx.closePath()
  ctx.fill()
  kremlinWall(ctx, 0, wallEnd, wallTop, roadTop, c, rand)
  for (const tower of RIVER_TOWERS) {
    const cx = tower.x * w
    kremlinTower(ctx, cx, { ...tower, base: roadTop, shaftTop: h * tower.shaftTop, tentTop: h * tower.tentTop }, c)
    if (tower.gate) {
      // Taynitskaya's projecting gate tower (отводная стрельница) with its archway.
      const half = 30 * s
      boxShade(ctx, cx - half, half * 2, wallTop + 6 * s, roadTop, c.brick, k * 0.96)
      crown(ctx, cx - half, half * 2, wallTop + 6 * s, c)
      ctx.fillStyle = 'rgba(25,8,6,.8)'
      archWindow(ctx, cx, wallBase - 26 * s, 8 * s, roadTop - wallBase + 26 * s)
    }
  }
  stBasils(ctx, w * 0.925, h * 0.705, c)
  treeLine(ctx, 0, wallEnd + 20 * s, roadTop, c, rand)
  const lamps = embankment(ctx, w, roadTop, roadBase, riverTop, c, rand)
  river(ctx, w, h, riverTop, lamps, c, rand)
  riverTram(ctx, w * 0.29, riverTop + 34 * s, c)
  if (night) {
    const wash = ctx.createLinearGradient(0, riverTop, 0, h * 0.15)
    wash.addColorStop(0, `rgba(255,190,110,${c.timePeriod === 'night' ? 0.3 : 0.14})`)
    wash.addColorStop(1, 'rgba(255,190,110,0)')
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, w, riverTop)
    ctx.globalCompositeOperation = 'source-over'
  }
}

export function drawMoscowLayer(ctx, w, h, timePeriod, weather, layerIndex, lowFx) {
  const env = getEnvironmentProfile(timePeriod, weather)
  const night = timePeriod === 'night' || timePeriod === 'dusk'
  const weatherK = weather === 'storm' ? 0.7 : weather === 'rain' || weather === 'snow' ? 0.85 : 1
  // Floodlit after dark, so the Kremlin never sinks fully into the night.
  const k = timePeriod === 'night' ? 0.5 * weatherK : (LIGHT[timePeriod] ?? 1) * weatherK
  const c = {
    k, s: h / 640, night, snow: weather === 'snow', lowFx, timePeriod, env,
    brick: '#a1372a', roof: '#3f6b52', trim: '#efe6d4',
  }
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.globalAlpha = layerIndex === 0 ? 0.62 : 1
  if (layerIndex === 0) drawFarLayer(ctx, w, h, c)
  else if (layerIndex === 1) drawMiddleLayer(ctx, w, h, c)
  else drawNearLayer(ctx, w, h, c)
  ctx.restore()
  const haze = (weather === 'storm' ? 0.34 : weather === 'snow' ? 0.3 : weather === 'rain' ? 0.2 : 0.05) * [1, 0.7, 0.4][layerIndex] + [0.18, 0.08, 0.015][layerIndex]
  const gradient = ctx.createLinearGradient(0, h * 0.3, 0, h * 0.8)
  gradient.addColorStop(0, 'rgba(196,206,216,0)')
  gradient.addColorStop(1, `rgba(196,206,216,${haze})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'source-over'
}

// ---------- Ministry wall props ----------

export function drawPlanPoster(ctx, w, h) {
  ctx.fillStyle = '#efe3c4'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#c8102e'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.62)
  ctx.lineTo(w, h * 0.3)
  ctx.lineTo(w, h * 0.48)
  ctx.lineTo(0, h * 0.8)
  ctx.fill()
  ctx.fillStyle = '#111'
  ctx.beginPath()
  ctx.arc(w * 0.3, h * 0.36, w * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#efe3c4'
  ctx.font = `700 26px ${PIXEL_FONT}`
  ctx.textAlign = 'center'
  ;['ПЛАН', 'КОД', 'СБОРКА'].forEach((word, index) => ctx.fillText(word, w * 0.3, h * 0.3 + index * 28))
  ctx.fillStyle = '#111'
  ctx.font = `700 46px ${PIXEL_FONT}`
  ctx.fillText('ДЕВОПС', w / 2, 62)
  ctx.font = `600 16px ${MONO_FONT}`
  ctx.fillText('ВЫПУСК · ЗАПУСК · КОНТРОЛЬ', w / 2, h - 70)
  ctx.fillText('пятилетку — в четыре года!', w / 2, h - 44)
}

export function drawWorkPoster(ctx, w, h) {
  ctx.fillStyle = '#c8102e'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#111'
  ctx.fillRect(0, h * 0.68, w, h * 0.32)
  ctx.fillStyle = '#f2c84b'
  ctx.save()
  ctx.translate(w / 2, h * 0.36)
  ctx.rotate(-0.5)
  ctx.fillRect(-8, -90, 16, 150)
  ctx.fillRect(-46, -100, 92, 26)
  ctx.restore()
  ctx.lineWidth = 16
  ctx.strokeStyle = '#f2c84b'
  ctx.beginPath()
  ctx.arc(w / 2 + 8, h * 0.34, 74, Math.PI * 0.95, Math.PI * 2.25)
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#efe3c4'
  ctx.font = `700 34px ${PIXEL_FONT}`
  ctx.fillText('СНАЧАЛА —', w / 2, h * 0.76)
  ctx.fillText('ЧТОБЫ РАБОТАЛО', w / 2, h * 0.83)
  ctx.font = `600 16px ${MONO_FONT}`
  ctx.fillText('потом — правильно, потом — быстро', w / 2, h * 0.92)
}

export function drawSputnikPoster(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#0e1b3a')
  sky.addColorStop(1, '#27407a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  const rand = seeded(57)
  ctx.fillStyle = '#efe3c4'
  for (let i = 0; i < 70; i += 1) ctx.fillRect(rand() * w, rand() * h * 0.6, 2, 2)
  ctx.strokeStyle = '#f2c84b'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.ellipse(w / 2, h * 0.36, w * 0.36, h * 0.08, -0.35, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#d9d9d9'
  ctx.beginPath()
  ctx.arc(w * 0.72, h * 0.27, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d9d9d9'
  ctx.lineWidth = 2
  for (let a = 0; a < 4; a += 1) {
    ctx.beginPath()
    ctx.moveTo(w * 0.72, h * 0.27)
    ctx.lineTo(w * 0.72 + 70 + a * 6, h * 0.27 + 30 + a * 12)
    ctx.stroke()
  }
  ctx.fillStyle = '#c8102e'
  ctx.fillRect(0, h * 0.64, w, h * 0.36)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#efe3c4'
  ctx.font = `700 78px ${PIXEL_FONT}`
  ctx.fillText('ПУСК!', w / 2, h * 0.8)
  ctx.font = `600 17px ${MONO_FONT}`
  ctx.fillText('v8.0 · прод · сборка зелёная', w / 2, h * 0.92)
}

export function drawMinistryNameplate(ctx, w, h) {
  ctx.fillStyle = '#1d1d1d'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#c9a24a'
  ctx.lineWidth = 4
  ctx.strokeRect(6, 6, w - 12, h - 12)
  ctx.fillStyle = '#e8c766'
  ctx.textAlign = 'center'
  ctx.font = `700 34px ${PIXEL_FONT}`
  ctx.fillText('С. ТАПЛИЯЛ', w / 2, 56)
  ctx.font = `600 18px ${MONO_FONT}`
  ctx.fillText('ГОСПЛАН · ОТДЕЛ ЭВМ · КАБ. 42', w / 2, 92)
}

// The ministry's "board of honour": a red header and framed portraits of the month's best workers.
// The left half is left blank because a real poster is mounted there in 3D.
export function drawHonorBoard(ctx, w, h) {
  ctx.fillStyle = '#8e1b17'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#d6aa4a'
  ctx.lineWidth = 8
  ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = '#f3d27a'
  ctx.textAlign = 'center'
  ctx.font = `700 46px ${PIXEL_FONT}`
  ctx.fillText('ДОСКА ПОЧЁТА', w / 2, 66)
  ctx.font = `600 18px ${MONO_FONT}`
  ctx.fillText('ЛУЧШИЕ РАБОТНИКИ ОТДЕЛА ЭВМ · 1984', w / 2, 96)
  const names = ['Иванова Н.П.', 'Петров А.С.', 'Таплиял С.', 'Сидоров В.И.']
  const cellW = (w * 0.5 - 60) / 2
  const cellH = (h - 150) / 2
  names.forEach((name, i) => {
    const x = w * 0.5 + 20 + (i % 2) * (cellW + 20)
    const y = 120 + Math.floor(i / 2) * (cellH + 10)
    ctx.fillStyle = '#efe6cf'
    ctx.fillRect(x, y, cellW, cellH - 30)
    ctx.fillStyle = '#7d7468'
    ctx.beginPath()
    ctx.arc(x + cellW / 2, y + cellH * 0.3, cellW * 0.17, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(x + cellW / 2, y + cellH - 30, cellW * 0.34, cellH * 0.3, 0, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#f3d27a'
    ctx.font = `600 16px ${MONO_FONT}`
    ctx.fillText(name, x + cellW / 2, y + cellH - 8)
  })
}

export function drawLabourBanner(ctx, w, h) {
  ctx.fillStyle = '#b3121f'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  for (let x = 0; x < w; x += 64) ctx.fillRect(x, 0, 18, h)
  ctx.fillStyle = '#f3d27a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(h * 0.52)}px ${PIXEL_FONT}`
  ctx.fillText('★ СЛАВА ТРУДУ! ★', w / 2, h * 0.54)
}

export function drawWoodPanel(ctx, w, h) {
  const rand = seeded(19)
  ctx.fillStyle = '#6b4329'
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? '40,22,10' : '140,96,60'},${0.05 + rand() * 0.12})`
    ctx.fillRect(0, y, w, 1 + rand() * 2)
  }
  ctx.fillStyle = 'rgba(20,10,4,.55)'
  for (let x = 0; x <= w; x += w / 4) ctx.fillRect(x - 2, 0, 4, h)
}

export function drawRedCarpet(ctx, w, h) {
  const rand = seeded(5)
  ctx.fillStyle = '#7a1a16'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 20000; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,200,150,.06)' : 'rgba(0,0,0,.16)'
    ctx.fillRect(rand() * w, rand() * h, 2, 2)
  }
  ctx.strokeStyle = '#d2a24c'
  ctx.lineWidth = 6
  ctx.strokeRect(24, 24, w - 48, h - 48)
  ctx.strokeStyle = '#1f4d33'
  ctx.lineWidth = 4
  ctx.strokeRect(40, 40, w - 80, h - 80)
  ctx.fillStyle = '#d2a24c'
  for (let x = 70; x < w - 60; x += 56) {
    ctx.beginPath()
    ctx.moveTo(x, h / 2 - 16)
    ctx.lineTo(x + 16, h / 2)
    ctx.lineTo(x, h / 2 + 16)
    ctx.lineTo(x - 16, h / 2)
    ctx.fill()
  }
}
