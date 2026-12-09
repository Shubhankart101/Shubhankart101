import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { formatClock } from '../spotifyHelpers.js'
import { markTextureDirty, MONO_FONT, PIXEL_FONT, useCanvasTexture, useDesk } from './deskHooks.js'
import { Part, Prop, RoundPart } from './kit.jsx'

const INK = '#1d2a12'
const LCD_W = 0.138
const LCD_H = 0.069
const LCD_PX = [512, 256]

function drawLcd(ctx, radio, t) {
  const [w, h] = LCD_PX
  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, radio.soviet ? '#f2c06a' : '#b4d27c')
  gradient.addColorStop(1, radio.soviet ? '#c98a2e' : '#8db158')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(29, 42, 18, .05)'
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h)
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK
  ctx.strokeStyle = INK

  const { track, tracks, index, paused, position, duration, status } = radio
  if (status !== 'ready' || !track) {
    ctx.font = `700 52px ${PIXEL_FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(status === 'loading' ? 'TUNING…' : 'NO SIGNAL', w / 2, h / 2 + 16)
    ctx.textAlign = 'left'
    return
  }

  const count = tracks.length
  const frequency = radio.soviet ? (66.4 + (index * 6.6) / Math.max(1, count - 1)).toFixed(2) : (88.1 + (index * 19.7) / Math.max(1, count - 1)).toFixed(1)
  const blinkOn = paused || Math.floor(t * 1.6) % 2 === 0
  ctx.lineWidth = 3
  ctx.strokeRect(14, 12, 190, 44)
  if (blinkOn) {
    ctx.font = `700 32px ${PIXEL_FONT}`
    ctx.fillText(radio.soviet ? `УКВ ${frequency}` : `ST-FM ${frequency}`, 24, 45)
  }
  ctx.font = `600 18px ${MONO_FONT}`
  ctx.textAlign = 'right'
  ctx.fillText(`${track.badgeText ?? 'ON REPEAT'} · ${String(index + 1).padStart(2, '0')}/${String(count).padStart(2, '0')}`, w - 16, 40)
  ctx.textAlign = 'left'

  // Tuning dial with a red needle on the current station.
  ctx.fillRect(14, 82, w - 28, 2)
  for (let x = 14; x <= w - 14; x += 12) ctx.fillRect(x, x % 60 === 14 ? 68 : 74, 2, x % 60 === 14 ? 14 : 8)
  ctx.fillStyle = '#c8402f'
  ctx.fillRect(14 + (index / Math.max(1, count - 1)) * (w - 32), 62, 4, 24)
  ctx.fillStyle = INK

  // Track name scrolls like a marquee while playing if it does not fit.
  ctx.save()
  ctx.beginPath()
  ctx.rect(14, 96, w - 28, 60)
  ctx.clip()
  ctx.font = `700 46px ${PIXEL_FONT}`
  const nameWidth = ctx.measureText(track.name).width
  const room = w - 28
  let offset = 0
  if (!paused && nameWidth > room) {
    const cycle = nameWidth + 80
    offset = (t * 70) % cycle
    ctx.fillText(track.name, 14 - offset + cycle, 144)
  }
  ctx.fillText(track.name, 14 - offset, 144)
  ctx.restore()
  ctx.font = `500 20px ${MONO_FONT}`
  ctx.fillText(track.artists.length > 42 ? `${track.artists.slice(0, 41)}…` : track.artists, 14, 178)

  // Segmented progress bar and clock.
  const progress = duration ? Math.min(1, position / duration) : 0
  const segments = 22
  for (let s = 0; s < segments; s += 1) {
    ctx.globalAlpha = s / segments < progress ? 1 : 0.16
    ctx.fillRect(14 + s * 16, 198, 12, 16)
  }
  ctx.globalAlpha = 1
  ctx.font = `600 18px ${MONO_FONT}`
  ctx.textAlign = 'right'
  ctx.fillText(`${formatClock(position)}/${formatClock(duration)}`, w - 14, 213)
  ctx.textAlign = 'left'
  ctx.font = `700 20px ${PIXEL_FONT}`
  ctx.fillText(radio.soviet ? (paused ? '❚❚ ПАУЗА · PRESS ▶' : `▶ В ЭФИРЕ · VOL ${Math.round(radio.volume * 100)}%`) : radio.preview ? 'PREVIEW · LOG IN FOR FULL SONGS' : paused ? '❚❚ PAUSED · PRESS ▶' : '▶ ON AIR · FULL TRACK', 14, 244)
  if (!paused) {
    // A little VU meter on the right.
    for (let bar = 0; bar < 8; bar += 1) {
      const level = 0.3 + 0.7 * Math.abs(Math.sin(t * (5 + bar * 1.3) + bar))
      ctx.fillRect(w - 110 + bar * 12, 248 - level * 24, 8, level * 24)
    }
  }
}

// Soviet receivers had no screens: a backlit printed band scale with a sliding red pointer.
const DIAL_W = 0.3
const DIAL_H = 0.05
const DIAL_PX = [1024, 170]
const DIAL_CITIES = ['Москва', 'Ленинград', 'Киев', 'Минск', 'Рига', 'Таллин', 'Вильнюс', 'Тбилиси', 'Ереван', 'Баку', 'Ташкент', 'Алма-Ата']

function drawSovietDial(ctx, radio, t, state) {
  const [w, h] = DIAL_PX
  const glow = ctx.createLinearGradient(0, 0, 0, h)
  glow.addColorStop(0, '#f6e7b8')
  glow.addColorStop(1, '#e8cf8c')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
  const left = 70
  const right = w - 24
  const rows = [['ДВ', 30, 'м', '2000', '1000'], ['СВ', 62, 'м', '570', '187'], ['КВ', 94, 'м', '25', '49'], ['УКВ', 126, 'МГц', '65,8', '74']]
  ctx.textBaseline = 'middle'
  for (const [band, y, unit, from, to] of rows) {
    ctx.fillStyle = band === 'УКВ' ? '#a3221a' : '#3a2a18'
    ctx.font = `700 22px ${MONO_FONT}`
    ctx.textAlign = 'left'
    ctx.fillText(band, 10, y)
    ctx.fillRect(left, y + 9, right - left, 2)
    for (let x = left; x <= right; x += 16) ctx.fillRect(x, y + (x % 80 === left % 80 ? 1 : 5), 2, x % 80 === left % 80 ? 10 : 5)
    ctx.font = `500 15px ${MONO_FONT}`
    ctx.fillText(`${from} ${unit}`, left + 4, y - 8)
    ctx.textAlign = 'right'
    ctx.fillText(to, right, y - 8)
  }
  ctx.fillStyle = '#5a4428'
  ctx.font = `italic 500 14px ${MONO_FONT}`
  ctx.textAlign = 'center'
  DIAL_CITIES.forEach((city, i) => ctx.fillText(city, left + 60 + i * ((right - left - 120) / (DIAL_CITIES.length - 1)), i % 2 ? 46 : 78))

  const count = radio.tracks?.length ?? 0
  const goal = count > 1 ? radio.index / (count - 1) : 0.5
  state.pointer += (goal - state.pointer) * 0.12
  const px = left + 20 + state.pointer * (right - left - 40)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(px + 3, 4, 5, h - 8)
  ctx.fillStyle = '#c4161c'
  ctx.fillRect(px - 2, 4, 5, h - 8)

  // Station strip: what Радио «Маяк» is airing, typed like a programme card.
  ctx.fillStyle = 'rgba(58,42,24,0.12)'
  ctx.fillRect(0, h - 26, w, 26)
  ctx.fillStyle = '#2a1c10'
  ctx.font = `700 18px ${MONO_FONT}`
  ctx.textAlign = 'left'
  const name = radio.status === 'ready' && radio.track ? radio.track.name : radio.status === 'loading' ? 'настройка…' : 'нет сигнала'
  ctx.fillText(`«МАЯК» · ${name}`.slice(0, 64), 10, h - 12)
  ctx.textAlign = 'right'
  ctx.fillText(radio.paused ? 'ПАУЗА' : `▶ ГРОМК. ${Math.round((radio.volume ?? 1) * 100)}%`, w - 10, h - 12)
  if (!radio.paused) {
    ctx.fillStyle = `rgba(255,190,80,${0.05 + 0.04 * Math.sin(t * 3)})`
    ctx.fillRect(0, 0, w, h)
  }
}

function Display({ radio, draw, size, plane, position }) {
  const canvas = useMemo(() => Object.assign(document.createElement('canvas'), { width: size[0], height: size[1] }), [size])
  const texture = useMemo(() => {
    const result = new THREE.CanvasTexture(canvas)
    result.colorSpace = THREE.SRGBColorSpace
    result.anisotropy = 8
    return result
  }, [canvas])
  const radioRef = useRef(radio)
  const last = useRef(-1)
  const state = useRef({ pointer: 0.5 })
  useEffect(() => { radioRef.current = radio }, [radio])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < 1 / 15) return
    last.current = t
    draw(canvas.getContext('2d'), radioRef.current, t, state.current)
    markTextureDirty(texture)
  })
  return (
    <mesh position={position}>
      <planeGeometry args={plane} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

function drawKey(symbol, soviet) {
  return (ctx, w, h) => {
    ctx.fillStyle = soviet ? '#e6dfca' : '#2f2a26'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = soviet ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)'
    ctx.fillRect(0, 0, w, 8)
    ctx.fillStyle = soviet ? '#2a2018' : '#efeae0'
    ctx.font = `700 ${symbol.length > 1 ? 40 : 52}px ${MONO_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(symbol, w / 2, h / 2 + 3)
  }
}

