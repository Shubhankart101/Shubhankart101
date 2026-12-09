// Hand-painted 1989 Manhattan skyline for the New York desk window (three parallax layers).
import { getEnvironmentProfile } from './secrets.js'
import { boxShade, rgba, seeded, shade } from './moscowScene.js'
import { setbackInset } from './skyline.js'

const LIGHT = { morning: 0.86, day: 1, dusk: 0.6, night: 0.3 }
const LAYER_ALPHA = [0.56, 0.9, 1]
// Per-layer window cell (px at 640 tall): further buildings have smaller floors.
const CELL = [[3, 3.6], [4, 4.8], [5.4, 6.6]]

const STYLES = {
  brick: { colors: ['#8b5640', '#7a4a3a', '#9a6a4e', '#6e4636'], trim: '#cdb894', win: 0.72, winW: 0.46, winH: 0.56 },
  limestone: { colors: ['#c9bea6', '#b8ad96', '#d4c8ae', '#a99e88'], trim: '#e8dfca', win: 0.6, winW: 0.4, winH: 0.6 },
  glass: { colors: ['#3e4c58', '#2f3d48', '#4a5662', '#384650'], trim: '#9aa6b0', win: 0.5, winW: 0.86, winH: 0.58 },
  granite: { colors: ['#8d7a72', '#9b8a7e', '#7f716c', '#a39488'], trim: '#c4b6a8', win: 0.66, winW: 0.5, winH: 0.5 },
}

const tiles = new Map()
function windowTile(style, pw, ph) {
  const key = `${style}|${pw.toFixed(2)}|${ph.toFixed(2)}`
  if (tiles.has(key)) return tiles.get(key)
  const st = STYLES[style]
  const tile = document.createElement('canvas')
  tile.width = Math.max(2, Math.round(pw))
  tile.height = Math.max(2, Math.round(ph))
  const t = tile.getContext('2d')
  const tw = tile.width
  const th = tile.height
  if (style === 'glass') {
    // International Style curtain wall: ribbon glazing over pale spandrel panels.
    t.fillStyle = 'rgba(200,214,224,0.22)'
    t.fillRect(0, 0, tw, th)
    t.fillStyle = `rgba(14,24,34,${st.win})`
    t.fillRect(0, 0, tw, th * st.winH)
    t.fillStyle = 'rgba(210,220,228,0.35)'
    t.fillRect(0, 0, Math.max(0.6, tw * 0.1), th * st.winH)
  } else {
    t.fillStyle = `rgba(18,16,16,${st.win})`
    t.fillRect((tw - tw * st.winW) / 2, th * 0.16, tw * st.winW, th * st.winH)
    t.fillStyle = rgba(st.trim, style === 'limestone' ? 0.32 : 0.24)
    t.fillRect((tw - tw * st.winW) / 2 - tw * 0.05, th * (0.16 + st.winH), tw * (st.winW + 0.1), Math.max(0.5, th * 0.1))
    if (style === 'limestone') {
      t.fillStyle = 'rgba(255,250,236,0.16)'
      t.fillRect(0, 0, Math.max(0.6, tw * 0.14), th)
    }
  }
  tiles.set(key, tile)
  return tile
}

function cell(c, layer) {
  return [CELL[layer][0] * c.s, CELL[layer][1] * c.s]
}

