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

function shade(hex, k) {
  const n = Number.parseInt(hex.slice(1), 16)
  const channel = (shift) => Math.round(((n >> shift) & 255) * k)
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}

function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

function onion(ctx, cx, base, r, color, gold = false) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(cx - r * 0.55, base)
  ctx.bezierCurveTo(cx - r * 1.25, base - r * 0.9, cx - r * 0.2, base - r * 1.5, cx, base - r * 2.2)
  ctx.bezierCurveTo(cx + r * 0.2, base - r * 1.5, cx + r * 1.25, base - r * 0.9, cx + r * 0.55, base)
  ctx.closePath()
  ctx.fill()
  if (gold) {
    ctx.fillStyle = 'rgba(255,240,180,.35)'
    ctx.fillRect(cx - r * 0.35, base - r * 1.2, r * 0.18, r * 0.8)
  }
  ctx.fillStyle = '#c9a24a'
  ctx.fillRect(cx - 0.8, base - r * 2.2 - r * 0.6, 1.6, r * 0.6)
  ctx.fillRect(cx - r * 0.18, base - r * 2.2 - r * 0.42, r * 0.36, 1.4)
}

function star(ctx, cx, cy, r, lit) {
  ctx.save()
  if (lit) { ctx.shadowColor = '#ff2a1a'; ctx.shadowBlur = r * 2.4 }
  ctx.fillStyle = lit ? '#ff3b2a' : '#a3241b'
  ctx.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 === 0 ? r : r * 0.42
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// A Kremlin wall tower: brick shaft, white-stone trim, green tent roof and (on the main ones) a ruby star.
function kremlinTower(ctx, cx, h, { width, height, brick, roof, trim, lit, clock = false, starred = true }) {
  const top = h * (1 - height)
  const shaftTop = top + (h - top) * 0.42
  ctx.fillStyle = brick
  ctx.fillRect(cx - width / 2, shaftTop, width, h - shaftTop)
  ctx.fillRect(cx - width * 0.36, shaftTop - (h - top) * 0.14, width * 0.72, (h - top) * 0.14)
  ctx.fillStyle = trim
  ctx.fillRect(cx - width / 2 - 2, shaftTop - 2, width + 4, 3)
  ctx.fillRect(cx - width * 0.36 - 1, shaftTop - (h - top) * 0.14 - 2, width * 0.72 + 2, 2)
  if (clock) {
    ctx.fillStyle = '#1b2433'
    ctx.beginPath()
    ctx.arc(cx, shaftTop + (h - top) * 0.06, width * 0.26, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#d9b44a'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.fillStyle = roof
  ctx.beginPath()
  ctx.moveTo(cx - width * 0.36, shaftTop - (h - top) * 0.14)
  ctx.lineTo(cx, top + 10)
  ctx.lineTo(cx + width * 0.36, shaftTop - (h - top) * 0.14)
  ctx.closePath()
  ctx.fill()
  if (starred) star(ctx, cx, top + 4, Math.max(5, width * 0.22), lit)
}

// The crenellated Kremlin wall with its swallowtail ("Ghibelline") merlons.
function kremlinWall(ctx, w, h, wallTop, brick, dark) {
  ctx.fillStyle = brick
  ctx.fillRect(0, wallTop, w, h - wallTop)
  const merlon = Math.max(8, w * 0.0075)
  for (let x = 0; x < w; x += merlon * 1.6) {
    ctx.beginPath()
    ctx.moveTo(x, wallTop)
    ctx.lineTo(x, wallTop - merlon * 1.2)
    ctx.lineTo(x + merlon * 0.5, wallTop - merlon * 0.75)
    ctx.lineTo(x + merlon, wallTop - merlon * 1.2)
    ctx.lineTo(x + merlon, wallTop)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = dark
  for (let y = wallTop + 6; y < h; y += 7) ctx.fillRect(0, y, w, 1)
}

function drawFarLayer(ctx, w, h, env, k, night, lowFx) {
  const rand = seeded(1917)
  const stone = shade('#9a9488', k)
  // Panel-block microdistricts on the horizon.
  for (let x = 0; x < w; x += w * (0.03 + rand() * 0.03)) {
    const bw = w * (0.022 + rand() * 0.03)
    const bh = h * (0.32 + rand() * 0.18)
    ctx.fillStyle = shade(rand() > 0.5 ? '#8d939a' : '#a19d92', k * 0.9)
    ctx.fillRect(x, h - bh, bw, bh)
    if (!lowFx) {
      for (let wy = h - bh + 6; wy < h - 4; wy += 7) {
        for (let wx = x + 3; wx < x + bw - 3; wx += 6) {
          const lit = rand() < (night ? env.skyline.windowGlowRatio * 0.8 : 0.05)
          ctx.fillStyle = lit ? 'rgba(255,214,140,.85)' : 'rgba(20,26,34,.28)'
          ctx.fillRect(wx, wy, 2.5, 3)
        }
      }
    }
  }
  // Stalin's "Seven Sisters": stepped wedding-cake towers with a spire and star.
  const sisters = [[0.08, 0.74, 0.07], [0.25, 0.62, 0.05], [0.86, 0.66, 0.055], [0.95, 0.58, 0.045]]
  sisters.forEach(([fx, fh, fw]) => {
    const cx = fx * w
    const bw = fw * w
    const top = h * (1 - fh)
    ctx.fillStyle = stone
    ctx.fillRect(cx - bw * 1.4, h - (h - top) * 0.45, bw * 2.8, (h - top) * 0.45)
    ctx.fillRect(cx - bw * 0.9, h - (h - top) * 0.7, bw * 1.8, (h - top) * 0.3)
    ctx.fillRect(cx - bw * 0.55, h - (h - top) * 0.86, bw * 1.1, (h - top) * 0.18)
    ctx.fillRect(cx - bw * 0.3, h - (h - top) * 0.92, bw * 0.6, (h - top) * 0.07)
    ctx.beginPath()
    ctx.moveTo(cx - bw * 0.22, h - (h - top) * 0.92)
    ctx.lineTo(cx, top + 8)
    ctx.lineTo(cx + bw * 0.22, h - (h - top) * 0.92)
    ctx.fill()
    star(ctx, cx, top + 6, Math.max(4, bw * 0.12), night)
  })
  // The Ostankino TV tower needle far off to the north.
  const ox = 0.68 * w
  ctx.fillStyle = shade('#b9b6ad', k)
  ctx.beginPath()
  ctx.moveTo(ox - w * 0.007, h)
  ctx.lineTo(ox - w * 0.0022, h * 0.12)
  ctx.lineTo(ox + w * 0.0022, h * 0.12)
  ctx.lineTo(ox + w * 0.007, h)
  ctx.fill()
  ctx.fillRect(ox - w * 0.005, h * 0.3, w * 0.01, h * 0.025)
  ctx.fillRect(ox - 1, h * 0.02, 2, h * 0.1)
  if (night) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(ox - 2, h * 0.02, 4, 4) }
}

function drawMiddleLayer(ctx, w, h, k, night) {
  // Grand Kremlin Palace: long cream facade with a green roof.
  const px = 0.27 * w
  const pw = 0.17 * w
  const ptop = h * 0.4
  ctx.fillStyle = shade('#e6d6a8', k)
  ctx.fillRect(px, ptop, pw, h - ptop)
  ctx.fillStyle = shade('#4f7a5a', k)
  ctx.fillRect(px - 4, ptop - h * 0.03, pw + 8, h * 0.03)
  ctx.fillRect(px + pw * 0.42, ptop - h * 0.07, pw * 0.16, h * 0.04)
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 18; col += 1) {
      ctx.fillStyle = night ? (col % 3 ? 'rgba(255,220,150,.75)' : 'rgba(40,40,40,.6)') : shade('#6f6a5d', k)
      ctx.fillRect(px + 8 + col * (pw - 16) / 18, ptop + 14 + row * h * 0.07, (pw - 16) / 36, h * 0.035)
    }
  }
  // Senate with its green dome and the red flag.
  const sx = 0.6 * w
  const stop = h * 0.44
  ctx.fillStyle = shade('#e3cf9b', k)
  ctx.fillRect(sx - w * 0.06, stop, w * 0.12, h - stop)
  ctx.fillStyle = shade('#3f6e52', k)
  ctx.beginPath()
  ctx.ellipse(sx, stop, w * 0.022, h * 0.06, 0, Math.PI, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = shade('#cfcfcf', k)
  ctx.fillRect(sx - 1, stop - h * 0.16, 2, h * 0.1)
  ctx.fillStyle = '#c8102e'
  ctx.fillRect(sx + 1, stop - h * 0.16, w * 0.018, h * 0.035)
  ctx.fillStyle = '#f2c84b'
  ctx.fillRect(sx + 4, stop - h * 0.153, 4, 4)
  // Cathedral Square: golden onion domes.
  const cathedrals = [[0.5, 0.38, 13, true], [0.53, 0.4, 10, true], [0.47, 0.41, 9, true], [0.555, 0.43, 8, false]]
  cathedrals.forEach(([fx, top, r, gold]) => {
    const cx = fx * w
    ctx.fillStyle = shade('#efe9dc', k)
    ctx.fillRect(cx - r * 1.2, h * top, r * 2.4, h * (1 - top))
    onion(ctx, cx, h * top, r, gold ? shade('#e0b13c', Math.max(k, 0.55)) : shade('#3c5b4a', k), gold)
  })
  // Ivan the Great Bell Tower, the tallest thing inside the walls.
  const bx = 0.445 * w
  const btop = h * 0.13
  ctx.fillStyle = shade('#f1ede2', k)
  const tiers = [[0.022, 1, 0.55], [0.018, 0.55, 0.38], [0.014, 0.38, 0.27]]
  tiers.forEach(([half, from, to]) => {
    const yFrom = btop + (h - btop) * (1 - from)
    const yTo = btop + (h - btop) * (1 - to)
    ctx.fillRect(bx - half * w, yTo, half * w * 2, yFrom - yTo)
    ctx.fillStyle = shade('#c9c2b0', k)
    ctx.fillRect(bx - half * w - 2, yTo, half * w * 2 + 4, 3)
    ctx.fillStyle = shade('#f1ede2', k)
  })
  ctx.fillStyle = shade('#1f2630', k)
  for (let i = 0; i < 3; i += 1) ctx.fillRect(bx - w * 0.006, btop + (h - btop) * (0.5 + i * 0.12), w * 0.012, h * 0.035)
  ctx.fillStyle = shade('#f1ede2', k)
  ctx.fillRect(bx - w * 0.01, btop + (h - btop) * 0.12, w * 0.02, (h - btop) * 0.62)
  onion(ctx, bx, btop + (h - btop) * 0.12, w * 0.012, shade('#e7b93f', Math.max(k, 0.6)), true)
}

function drawNearLayer(ctx, w, h, k, night, lowFx) {
  const brick = shade('#9c2f22', night ? 0.5 : k)
  const dark = shade('#5a1912', night ? 0.6 : k)
  const roof = shade('#2f5a43', night ? 0.55 : k)
  const trim = shade('#efe6d4', night ? 0.6 : k)
  const wallTop = h * 0.5
  kremlinWall(ctx, w, h, wallTop, brick, dark)
  const towers = [
    { x: 0.05, width: 0.032, height: 0.68 },
    { x: 0.17, width: 0.036, height: 0.7 },
    { x: 0.3, width: 0.03, height: 0.64 },
    { x: 0.44, width: 0.026, height: 0.6, starred: false },
    { x: 0.53, width: 0.03, height: 0.66 },
    { x: 0.64, width: 0.044, height: 0.84, clock: true },
    { x: 0.79, width: 0.03, height: 0.66 },
    { x: 0.93, width: 0.036, height: 0.72 },
  ]
  towers.forEach((tower) => kremlinTower(ctx, tower.x * w, h, {
    width: tower.width * w, height: tower.height, brick, roof, trim, lit: night, clock: tower.clock, starred: tower.starred !== false,
  }))
  // St Basil's Cathedral on Red Square, with its striped and checkered onion domes.
  const vx = 0.725 * w
  ctx.fillStyle = shade('#b4432f', night ? 0.55 : k)
  ctx.fillRect(vx - w * 0.04, h * 0.42, w * 0.08, h * 0.58)
  ctx.fillStyle = shade('#e9dcc2', night ? 0.55 : k)
  ctx.fillRect(vx - w * 0.008, h * 0.2, w * 0.016, h * 0.24)
  ctx.fillStyle = roof
  ctx.beginPath()
  ctx.moveTo(vx - w * 0.008, h * 0.2)
  ctx.lineTo(vx, h * 0.1)
  ctx.lineTo(vx + w * 0.008, h * 0.2)
  ctx.fill()
  const domes = [[-0.032, 0.36, 13, '#2e7d4f'], [-0.016, 0.31, 15, '#d4a537'], [0.016, 0.31, 15, '#2f5fa8'], [0.032, 0.36, 13, '#c0392b'], [0, 0.27, 11, '#e0b13c']]
  domes.forEach(([dx, top, r, color]) => {
    const cx = vx + dx * w
    ctx.fillStyle = shade('#d8c7a6', night ? 0.55 : k)
    ctx.fillRect(cx - r * 0.7, h * top, r * 1.4, h * (0.44 - top))
    onion(ctx, cx, h * top, r, shade(color, night ? 0.6 : k), color === '#d4a537' || color === '#e0b13c')
    if (!lowFx) {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'
      ctx.lineWidth = 1.5
      for (let s = -1; s <= 1; s += 1) {
        ctx.beginPath()
        ctx.moveTo(cx + s * r * 0.4, h * top - 2)
        ctx.quadraticCurveTo(cx + s * r * 0.7, h * top - r * 1.2, cx, h * top - r * 2.1)
        ctx.stroke()
      }
    }
  })
  // Floodlights wash the wall warm at night.
  if (night) {
    const wash = ctx.createLinearGradient(0, h, 0, h * 0.3)
    wash.addColorStop(0, 'rgba(255,190,110,.32)')
    wash.addColorStop(1, 'rgba(255,190,110,0)')
    ctx.fillStyle = wash
    ctx.fillRect(0, h * 0.3, w, h * 0.7)
  }
}

export function drawMoscowLayer(ctx, w, h, timePeriod, weather, layerIndex, lowFx) {
  const env = getEnvironmentProfile(timePeriod, weather)
  const night = timePeriod === 'night' || timePeriod === 'dusk'
  const k = (LIGHT[timePeriod] ?? 1) * (weather === 'storm' ? 0.7 : weather === 'rain' || weather === 'snow' ? 0.85 : 1)
  ctx.save()
  ctx.globalAlpha = [0.6, 0.88, 1][layerIndex]
  if (layerIndex === 0) drawFarLayer(ctx, w, h, env, k, night, lowFx)
  else if (layerIndex === 1) drawMiddleLayer(ctx, w, h, k, night)
  else drawNearLayer(ctx, w, h, k, night, lowFx)
  ctx.restore()
  if (weather === 'snow' && layerIndex === 2) {
    // Snow settles on the merlons and tent roofs.
    ctx.fillStyle = 'rgba(245,248,252,.75)'
    const merlon = Math.max(8, w * 0.0075)
    for (let x = 0; x < w; x += merlon * 1.6) ctx.fillRect(x, h * 0.5 - merlon * 1.25, merlon, 3)
  }
  const haze = (weather === 'storm' ? 0.34 : weather === 'snow' ? 0.3 : weather === 'rain' ? 0.2 : 0.05) * [1, 0.7, 0.4][layerIndex] + [0.18, 0.08, 0.015][layerIndex]
  const gradient = ctx.createLinearGradient(0, h * 0.4, 0, h)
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