// A physical key on the radio's front: it sinks while pressed (or while latched, like a tape deck's play key).
function Key({ id, name, symbol, x, latched, onPress, enabled, soviet }) {
  const ref = useRef()
  const pressedAt = useRef(-10)
  const face = useCanvasTexture(128, 80, drawKey(symbol, soviet), [symbol, soviet])
  const materials = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({ color: soviet ? '#ddd5bf' : '#2f2a26', roughness: soviet ? 0.35 : 0.5 })
    return [body, body, body, body, new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), body]
  }, [face, soviet])
  useFrame((_, delta) => {
    if (!ref.current) return
    const tapped = clockNow() - pressedAt.current < 0.16
    const goal = latched || tapped ? 0.0525 : 0.059
    ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, goal, 30, delta)
  })
  return (
    <Prop id={id} name={name} child enabled={enabled} onSelect={() => { pressedAt.current = clockNow(); onPress() }} position={[x, 0.04, 0]} hit={[0.04, 0.026, 0.03]} hitAt={[0, 0, 0.055]} bubbleAt={[0, 0.045, 0.06]}>
      <mesh ref={ref} position={[0, 0, 0.059]} material={materials} castShadow>
        <boxGeometry args={[0.036, 0.022, 0.014]} />
      </mesh>
    </Prop>
  )
}