// Painted face of one block: lit front, shaded return on the east side, window grid, night office lights.
function facade(ctx, x, top, width, bottom, style, color, c, layer, rand) {
  if (bottom - top < 1 || width < 1) return
  const [pw, ph] = cell(c, layer)
  boxShade(ctx, x, width, top, bottom, color, c.k, 0.82)
  if (!c.lowFx && width > pw * 1.5) {
    const pattern = ctx.createPattern(windowTile(style, pw, ph), 'repeat')
    ctx.save()
    ctx.translate(x, top)
    ctx.globalAlpha *= c.night ? 0.55 : 1
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, width, bottom - top)
    ctx.restore()
  }
  if (style === 'glass' && !c.night) {
    const sheen = ctx.createLinearGradient(x, top, x + width, bottom)
    sheen.addColorStop(0, rgba(c.skyTop, 0.42))
    sheen.addColorStop(0.45, rgba(c.skyMid, 0.18))
    sheen.addColorStop(1, 'rgba(10,20,30,0.2)')
    ctx.fillStyle = sheen
    ctx.fillRect(x, top, width, bottom - top)
  }
  if (c.lights <= 0) return
  const cols = Math.floor(width * 0.82 / pw)
  const rows = Math.floor((bottom - top) / ph)
  const step = c.lowFx ? 2 : 1
  for (let row = 0; row < rows; row += step) {
    // Offices light up a floor at a time, so lit windows cluster into bands.
    const floorOn = rand() < c.lights * 0.75
    const from = Math.floor(rand() * cols * 0.6)
    const to = from + Math.floor(rand() * cols)
    ctx.fillStyle = rand() < 0.62 ? 'rgba(236,240,206,0.86)' : 'rgba(255,214,140,0.9)'
    for (let col = 0; col < cols; col += 1) {
      const lit = floorOn ? col >= from && col <= to && rand() > 0.12 : rand() < c.lights * 0.07
      if (!lit) continue
      const wx = x + col * pw
      ctx.fillRect(wx + pw * 0.24, top + row * ph + ph * 0.2, pw * (style === 'glass' ? 0.8 : 0.5), ph * 0.52)
    }
  }
}

function waterTank(ctx, cx, roof, size, c) {
  const legs = size * 0.9
  ctx.fillStyle = shade('#2a2622', c.k)
  ctx.fillRect(cx - size * 0.42, roof - legs, Math.max(0.8, size * 0.08), legs)
  ctx.fillRect(cx + size * 0.34, roof - legs, Math.max(0.8, size * 0.08), legs)
  ctx.fillRect(cx - size * 0.45, roof - legs * 0.55, size * 0.9, Math.max(0.6, size * 0.05))
  const barrelTop = roof - legs - size * 1.05
  const g = ctx.createLinearGradient(cx - size / 2, 0, cx + size / 2, 0)
  g.addColorStop(0, shade('#5e4430', c.k * 0.8))
  g.addColorStop(0.35, shade('#8a6446', c.k))
  g.addColorStop(1, shade('#3d2c20', c.k))
  ctx.fillStyle = g
  ctx.fillRect(cx - size / 2, barrelTop, size, size * 1.05)
  ctx.fillStyle = shade('#1e1a16', c.k)
  for (let i = 1; i < 4; i += 1) ctx.fillRect(cx - size / 2, barrelTop + size * 0.26 * i, size, Math.max(0.5, size * 0.04))
  ctx.fillStyle = shade('#4a3828', c.k)
  ctx.beginPath()
  ctx.moveTo(cx - size * 0.56, barrelTop)
  ctx.lineTo(cx, barrelTop - size * 0.42)
  ctx.lineTo(cx + size * 0.56, barrelTop)
  ctx.closePath()
  ctx.fill()
}

function tvAntenna(ctx, x, roof, height, c) {
  ctx.strokeStyle = shade('#2c3138', c.k)
  ctx.lineWidth = Math.max(0.7, c.s * 0.9)
  ctx.beginPath()
  ctx.moveTo(x, roof)
  ctx.lineTo(x, roof - height)
  for (let i = 0; i < 3; i += 1) {
    const y = roof - height + i * height * 0.16
    const span = height * (0.22 - i * 0.05)
    ctx.moveTo(x - span, y)
    ctx.lineTo(x + span, y)
  }
  ctx.stroke()
}

function fireEscape(ctx, x, top, width, bottom, c, layer) {
  const [, ph] = cell(c, layer)
  const fx = x + width * 0.5
  const fw = width * 0.3
  ctx.strokeStyle = c.night ? 'rgba(10,10,12,0.75)' : 'rgba(22,20,20,0.7)'
  ctx.lineWidth = Math.max(0.7, c.s * 0.8)
  ctx.beginPath()
  for (let y = top + ph * 2; y < bottom - ph; y += ph * 2) {
    ctx.moveTo(fx, y)
    ctx.lineTo(fx + fw, y)
    ctx.moveTo(fx + fw * 0.15, y)
    ctx.lineTo(fx + fw * 0.85, y + ph * 2)
  }
  ctx.stroke()
}

function crown(ctx, b, x, width, roof, c, color) {
  const st = STYLES[b.style]
  if (b.crown === 'cornice') {
    ctx.fillStyle = shade(st.trim, c.k * 0.85)
    ctx.fillRect(x - c.s, roof - 1.6 * c.s, width + 2 * c.s, 1.6 * c.s)
  } else if (b.crown === 'mech') {
    boxShade(ctx, x + width * 0.22, width * 0.5, roof - 4 * c.s, roof, '#3a4048', c.k, 0.7)
    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    for (let i = 0; i < 4; i += 1) ctx.fillRect(x + width * 0.24, roof - 3.5 * c.s + i * c.s, width * 0.46, 0.4 * c.s)
  } else if (b.crown === 'deco') {
    boxShade(ctx, x + width * 0.18, width * 0.64, roof - 3 * c.s, roof, color, c.k, 0.78)
    boxShade(ctx, x + width * 0.32, width * 0.36, roof - 6 * c.s, roof - 3 * c.s, color, c.k, 0.78)
  } else if (b.crown === 'pyramid') {
    ctx.fillStyle = shade('#5d8a74', c.k * 0.9)
    ctx.beginPath()
    ctx.moveTo(x + width * 0.12, roof)
    ctx.lineTo(x + width * 0.5, roof - width * 0.24)
    ctx.lineTo(x + width * 0.88, roof)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,0.22)'
    ctx.beginPath()
    ctx.moveTo(x + width * 0.5, roof - width * 0.24)
    ctx.lineTo(x + width * 0.88, roof)
    ctx.lineTo(x + width * 0.5, roof)
    ctx.closePath()
    ctx.fill()
  }
}

function drawFiller(ctx, b, w, h, c, index) {
  const rand = seeded(1000 + index * 7 + b.layer * 331)
  const x = b.x * w
  const width = b.width * w
  const height = b.height * h
  const top = h - height
  const color = STYLES[b.style].colors[b.facade]
  const tiers = [0, 0.1, 0.24, 1].map((d) => top + d * height)
  for (let t = 0; t < 3; t += 1) {
    const inset = setbackInset(b, (t === 0 ? 0.05 : t === 1 ? 0.17 : 0.5))
    const sx = x + width * inset
    const sw = width * (1 - inset * 2)
    facade(ctx, sx, tiers[t], sw, tiers[t + 1], b.style, color, c, b.layer, rand)
    if (b.style !== 'glass') {
      ctx.fillStyle = shade(STYLES[b.style].trim, c.k * 0.8)
      ctx.fillRect(sx - 0.6 * c.s, tiers[t], sw + 1.2 * c.s, Math.max(0.8, c.s))
    }
  }
  const roofInset = setbackInset(b, 0)
  const rx = x + width * roofInset
  const rw = width * (1 - roofInset * 2)
  if (b.layer > 0 && !c.lowFx) crown(ctx, b, rx, rw, top, c, color)
  if (b.fireEscape && !c.lowFx) fireEscape(ctx, x, tiers[2], width, h, c, b.layer)
  if (b.waterTank) waterTank(ctx, rx + rw * (0.3 + rand() * 0.4), top, (b.layer === 2 ? 7 : 4.5) * c.s, c)
  if (b.mast) tvAntenna(ctx, rx + rw * 0.8, top, (b.layer === 2 ? 16 : 10) * c.s, c)

  // Lit windows from the shared layout, so OfficeLife's flickering quads always land on a lit pane.
  if (c.lights > 0) {
    const [pw, ph] = cell(c, b.layer)
    ctx.fillStyle = 'rgba(255,222,160,0.9)'
    for (const win of b.windows) {
      if (win.chance < c.glow * 0.92) ctx.fillRect(win.x * w - pw * 0.3, win.y * h - ph * 0.28, pw * 0.6, ph * 0.56)
    }
  }
}

// ---------- 1989 landmarks ----------