const clockNow = () => performance.now() / 1000

// Faceplates are painted once: 0.388 x 0.156 m of front panel mapped to a 1024 x 412 canvas.
const FACE_PX = [1024, 412]
const fx = (x, w) => ((x + 0.194) / 0.388) * w
const fy = (y, h) => ((0.163 - y) / 0.156) * h

function drawBoomboxFace(ctx, w, h) {
  ctx.fillStyle = '#1b1b1d'
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = `rgba(255,255,255,${0.012 + ((y * 7) % 5) * 0.003})`
    ctx.fillRect(0, y, w, 1)
  }
  // Brushed aluminium top band.
  const band = fy(0.124, h)
  const metal = ctx.createLinearGradient(0, 0, 0, band)
  metal.addColorStop(0, '#e4e6e8')
  metal.addColorStop(0.5, '#b8bcc0')
  metal.addColorStop(1, '#8e9296')
  ctx.fillStyle = metal
  ctx.fillRect(0, 0, w, band)
  for (let y = 0; y < band; y += 1.5) {
    ctx.fillStyle = `rgba(255,255,255,${(y * 13) % 7 > 3 ? 0.08 : 0.02})`
    ctx.fillRect(0, y, w, 0.7)
  }
  ctx.fillStyle = '#d43a2a'
  ctx.fillRect(0, band, w, 3)
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#2a2c30'
  ctx.textAlign = 'center'
  ctx.font = `700 13px ${MONO_FONT}`
  ctx.fillText('STEREO', fx(-0.104, w), band * 0.38)
  ctx.fillText('CASSETTE', fx(-0.104, w), band * 0.72)
  ctx.fillText('DUAL', fx(0.104, w), band * 0.38)
  ctx.fillText('DUBBING', fx(0.104, w), band * 0.72)
  ctx.fillStyle = '#c42a1e'
  ctx.font = `italic 800 26px ${MONO_FONT}`
  ctx.fillText('SUPER BASS', fx(-0.142, w), fy(0.012, h))
  ctx.fillStyle = '#c9ccd0'
  ctx.font = `600 14px ${MONO_FONT}`
  ctx.fillText('3-WAY 4-SPEAKER SYSTEM', fx(0.142, w), fy(0.012, h))
  ctx.fillText('FM STEREO · MW · SW1 · SW2', 0.5 * w, fy(0.155, h) + 4)
  // Two cassette decks behind smoked doors.
  for (const [x, label] of [[-0.042, 'A · PLAY'], [0.042, 'B · REC/PLAY']]) {
    const dx = fx(x - 0.039, w)
    const dy = fy(0.077, h)
    const dw = (0.078 / 0.388) * w
    const dh = (0.026 / 0.156) * h
    ctx.fillStyle = '#0c0c0e'
    ctx.fillRect(dx - 4, dy - 4, dw + 8, dh + 8)
    ctx.fillStyle = '#d9d2c0'
    ctx.fillRect(dx + dw * 0.08, dy + dh * 0.1, dw * 0.84, dh * 0.8)
    ctx.fillStyle = '#c03424'
    ctx.fillRect(dx + dw * 0.08, dy + dh * 0.1, dw * 0.84, dh * 0.16)
    ctx.fillStyle = '#f4ece0'
    ctx.font = `700 9px ${MONO_FONT}`
    ctx.fillText("C-90 · MIX '89", dx + dw / 2, dy + dh * 0.19)
    ctx.fillStyle = '#3a3430'
    ctx.fillRect(dx + dw * 0.3, dy + dh * 0.52, dw * 0.4, dh * 0.3)
    ctx.fillStyle = 'rgba(40,46,56,0.45)'
    ctx.fillRect(dx, dy, dw, dh)
    ctx.fillStyle = '#9da2a8'
    ctx.font = `700 12px ${MONO_FONT}`
    ctx.fillText(label[0], dx - 12, dy + dh / 2)
  }
  ctx.fillStyle = '#8a8e94'
  ctx.font = `600 11px ${MONO_FONT}`
  ctx.fillText('REW          PLAY/PAUSE          FF', 0.5 * w, fy(0.024, h))
}