function antenna(ctx, x, from, to, c, width = 1.4) {
  ctx.fillStyle = shade('#c4c8cc', c.k)
  ctx.fillRect(x - width * c.s * 0.5, to, width * c.s, from - to)
  ctx.fillStyle = shade('#80868c', c.k)
  ctx.fillRect(x - width * c.s * 1.2, from - (from - to) * 0.3, width * c.s * 2.4, (from - to) * 0.3)
}

function floodlight(ctx, x, top, width, bottom, c, tint = '255,244,220') {
  if (!c.night) return
  const g = ctx.createLinearGradient(0, bottom, 0, top)
  g.addColorStop(0, `rgba(${tint},0)`)
  g.addColorStop(1, `rgba(${tint},0.7)`)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = g
  ctx.fillRect(x, top, width, bottom - top)
  ctx.restore()
}

function worldTradeCenter(ctx, lm, w, h, c) {
  const W = lm.width * w
  const tw = W * 0.4
  const roof = h - lm.height * h
  const rand = seeded(1973)
  const towers = [[lm.x * w - W / 2, roof], [lm.x * w + W / 2 - tw, roof + 2 * c.s]]
  for (const [tx, ty] of towers) {
    const g = ctx.createLinearGradient(tx, 0, tx + tw, 0)
    g.addColorStop(0, shade('#a9b0b8', c.k * 0.92))
    g.addColorStop(0.55, shade('#c8ced4', c.k))
    g.addColorStop(0.62, shade('#7c848c', c.k))
    g.addColorStop(1, shade('#5f666e', c.k))
    ctx.fillStyle = g
    ctx.fillRect(tx, ty, tw, h - ty)
    if (!c.lowFx) {
      // Closely spaced steel columns give the famous pinstripe facade.
      ctx.fillStyle = c.night ? 'rgba(0,0,0,0.25)' : 'rgba(40,48,56,0.28)'
      for (let px = tx + 1.2 * c.s; px < tx + tw; px += 1.6 * c.s) ctx.fillRect(px, ty, 0.6 * c.s, h - ty)
    }
    ctx.fillStyle = shade('#6a7078', c.k)
    for (const band of [0.02, 0.27, 0.53]) ctx.fillRect(tx, ty + (h - ty) * band, tw, 2.2 * c.s)
    if (c.lights > 0) {
      for (let y = ty + 4 * c.s; y < h; y += 3 * c.s) {
        if (rand() > c.lights * 0.7) continue
        const a = rand() * 0.6
        ctx.fillStyle = 'rgba(236,240,210,0.75)'
        ctx.fillRect(tx + tw * a, y, tw * (0.2 + rand() * 0.4), 1.2 * c.s)
      }
    }
  }
  const ax = (lm.x + lm.beacon) * w
  antenna(ctx, ax, roof, h - (lm.height + lm.spire) * h, c, 1.6)
}

function empireState(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  const H = h - roof
  const stone = '#cfc4ae'
  const tiers = [
    [1, roof + H * 0.84, h],
    [0.74, roof + H * 0.2, roof + H * 0.84],
    [0.6, roof + H * 0.09, roof + H * 0.2],
    [0.46, roof, roof + H * 0.09],
  ]
  for (const [scale, top, bottom] of tiers) {
    const tw = W * scale
    facade(ctx, cx - tw / 2, top, tw, bottom, 'limestone', stone, c, 1, rand)
    ctx.fillStyle = c.night ? 'rgba(0,0,0,0.18)' : 'rgba(70,64,56,0.22)'
    ctx.fillRect(cx - tw * 0.12, top, tw * 0.04, bottom - top)
    ctx.fillRect(cx + tw * 0.08, top, tw * 0.04, bottom - top)
  }
  // Art deco crown steps up to the mooring mast and the 1950 TV antenna.
  const steps = [[0.34, 4], [0.25, 4], [0.17, 4]]
  let y = roof
  for (const [scale, sh] of steps) {
    boxShade(ctx, cx - W * scale / 2, W * scale, y - sh * c.s, y, stone, c.k, 0.78)
    if (!c.lowFx) {
      ctx.fillStyle = 'rgba(30,30,36,0.45)'
      for (let i = 1; i < 6; i += 1) ctx.fillRect(cx - W * scale / 2 + (W * scale * i) / 6, y - sh * c.s + c.s, 0.7 * c.s, (sh - 1.5) * c.s)
    }
    y -= sh * c.s
  }
  const mastTop = y - H * 0.09
  const mg = ctx.createLinearGradient(cx - W * 0.07, 0, cx + W * 0.07, 0)
  mg.addColorStop(0, shade('#9ea4aa', c.k))
  mg.addColorStop(0.4, shade('#e2e4e4', c.k))
  mg.addColorStop(1, shade('#6c7278', c.k))
  ctx.fillStyle = mg
  ctx.beginPath()
  ctx.moveTo(cx - W * 0.08, y)
  ctx.lineTo(cx - W * 0.05, mastTop)
  ctx.lineTo(cx + W * 0.05, mastTop)
  ctx.lineTo(cx + W * 0.08, y)
  ctx.closePath()
  ctx.fill()
  antenna(ctx, cx, mastTop, h - (lm.height + lm.spire) * h, c, 1.2)
  floodlight(ctx, cx - W * 0.3, mastTop - 4 * c.s, W * 0.6, roof + H * 0.12, c)
}

function chrysler(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  const H = h - roof
  facade(ctx, cx - W * 0.95, roof + H * 0.42, W * 1.9, h, 'brick', '#b4aca0', c, 1, rand)
  facade(ctx, cx - W / 2, roof, W, roof + H * 0.42, 'limestone', '#c2bcb2', c, 1, rand)
  // Stainless steel eagle gargoyles at the 61st floor.
  ctx.fillStyle = shade('#d8dce0', c.k)
  ctx.fillRect(cx - W * 0.62, roof + H * 0.05, W * 1.24, 1.4 * c.s)
  const crownH = lm.spire * h * 0.5
  const arches = 6
  for (let i = 0; i < arches; i += 1) {
    const r = (W / 2) * (1 - i * 0.14)
    const base = roof - (crownH / arches) * i
    const g = ctx.createLinearGradient(cx - r, 0, cx + r, 0)
    g.addColorStop(0, shade('#aeb4ba', c.k))
    g.addColorStop(0.4, shade('#f2f4f6', c.k))
    g.addColorStop(1, shade('#7a8088', c.k))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(cx, base, r, r * 0.9, 0, Math.PI, 0)
    ctx.closePath()
    ctx.fill()
    // Triangular sunburst windows, lit white after dark.
    ctx.fillStyle = c.night ? 'rgba(255,250,228,0.95)' : 'rgba(30,36,44,0.6)'
    for (let j = -2; j <= 2; j += 1) {
      const a = -Math.PI / 2 + j * 0.42
      const wx = cx + Math.cos(a) * r * 0.72
      const wy = base + Math.sin(a) * r * 0.62
      ctx.beginPath()
      ctx.moveTo(wx - r * 0.08, wy + r * 0.12)
      ctx.lineTo(wx, wy - r * 0.12)
      ctx.lineTo(wx + r * 0.08, wy + r * 0.12)
      ctx.closePath()
      ctx.fill()
    }
  }
  const spireBase = roof - crownH
  const top = h - (lm.height + lm.spire) * h
  ctx.fillStyle = shade('#e6e8ea', c.k)
  ctx.beginPath()
  ctx.moveTo(cx - W * 0.12, spireBase + W * 0.1)
  ctx.lineTo(cx, top)
  ctx.lineTo(cx + W * 0.12, spireBase + W * 0.1)
  ctx.closePath()
  ctx.fill()
}