function drawSovietFace(ctx, w, h) {
  const metal = ctx.createLinearGradient(0, 0, 0, h)
  metal.addColorStop(0, '#cfccc4')
  metal.addColorStop(1, '#a9a69e')
  ctx.fillStyle = metal
  ctx.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 1.5) {
    ctx.fillStyle = `rgba(255,255,255,${(x * 11) % 7 > 3 ? 0.07 : 0.015})`
    ctx.fillRect(x, 0, 0.7, h)
  }
  // Slotted loudspeaker grille on the left.
  const gx = fx(-0.186, w)
  const gw = fx(-0.075, w) - gx
  const gy = fy(0.098, h)
  const gh = fy(0.03, h) - gy
  ctx.fillStyle = '#2c2a26'
  ctx.fillRect(gx, gy, gw, gh)
  for (let y = gy + 4; y < gy + gh - 2; y += 9) {
    ctx.fillStyle = '#c2bfb6'
    ctx.fillRect(gx, y, gw, 5)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fillRect(gx, y, gw, 1)
  }
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#7a1410'
  ctx.font = `italic 800 30px Georgia, serif`
  ctx.fillText('Рассвет-89', gx + gw / 2, fy(0.018, h))
  // Знак качества: the state quality mark stamped on approved Soviet goods.
  const qx = fx(0, w)
  const qy = fy(0.082, h)
  ctx.fillStyle = '#b8242a'
  ctx.beginPath()
  for (let i = 0; i < 5; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5
    ctx.lineTo(qx + Math.cos(ang) * 22, qy + Math.sin(ang) * 22)
  }
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#f4ead8'
  ctx.font = `700 14px ${MONO_FONT}`
  ctx.fillText('ЗК', qx, qy + 2)
  ctx.fillStyle = '#2a2622'
  ctx.font = `600 13px ${MONO_FONT}`
  ctx.fillText('НАЗАД        ПУСК        ВПЕРЁД', qx, fy(0.022, h))
  ctx.font = `600 11px ${MONO_FONT}`
  ctx.fillText('СДЕЛАНО В СССР · ЦЕНА 98 руб.', fx(0.136, w), fy(0.014, h))
  ctx.font = `700 13px ${MONO_FONT}`
  ctx.fillText('НАСТРОЙКА', fx(0.11, w), fy(0.026, h))
  ctx.fillText('ГРОМКОСТЬ', fx(0.162, w), fy(0.026, h))
  ctx.fillText('ИНД.', fx(0.136, w), fy(0.098, h) - 16)
}