function woolworth(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  const H = h - roof
  facade(ctx, cx - W, roof + H * 0.46, W * 2, h, 'limestone', '#d6ccb4', c, 0, rand)
  facade(ctx, cx - W / 2, roof + H * 0.1, W, roof + H * 0.46, 'limestone', '#ddd2ba', c, 0, rand)
  facade(ctx, cx - W * 0.36, roof, W * 0.72, roof + H * 0.1, 'limestone', '#ddd2ba', c, 0, rand)
  ctx.fillStyle = shade('#e8e0cc', c.k)
  for (const px of [-0.5, -0.36, 0.36, 0.5]) ctx.fillRect(cx + W * px - 0.7 * c.s, roof - 3 * c.s, 1.4 * c.s, 4 * c.s)
  const top = h - (lm.height + lm.spire) * h
  ctx.fillStyle = shade('#5f927c', c.k)
  ctx.beginPath()
  ctx.moveTo(cx - W * 0.36, roof)
  ctx.lineTo(cx - W * 0.06, top + (roof - top) * 0.3)
  ctx.lineTo(cx, top)
  ctx.lineTo(cx + W * 0.06, top + (roof - top) * 0.3)
  ctx.lineTo(cx + W * 0.36, roof)
  ctx.closePath()
  ctx.fill()
  floodlight(ctx, cx - W * 0.4, top, W * 0.8, roof + H * 0.12, c)
}

function panAm(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  // Faceted octagonal slab: a broad front flanked by two angled faces.
  facade(ctx, cx - W * 0.32, roof, W * 0.64, h, 'granite', '#a8a49c', c, 0, rand)
  boxShade(ctx, cx - W / 2, W * 0.18, roof + 2 * c.s, h, '#8e8a84', c.k * 1.05, 1)
  boxShade(ctx, cx + W * 0.32, W * 0.18, roof + 2 * c.s, h, '#8e8a84', c.k * 0.62, 1)
  ctx.fillStyle = 'rgba(40,40,44,0.35)'
  for (let y = roof + 6 * c.s; y < h; y += 3.2 * c.s) ctx.fillRect(cx - W / 2, y, W, 0.8 * c.s)
  boxShade(ctx, cx - W * 0.22, W * 0.44, roof - 3 * c.s, roof, '#6e6a66', c.k, 0.8)
  ctx.font = `700 ${Math.round(9 * c.s)}px Helvetica, Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = c.night ? '#f4f8ff' : shade('#1d4f9c', c.k)
  if (c.night) { ctx.shadowColor = '#cfe4ff'; ctx.shadowBlur = 6 * c.s }
  ctx.fillText('PAN AM', cx, roof + 3.5 * c.s)
  ctx.shadowBlur = 0
}

function citicorp(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  facade(ctx, cx - W / 2, roof, W, h, 'glass', '#c8ccd0', c, 1, rand)
  // Aluminium spandrels in bright horizontal bands.
  ctx.fillStyle = c.night ? 'rgba(160,168,176,0.25)' : rgba('#e8ecee', 0.55 * c.k)
  for (let y = roof; y < h; y += 4.8 * c.s) ctx.fillRect(cx - W / 2, y + 2.6 * c.s, W, 1.8 * c.s)
  const top = h - (lm.height + lm.spire) * h
  ctx.fillStyle = shade('#d8dcde', c.k)
  ctx.beginPath()
  ctx.moveTo(cx - W / 2, roof)
  ctx.lineTo(cx - W / 2, top)
  ctx.lineTo(cx + W / 2, roof)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.beginPath()
  ctx.moveTo(cx, top + (roof - top) / 2)
  ctx.lineTo(cx + W / 2, roof)
  ctx.lineTo(cx, roof)
  ctx.closePath()
  ctx.fill()
}

function attBuilding(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  facade(ctx, cx - W / 2, roof, W, h, 'granite', '#b48c80', c, 2, rand)
  ctx.fillStyle = c.night ? 'rgba(0,0,0,0.2)' : 'rgba(80,52,46,0.25)'
  for (let px = cx - W / 2 + W / 12; px < cx + W / 2; px += W / 6) ctx.fillRect(px, roof, W * 0.025, h - roof)
  // Philip Johnson's "Chippendale" broken pediment with its round notch.
  const top = h - (lm.height + lm.spire) * h
  ctx.fillStyle = shade('#c09a8c', c.k)
  ctx.beginPath()
  ctx.moveTo(cx - W / 2, roof)
  ctx.lineTo(cx, top)
  ctx.lineTo(cx + W / 2, roof)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,0.2)'
  ctx.beginPath()
  ctx.moveTo(cx, top)
  ctx.lineTo(cx + W / 2, roof)
  ctx.lineTo(cx, roof)
  ctx.closePath()
  ctx.fill()
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.arc(cx, top + (roof - top) * 0.32, W * 0.11, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(cx - W * 0.05, top - 1, W * 0.1, (roof - top) * 0.32)
  ctx.restore()
  floodlight(ctx, cx - W / 2, top, W, roof + (h - roof) * 0.1, c, '255,226,200')
}

function geBuilding(ctx, lm, w, h, c, rand) {
  const cx = lm.x * w
  const W = lm.width * w
  const roof = h - lm.height * h
  const H = h - roof
  // 30 Rock: slim limestone slab whose flanks step down in setbacks.
  const steps = [[1, 0.4], [0.82, 0.24], [0.64, 0.1], [0.5, 0]]
  for (const [scale, from] of steps) {
    facade(ctx, cx - W * scale / 2, roof + H * from, W * scale, h, 'limestone', '#cdc2aa', c, 2, rand)
  }
  ctx.fillStyle = c.night ? 'rgba(0,0,0,0.16)' : 'rgba(70,64,56,0.2)'
  for (let px = cx - W * 0.25; px < cx + W * 0.25; px += W * 0.05) ctx.fillRect(px, roof, W * 0.012, H)
  // RCA became GE in 1988; the red sign on the crown is brand new in 1989.
  ctx.font = `italic 700 ${Math.round(W * 0.22)}px Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = c.night ? '#ff4a3a' : shade('#b8281e', c.k)
  if (c.night) { ctx.shadowColor = '#ff3a2a'; ctx.shadowBlur = 8 * c.s }
  ctx.fillText('GE', cx, roof + W * 0.2)
  ctx.shadowBlur = 0
}

const LANDMARKS = {
  wtc: worldTradeCenter,
  'empire-state': empireState,
  chrysler,
  woolworth,
  'pan-am': panAm,
  citicorp,
  att: attBuilding,
  'ge-building': geBuilding,
}

export function drawNycLayer(ctx, w, h, timePeriod, weather, layout, layerIndex, lowFx) {
  const env = getEnvironmentProfile(timePeriod, weather)
  const night = timePeriod === 'night' || timePeriod === 'dusk'
  const weatherK = weather === 'storm' ? 0.72 : weather === 'rain' || weather === 'snow' ? 0.86 : 1
  const glow = env.skyline.windowGlowRatio
  const c = {
    k: (LIGHT[timePeriod] ?? 1) * weatherK,
    s: h / 640,
    night,
    lowFx,
    glow,
    lights: timePeriod === 'night' ? glow : timePeriod === 'dusk' ? glow * 0.75 : 0,
    skyTop: /^#[0-9a-f]{6}$/i.test(env.sky.top) ? env.sky.top : '#8fb0d0',
    skyMid: /^#[0-9a-f]{6}$/i.test(env.sky.mid) ? env.sky.mid : '#c4d4e2',
  }
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.globalAlpha = LAYER_ALPHA[layerIndex]
  layout.layers[layerIndex].buildings.forEach((building, index) => drawFiller(ctx, building, w, h, c, index))
  const rand = seeded(77 + layerIndex)
  for (const landmark of layout.landmarks) {
    if (landmark.layer === layerIndex) LANDMARKS[landmark.type]?.(ctx, landmark, w, h, c, rand)
  }
  ctx.restore()

  // Atmospheric haze thickens with distance and weather; dusk adds a warm sunset wash.
  const haze = (weather === 'storm' ? 0.34 : weather === 'snow' ? 0.28 : weather === 'rain' ? 0.2 : 0.05) * [1, 0.72, 0.4][layerIndex] + [0.24, 0.1, 0.02][layerIndex]
  const hazeColor = timePeriod === 'night' ? '40,48,66' : timePeriod === 'dusk' ? '214,150,128' : '186,202,218'
  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, `rgba(${hazeColor},${haze * 0.6})`)
  gradient.addColorStop(1, `rgba(${hazeColor},${haze})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
  if (timePeriod === 'dusk') {
    ctx.fillStyle = 'rgba(255,140,90,0.1)'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.globalCompositeOperation = 'source-over'
}