function Speaker({ x, coneRef }) {
  const grille = useCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#9ea2a8'
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalCompositeOperation = 'destination-out'
    for (let y = 6; y < h; y += 9) {
      for (let px = (y / 9) % 2 ? 6 : 10.5; px < w; px += 9) ctx.fillRect(px - 2, y - 2, 4, 4)
    }
    ctx.globalCompositeOperation = 'source-over'
  }, [])
  return (
    <group position={[x, 0.072, 0.053]}>
      <Part rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.052, 0.054, 0.006, 40]} />} color="#d4d8dc" metalness={0.85} roughness={0.22} />
      <Part position={[0, 0, 0.002]} rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.046, 0.046, 0.004, 40]} />} color="#111" roughness={0.95} />
      <group ref={coneRef} position={[0, 0, 0.004]} rotation-x={Math.PI / 2}>
        <Part geometry={<cylinderGeometry args={[0.016, 0.03, 0.006, 24]} />} color="#2a2a2a" roughness={0.6} />
        <Part position={[0, 0.004, 0]} geometry={<sphereGeometry args={[0.011, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />} color="#3c3c3c" metalness={0.3} roughness={0.4} />
      </group>
      <mesh position={[0, 0, 0.0065]} raycast={() => null}>
        <circleGeometry args={[0.047, 40]} />
        <meshStandardMaterial map={grille} transparent metalness={0.6} roughness={0.35} />
      </mesh>
      <group position={[0, 0.07, 0]}>
        <Part rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.013, 0.013, 0.004, 24]} />} color="#d4d8dc" metalness={0.85} roughness={0.22} />
        <Part position={[0, 0, 0.003]} geometry={<sphereGeometry args={[0.008, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />} rotation-x={Math.PI / 2} color="#202020" roughness={0.5} />
      </group>
    </group>
  )
}

function Knob({ x, y, r, turnRef }) {
  return (
    <group position={[x, y, 0.052]}>
      <Part rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[r * 1.12, r * 1.12, 0.003, 32]} />} color="#2a2724" roughness={0.6} />
      <group ref={turnRef}>
        <Part position={[0, 0, 0.007]} rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[r, r * 1.04, 0.012, 32]} />} color="#d9d5cb" metalness={0.55} roughness={0.3} />
        <Part position={[0, r * 0.6, 0.0135]} geometry={<boxGeometry args={[r * 0.14, r * 0.6, 0.001]} />} color="#b11a18" />
      </group>
    </group>
  )
}

// NYC: a 1989 dual-cassette boombox. Moscow: a Soviet portable receiver tuned to Radio Mayak.
export function Radio() {
  const desk = useDesk()
  const { radio } = desk
  const soviet = Boolean(radio.soviet)
  const label = soviet ? 'Радио «Маяк»' : 'Radio · Spotify on repeat'
  const focused = desk.mode === 'explore' && desk.top === 'radio'
  const face = useCanvasTexture(FACE_PX[0], FACE_PX[1], soviet ? drawSovietFace : drawBoomboxFace, [soviet])
  const cones = useRef([])
  const spoolLeft = useRef()
  const spoolRight = useRef()
  const eqLeds = useRef([])
  const antennaRef = useRef()
  const tuningKnob = useRef()
  const lampRef = useRef()
  const tuneWhipAt = useRef(-10)

  useEffect(() => {
    tuneWhipAt.current = clockNow()
  }, [radio.index, radio.paused])

  // Speaker cones, cassette spools, signal EQ bars, tuning knob and whip antenna react to playback & tuning.
  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    cones.current.forEach((cone, side) => {
      if (!cone) return
      const beat = radio.paused ? 0 : Math.max(0, Math.sin(t * 13 + side)) * 0.004 * (0.65 + 0.35 * Math.sin(t * 2.1))
      cone.position.z = 0.004 + beat
    })
    if (!radio.paused) {
      if (spoolLeft.current) spoolLeft.current.rotation.z -= delta * 3.8
      if (spoolRight.current) spoolRight.current.rotation.z -= delta * 4.5
    }
    eqLeds.current.forEach((led, idx) => {
      if (!led) return
      const active = !radio.paused && Math.sin(t * (7 + idx * 1.9) + idx * 1.2) > -0.15
      led.emissiveIntensity = active ? 2.8 : 0.12
    })
    if (tuningKnob.current) {
      const goal = -(radio.index ?? 0) * 0.9
      tuningKnob.current.rotation.z = THREE.MathUtils.damp(tuningKnob.current.rotation.z, goal, 6, delta)
    }
    if (lampRef.current) lampRef.current.emissiveIntensity = radio.paused ? 0.1 : 1.6 + Math.sin(t * 9) * 0.3
    if (antennaRef.current) {
      const whipAge = clockNow() - tuneWhipAt.current
      const whip = whipAge >= 0 && whipAge < 1.1 ? Math.sin(whipAge * 26) * Math.exp(-whipAge * 3.8) * 0.14 : 0
      const musicVib = !radio.paused ? Math.sin(t * 16) * 0.008 : 0
      antennaRef.current.rotation.z = -0.45 + whip + musicVib
    }
  })

  return (
    <group position={[-0.98, 0.372, -0.44]}>
      <Prop id="radio" name={radio.paused ? label : `${soviet ? 'Маяк' : 'Radio'} · ${radio.track?.name ?? 'on air'}`} enabled={!focused} onSelect={() => desk.focus('radio')} hit={[0.42, 0.24, 0.12]} hitAt={[0, 0.1, 0]} bubbleAt={[0, 0.3, 0]}>
        <RoundPart args={[0.4, 0.17, 0.1]} radius={0.016} position={[0, 0.085, 0]} color={soviet ? '#34302b' : '#1e1e20'} roughness={soviet ? 0.45 : 0.55} />
        <mesh position={[0, 0.085, 0.0505]} raycast={() => null}>
          <planeGeometry args={[0.388, 0.156]} />
          <meshStandardMaterial map={face} roughness={0.5} metalness={soviet ? 0.25 : 0.1} />
        </mesh>
        {soviet ? (
          <>
            <Part position={[0, 0.132, 0.0515]} geometry={<boxGeometry args={[DIAL_W + 0.012, DIAL_H + 0.01, 0.003]} />} color="#d8d6d0" metalness={0.8} roughness={0.25} />
            <Display radio={radio} draw={drawSovietDial} size={DIAL_PX} plane={[DIAL_W, DIAL_H]} position={[0, 0.132, 0.0535]} />
            <Knob x={0.11} y={0.062} r={0.022} turnRef={tuningKnob} />
            <Knob x={0.162} y={0.062} r={0.017} />
            <mesh position={[0.136, 0.094, 0.052]}>
              <sphereGeometry args={[0.0045, 12, 8]} />
              <meshStandardMaterial ref={lampRef} color="#5aff7a" emissive="#3dff6a" emissiveIntensity={0.1} />
            </mesh>
            <Part position={[0, 0.2, -0.01]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.007, 0.007, 0.26, 12]} />} color="#3a2416" roughness={0.8} />
            {[-0.13, 0.13].map((x) => <Part key={x} position={[x, 0.185, -0.01]} geometry={<boxGeometry args={[0.014, 0.03, 0.014]} />} color="#c9c6be" metalness={0.7} roughness={0.3} />)}
          </>
        ) : (
          <>
            {[-0.142, 0.142].map((x, side) => <Speaker key={x} x={x} coneRef={(node) => { cones.current[side] = node }} />)}
            {[[-0.042, spoolLeft, spoolRight], [0.042, null, null]].map(([deckX, refA, refB]) => [-0.017, 0.017].map((sx, idx) => (
              <group key={`${deckX}${sx}`} ref={idx === 0 ? refA : refB} position={[deckX + sx, 0.062, 0.052]}>
                <mesh rotation-x={Math.PI / 2}>
                  <cylinderGeometry args={[0.0065, 0.0065, 0.002, 12]} />
                  <meshStandardMaterial color="#efe9dc" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, 0.0014]}>
                  <boxGeometry args={[0.01, 0.0022, 0.001]} />
                  <meshStandardMaterial color="#302b28" />
                </mesh>
              </group>
            )))}
            {[-0.056, -0.046, -0.036, -0.026, -0.016].map((lx, idx) => (
              <mesh key={lx} position={[lx + 0.036, 0.012, 0.052]}>
                <boxGeometry args={[0.007, 0.004, 0.002]} />
                <meshStandardMaterial
                  ref={(node) => { eqLeds.current[idx] = node }}
                  color={idx >= 4 ? '#ff5f56' : idx >= 3 ? '#ffbd2e' : '#3fb950'}
                  emissive={idx >= 4 ? '#ff5f56' : idx >= 3 ? '#ffbd2e' : '#3fb950'}
                  emissiveIntensity={0.12}
                />
              </mesh>
            ))}
            <Part position={[0, 0.118, 0.0518]} geometry={<boxGeometry args={[LCD_W + 0.012, LCD_H + 0.01, 0.003]} />} color="#2a2c30" metalness={0.4} roughness={0.4} />
            <Display radio={radio} draw={drawLcd} size={LCD_PX} plane={[LCD_W, LCD_H]} position={[0, 0.118, 0.0535]} />
            <Part position={[0, 0.205, -0.005]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.009, 0.009, 0.3, 16]} />} color="#d8dce0" metalness={0.9} roughness={0.18} />
            {[-0.15, 0.15].map((x) => <Part key={x} position={[x, 0.187, -0.005]} geometry={<boxGeometry args={[0.016, 0.036, 0.016]} />} color="#1a1a1c" />)}
          </>
        )}
        <group ref={antennaRef} position={[0.12, 0.17, -0.03]} rotation-z={-0.45}>
          <Part position={[0, 0.095, 0]} geometry={<cylinderGeometry args={[0.003, 0.003, 0.2, 8]} />} color="#cfcfcf" metalness={0.8} roughness={0.25} />
          <mesh position={[0, 0.195, 0]}><sphereGeometry args={[0.006, 10, 10]} /><meshStandardMaterial color="#e0e6ec" metalness={0.85} roughness={0.2} /></mesh>
        </group>
        <pointLight position={[0, 0.12, 0.09]} intensity={radio.paused ? 0.05 : 0.18} distance={0.35} color={soviet ? '#ffd890' : '#b4d27c'} />
      </Prop>
      <Key id="radio-prev" name="◀◀ Previous station" symbol="◀◀" x={-0.045} soviet={soviet} enabled={focused} onPress={() => radio.tune(-1)} />
      <Key id="radio-play" name={radio.paused ? '▶ Play' : '❚❚ Pause'} symbol={radio.paused ? '▶' : '❚❚'} x={0} soviet={soviet} latched={!radio.paused} enabled={focused} onPress={radio.togglePlay} />
      <Key id="radio-next" name="▶▶ Next station" symbol="▶▶" x={0.045} soviet={soviet} enabled={focused} onPress={() => radio.tune(1)} />
    </group>
  )
}
