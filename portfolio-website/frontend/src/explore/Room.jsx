import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  applyWrappedTexture,
  MONO_FONT,
  PIXEL_FONT,
  useCanvasTexture,
  useDesk,
} from './deskHooks.js'
import { getContributions } from '../api.js'
import { staticPortfolioUrl } from './content.js'
import { LAMP_HITBOX } from './focus.js'
import { Glow, Part, Prop } from './kit.jsx'
import { getEnvironmentProfile, getIstClockParts, resolveTimePeriod } from './secrets.js'
import { sound } from './sound.js'
import { detectQualityTier, prefersReducedMotion, useSkylineFx } from './scenePrefs.js'
import { lampFlicker } from './motion.js'
import { getPhoneLcdContent } from './phoneLcd.js'
import { generateSkylineLayout } from './skyline.js'
import { drawHonorBoard, drawLabourBanner, drawMinistryNameplate, drawMoscowLayer, drawPlanPoster, drawRedCarpet, drawSputnikPoster, drawWoodPanel, drawWorkPoster, MOSCOW_POSTERS } from './moscowScene.js'

const WOOD = '#a8763f'
// The animated office crowd is decoration, so it streams in after the desk is already interactive.
const OfficeLife = lazy(() => import('./OfficeLife.jsx').then((m) => ({ default: m.OfficeLife })))
const now = () => performance.now() / 1000
const _moteDummy = new THREE.Object3D()
const _cubeAxes = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
}
const _cubeQuat = new THREE.Quaternion()
const _cubePos = new THREE.Vector3()
const CUBE_MOVES = [
  { axis: 'y', layer: 1, dir: 1 },
  { axis: 'x', layer: 1, dir: -1 },
  { axis: 'z', layer: 1, dir: 1 },
  { axis: 'y', layer: -1, dir: -1 },
  { axis: 'x', layer: -1, dir: 1 },
  { axis: 'z', layer: -1, dir: -1 },
]
const LAMP_MOTE_COUNT = 16
const DIAL_SEQUENCE = [4, 1, 9, 7]

function rotateCubieCoord(cubie, axis, dir) {
  const { gx, gy, gz } = cubie
  if (axis === 'x') {
    cubie.gy = dir > 0 ? -gz : gz
    cubie.gz = dir > 0 ? gy : -gy
  } else if (axis === 'y') {
    cubie.gx = dir > 0 ? gz : -gz
    cubie.gz = dir > 0 ? -gx : gx
  } else {
    cubie.gx = dir > 0 ? -gy : gy
    cubie.gy = dir > 0 ? gx : -gx
  }
  _cubeQuat.setFromAxisAngle(_cubeAxes[axis], dir * (Math.PI / 2))
  cubie.quat.premultiply(_cubeQuat)
}

function drawLoopPoster(ctx, w, h) {
  ctx.fillStyle = '#13212b'; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#5fb8b8'; ctx.font = `700 52px ${PIXEL_FONT}`; ctx.textAlign = 'center'
  ctx.fillText('DEVOPS', w / 2, 74)
  ctx.lineWidth = 14
  ctx.strokeStyle = '#5fb8b8'; ctx.beginPath(); ctx.arc(w / 2 - 70, 250, 66, 0, Math.PI * 2); ctx.stroke()
  ctx.strokeStyle = '#f3a33d'; ctx.beginPath(); ctx.arc(w / 2 + 70, 250, 66, 0, Math.PI * 2); ctx.stroke()
  ctx.font = `600 15px ${MONO_FONT}`; ctx.fillStyle = '#efeae0'
  ;['PLAN', 'CODE', 'BUILD', 'TEST'].forEach((label, index) => ctx.fillText(label, w / 2 - 70, 220 + index * 22))
  ;['RELEASE', 'DEPLOY', 'OPERATE', 'MONITOR'].forEach((label, index) => ctx.fillText(label, w / 2 + 70, 220 + index * 22))
  ctx.fillStyle = '#a9a39a'; ctx.font = `500 16px ${MONO_FONT}`
  ctx.fillText('ship small. ship often.', w / 2, h - 70)
  ctx.fillText('~ since 2018 ~', w / 2, h - 44)
}

function drawBeckPoster(ctx, w, h) {
  ctx.fillStyle = '#f3ead4'; ctx.fillRect(0, 0, w, h)
  ctx.textAlign = 'center'; ctx.fillStyle = '#111'; ctx.font = `700 50px ${PIXEL_FONT}`
  ;['First,', 'make it', 'work.'].forEach((line, index) => ctx.fillText(line, w / 2, 96 + index * 54))
  ctx.fillStyle = '#c8402f'; ctx.font = `700 30px ${PIXEL_FONT}`
  ctx.fillText('Then, make', w / 2, 330); ctx.fillText('it right.', w / 2, 364)
  ctx.fillStyle = '#3a6ea5'
  ctx.fillText('Then, make', w / 2, 420); ctx.fillText('it fast.', w / 2, 454)
}

function drawShipPoster(ctx, w, h) {
  ctx.fillStyle = '#c8402f'; ctx.fillRect(0, 0, w, h)
  const px = 12
  const rocket = ['....##....', '...####...', '...#..#...', '...####...', '..######..', '..######..', '.##.##.##.', '.#..##..#.', '....##....', '...#..#...']
  rocket.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === '#') { ctx.fillStyle = y === 2 ? '#5fb8b8' : '#f3ead4'; ctx.fillRect(w / 2 - 60 + x * px, 46 + y * px, px, px) }
  }))
  ctx.fillStyle = '#f3a33d'; ctx.fillRect(w / 2 - 12, 46 + 10 * px, 24, 30)
  ctx.textAlign = 'center'; ctx.fillStyle = '#f3ead4'; ctx.font = `700 96px ${PIXEL_FONT}`
  ctx.fillText('SHIP', w / 2, 330); ctx.fillText('IT.', w / 2, 420)
  ctx.font = `600 18px ${MONO_FONT}`; ctx.fillText('v8.0 · prod · green build', w / 2, h - 40)
}

// Seeded random so the skyline and fabric look the same on every visit.
function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

function drawFabric(ctx, w, h) {
  const rand = seeded(7)
  ctx.fillStyle = '#7c8593'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 26000; i += 1) {
    const shade = rand()
    ctx.fillStyle = shade > 0.5 ? `rgba(255,255,255,${0.05 + shade * 0.06})` : `rgba(20,24,34,${0.06 + shade * 0.1})`
    ctx.fillRect(rand() * w, rand() * h, 2, 2)
  }
  ctx.fillStyle = 'rgba(0,0,0,.05)'
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1)
}

function drawCarpet(ctx, w, h) {
  const rand = seeded(3)
  ctx.fillStyle = '#4b5361'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 30000; i += 1) {
    const shade = rand()
    ctx.fillStyle = shade > 0.7 ? 'rgba(160,120,90,.35)' : shade > 0.35 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)'
    ctx.fillRect(rand() * w, rand() * h, 2, 2)
  }
}

function drawCeiling(ctx, w, h) {
  ctx.fillStyle = '#d8d4c8'
  ctx.fillRect(0, 0, w, h)
  const rand = seeded(11)
  for (let i = 0; i < 9000; i += 1) {
    ctx.fillStyle = `rgba(90,80,60,${rand() * 0.12})`
    ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5)
  }
  ctx.fillStyle = '#b9b4a6'
  for (let x = 0; x <= w; x += w / 8) ctx.fillRect(x - 2, 0, 4, h)
  for (let y = 0; y <= h; y += h / 4) ctx.fillRect(0, y - 2, w, 4)
}

function drawSkylineSky(ctx, w, h, timePeriod = 'auto', weather = 'clear') {
  const env = getEnvironmentProfile(timePeriod, weather)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, env.sky.top)
  sky.addColorStop(0.55, env.sky.mid)
  sky.addColorStop(0.88, env.sky.bottom)
  sky.addColorStop(1, env.sky.horizonGlow)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
}

function drawSkylineLayer(ctx, w, h, timePeriod, weather, layout, layerIndex, lowFx) {
  const env = getEnvironmentProfile(timePeriod, weather)
  const layer = layout.layers[layerIndex]
  const baseColor = layerIndex === 0 ? env.skyline.farColor : layerIndex === 1 ? env.skyline.spireColor : env.skyline.nearColor
  const palettes = ['#496078', '#627b8e', '#71818a', '#39536c']
  const opacity = [0.52, 0.78, 1][layerIndex]
  const daytime = timePeriod === 'day' || timePeriod === 'morning'
  const glow = env.skyline.windowGlowRatio

  ctx.save()
  ctx.globalAlpha = opacity
  for (const building of layer.buildings) {
    const x = building.x * w
    const width = building.width * w
    const height = building.height * h
    const top = h - height
    const shade = palettes[building.facade]
    const facade = ctx.createLinearGradient(x, top, x + width, top)
    facade.addColorStop(0, daytime ? '#7898aa' : shade)
    facade.addColorStop(0.22, baseColor)
    facade.addColorStop(0.78, shade)
    facade.addColorStop(1, '#17232f')
    ctx.fillStyle = facade
    ctx.fillRect(x, top, width, height)

    if (!lowFx) {
      const ribWidth = Math.max(1, width * 0.035)
      ctx.fillStyle = 'rgba(205,228,240,0.13)'
      ctx.fillRect(x + width * 0.14, top, ribWidth, height)
      ctx.fillStyle = 'rgba(5,15,24,0.22)'
      ctx.fillRect(x + width * 0.9, top, width * 0.1, height)
      if (building.style === 'stepped') {
        ctx.fillStyle = baseColor
        ctx.fillRect(x + width * 0.14, top - height * 0.08, width * 0.72, height * 0.08)
        ctx.fillRect(x + width * 0.27, top - height * 0.15, width * 0.46, height * 0.07)
      }

      for (const window of building.windows) {
        const lit = window.chance < glow * (daytime ? 0.14 : 0.92)
        const wx = window.x * w
        const wy = window.y * h
        const ww = Math.max(1.3, width * 0.035)
        const wh = Math.max(1.8, height * 0.014)
        if (daytime) {
          ctx.fillStyle = window.chance > 0.23 ? 'rgba(191,225,242,0.46)' : 'rgba(17,35,51,0.3)'
        } else if (lit) {
          ctx.fillStyle = window.cool ? 'rgba(190,222,255,0.88)' : 'rgba(255,215,151,0.9)'
        } else {
          ctx.fillStyle = 'rgba(9,18,29,0.54)'
        }
        ctx.fillRect(wx - ww / 2, wy - wh / 2, ww, wh)
      }

      if (building.waterTank) {
        const tx = x + width * 0.5
        const tankW = Math.max(5, width * 0.24)
        ctx.fillStyle = '#283b4c'
        ctx.fillRect(tx - tankW * 0.42, top - 8, 2, 9)
        ctx.fillRect(tx + tankW * 0.38, top - 8, 2, 9)
        ctx.fillStyle = '#536b79'
        ctx.fillRect(tx - tankW / 2, top - 12, tankW, 6)
        ctx.beginPath()
        ctx.ellipse(tx, top - 12, tankW / 2, 2.5, 0, Math.PI, Math.PI * 2)
        ctx.fill()
      }
      if (building.mast) {
        ctx.strokeStyle = '#263d4f'
        ctx.lineWidth = Math.max(1, w * 0.0007)
        ctx.beginPath()
        ctx.moveTo(x + width / 2, top)
        ctx.lineTo(x + width / 2, top - height * 0.12)
        ctx.stroke()
      }

      const reflection = ctx.createLinearGradient(x + width * 0.22, top, x + width * 0.52, h)
      reflection.addColorStop(0, 'rgba(225,243,255,0.19)')
      reflection.addColorStop(0.38, 'rgba(162,211,238,0.025)')
      reflection.addColorStop(1, 'rgba(7,22,35,0.12)')
      ctx.fillStyle = reflection
      ctx.fillRect(x + width * 0.18, top, width * 0.34, height)
    }
  }

  const drawTower = (landmark) => {
    const cx = landmark.x * w
    const towerW = landmark.width * w
    const towerH = landmark.height * h
    const top = h - towerH
    ctx.fillStyle = baseColor
    ctx.fillRect(cx - towerW / 2, top + towerH * 0.16, towerW, towerH * 0.84)
    ctx.fillRect(cx - towerW * 0.68, top + towerH * 0.32, towerW * 1.36, towerH * 0.08)
    ctx.fillRect(cx - towerW * 0.84, top + towerH * 0.49, towerW * 1.68, towerH * 0.06)
    ctx.fillRect(cx - towerW * 0.65, top + towerH * 0.67, towerW * 1.3, towerH * 0.06)
    ctx.beginPath()
    ctx.moveTo(cx - towerW / 2, top + towerH * 0.16)
    ctx.lineTo(cx, top)
    ctx.lineTo(cx + towerW / 2, top + towerH * 0.16)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#263b4d'
    ctx.lineWidth = Math.max(1, w * 0.0008)
    ctx.beginPath()
    ctx.moveTo(cx, top)
    ctx.lineTo(cx, top - h * 0.07)
    ctx.stroke()
  }

  for (const landmark of layout.landmarks.filter((item) => item.layer === layerIndex)) {
    const cx = landmark.x * w
    const featureW = landmark.width * w
    const featureH = landmark.height * h
    const top = h - featureH
    ctx.fillStyle = baseColor
    if (landmark.type === 'tower') {
      drawTower(landmark)
    } else if (landmark.type === 'dome') {
      ctx.fillRect(cx - featureW * 0.44, h - featureH * 0.46, featureW * 0.88, featureH * 0.46)
      ctx.beginPath()
      ctx.ellipse(cx, h - featureH * 0.46, featureW * 0.44, featureH * 0.46, 0, Math.PI, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(cx - 1.5, top - 8, 3, 8)
    } else if (landmark.type === 'minaret') {
      ctx.beginPath()
      ctx.moveTo(cx - featureW * 0.45, h)
      ctx.lineTo(cx + featureW * 0.45, h)
      ctx.lineTo(cx + featureW * 0.17, top + featureH * 0.12)
      ctx.lineTo(cx, top)
      ctx.lineTo(cx - featureW * 0.17, top + featureH * 0.12)
      ctx.closePath()
      ctx.fill()
      for (let band = 1; band < 4; band += 1) {
        const y = top + featureH * band * 0.24
        ctx.fillRect(cx - featureW * (0.32 - band * 0.035), y, featureW * (0.64 - band * 0.07), 2)
      }
    } else if (landmark.type === 'india-gate') {
      ctx.fillRect(cx - featureW / 2, h - featureH, featureW, featureH)
      ctx.fillStyle = 'rgba(10,24,36,0.8)'
      ctx.beginPath()
      ctx.moveTo(cx - featureW * 0.18, h)
      ctx.lineTo(cx - featureW * 0.18, h - featureH * 0.38)
      ctx.quadraticCurveTo(cx, h - featureH * 0.74, cx + featureW * 0.18, h - featureH * 0.38)
      ctx.lineTo(cx + featureW * 0.18, h)
      ctx.closePath()
      ctx.fill()
    }
  }

  const weatherHaze = weather === 'storm' ? 0.34 : weather === 'snow' ? 0.28 : weather === 'rain' ? 0.18 : 0.035
  const depthHaze = [0.18, 0.08, 0.015][layerIndex] + weatherHaze * [1, 0.72, 0.4][layerIndex]
  const haze = ctx.createLinearGradient(0, h * 0.42, 0, h)
  haze.addColorStop(0, 'rgba(196,210,222,0)')
  haze.addColorStop(1, `rgba(196,210,222,${depthHaze})`)
  ctx.fillStyle = haze
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}
function drawBlotter(ctx, w, h, ist) {
  ctx.fillStyle = '#244a35'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e8e0cb'
  ctx.fillRect(120, 18, w - 240, h - 36)
  ctx.fillStyle = '#1b1b1b'
  ctx.textAlign = 'center'
  ctx.font = `700 38px ${PIXEL_FONT}`
  ctx.fillText(`${ist.monthShort} ${ist.year} · IST`, w / 2, 70)
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
  const gx = 140
  const gw = (w - 280) / 7
  const gy = 92
  const gh = (h - gy - 34) / 6
  ctx.font = `600 16px ${MONO_FONT}`
  days.forEach((day, index) => ctx.fillText(day, gx + gw * index + gw / 2, gy + 4))
  ctx.strokeStyle = 'rgba(30,30,30,.35)'
  ctx.lineWidth = 1.5
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const day = row * 7 + col - ist.firstWeekday + 1
      ctx.strokeRect(gx + gw * col, gy + 12 + gh * row, gw, gh)
      if (day >= 1 && day <= ist.daysInMonth) {
        if (day === ist.day) {
          ctx.lineWidth = 3
          ctx.strokeStyle = '#b3261e'
          ctx.beginPath()
          ctx.ellipse(gx + gw * (col + 0.5), gy + 12 + gh * (row + 0.5), gw * 0.42, gh * 0.38, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.lineWidth = 1.5
          ctx.strokeStyle = 'rgba(30,30,30,.35)'
        }
        ctx.textAlign = 'left'
        ctx.fillStyle = day === ist.day || col === 0 ? '#b3261e' : '#1b1b1b'
        ctx.font = day === ist.day ? `700 17px ${MONO_FONT}` : `600 15px ${MONO_FONT}`
        ctx.fillText(String(day), gx + gw * col + 6, gy + 30 + gh * row)
      }
    }
  }
  ctx.textAlign = 'left'
  ctx.font = `italic 600 17px ${MONO_FONT}`
  ctx.fillStyle = '#1f3f9a'
  ctx.fillText('deploy v1 →', gx + gw * 5 + 6, gy + 52 + gh * 1)
  ctx.fillText('backups!', gx + gw * 2 + 6, gy + 52 + gh * 3)
  ctx.fillStyle = '#b3261e'
  ctx.fillText('ON CALL', gx + gw * 1 + 6, gy + 52 + gh * 2)
  ctx.fillStyle = 'rgba(0,0,0,.25)'
  ctx.fillRect(116, 18, 4, h - 36)
  ctx.fillRect(w - 120, 18, 4, h - 36)
}

function drawNameplate(ctx, w, h) {
  const brass = ctx.createLinearGradient(0, 0, 0, h)
  brass.addColorStop(0, '#f2d27a')
  brass.addColorStop(0.5, '#b8872f')
  brass.addColorStop(1, '#e3bc5c')
  ctx.fillStyle = brass
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#6e4f14'
  ctx.lineWidth = 4
  ctx.strokeRect(6, 6, w - 12, h - 12)
  ctx.fillStyle = '#2b1e06'
  ctx.textAlign = 'center'
  ctx.font = `700 38px ${PIXEL_FONT}`
  ctx.fillText('S. THAPLIYAL', w / 2, 58)
  ctx.font = `600 20px ${MONO_FONT}`
  ctx.fillText('SYSTEMS · DEVOPS · RM 4207', w / 2, 92)
}

function drawStickyNote(text, color) {
  return (ctx, w, h) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,.08)'
    ctx.fillRect(0, 0, w, 18)
    ctx.fillStyle = '#1f3f9a'
    ctx.font = `italic 600 22px ${MONO_FONT}`
    text.split('\n').forEach((line, index) => ctx.fillText(line, 12, 52 + index * 28))
  }
}

function useWrapped(texture, x, y) {
  useEffect(() => {
    applyWrappedTexture(texture, x, y)
  }, [texture, x, y])
  return texture
}

function Pin({ position, color = '#c8402f' }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[0.009, 12, 12]} />
      <meshStandardMaterial color={color} roughness={0.3} />
    </mesh>
  )
}

// Loads a photo from /public as a texture; null until it arrives so callers can show a fallback.
function useImageTexture(file) {
  const [texture, setTexture] = useState(null)
  useEffect(() => {
    if (!file) return undefined
    let live = true
    let loaded = null
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}${file}`, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 4
      loaded = tex
      if (live) setTexture(tex)
      else tex.dispose()
    }, undefined, () => {})
    return () => {
      live = false
      loaded?.dispose()
      setTexture(null)
    }
  }, [file])
  return texture
}

const blankPoster = (ctx, w, h) => {
  ctx.fillStyle = '#b3121f'
  ctx.fillRect(0, 0, w, h)
}

function Poster({ id, name, x, y = 1.02, draw = blankPoster, app, tilt = 0, variant = '', photo = null }) {
  const desk = useDesk()
  const drawn = useCanvasTexture(380, 520, draw, [variant])
  const image = useImageTexture(photo?.file)
  const width = photo ? 0.34 : 0.36
  const height = photo ? width * photo.aspect : 0.49
  return (
    <Prop id={id} name={name} position={[x, y, -0.812]} rotation-z={tilt} hit={[width + 0.02, height + 0.01, 0.04]} bubbleAt={[0, height / 2 + 0.08, 0.05]} onSelect={() => desk.openApp(app)}>
      <Part geometry={<boxGeometry args={[width, height, 0.003]} />} material={<meshStandardMaterial key={image ? 'photo' : 'drawn'} map={image || drawn} roughness={0.9} />} />
      <Pin position={[-width / 2 + 0.03, height / 2 - 0.03, 0.004]} />
      <Pin position={[width / 2 - 0.03, height / 2 - 0.03, 0.004]} color="#3a6ea5" />
    </Prop>
  )
}

const PANEL_TOP = 1.30
const TRIM = '#b8b6ae'

// A fabric cubicle partition with an aluminium top cap, running along x (or z if `side`).
function Partition({ length, position, rotationY = 0, fabric, top = PANEL_TOP, tint = '#ffffff' }) {
  const height = top + 0.95
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, height / 2 - 0.95, 0]} receiveShadow castShadow>
        <boxGeometry args={[length, height, 0.06]} />
        <meshStandardMaterial map={fabric} color={tint} roughness={1} />
      </mesh>
      <mesh position={[0, top + 0.012, 0]} castShadow>
        <boxGeometry args={[length + 0.02, 0.024, 0.075]} />
        <meshStandardMaterial color={TRIM} metalness={0.55} roughness={0.35} />
      </mesh>
      {[-length / 2, length / 2].map((x) => (
        <mesh key={x} position={[x, height / 2 - 0.95, 0]}>
          <boxGeometry args={[0.03, height, 0.075]} />
          <meshStandardMaterial color={TRIM} metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
    </group>
  )
}

function StickyNote({ id = 'sticky', position, notes, text, color, rotation = 0 }) {
  const desk = useDesk()
  const list = notes?.length ? notes : [text || '']
  const [index, setIndex] = useState(0)
  const hingeRef = useRef()
  const flippedAt = useRef(-10)
  const activeText = list[index % list.length]
  const texture = useCanvasTexture(160, 160, drawStickyNote(activeText, color), [activeText, color])

  useFrame(({ clock }) => {
    if (!hingeRef.current) return
    const t = clock.elapsedTime
    const age = now() - flippedAt.current
    const peel = age >= 0 && age < 0.55 ? Math.sin((age / 0.55) * Math.PI) * 0.42 * Math.exp(-age * 2.5) : 0
    const draftGain = desk?.weather === 'storm' ? 2.1 : desk?.weather === 'rain' ? 1.45 : 1
    const flutter = (Math.sin(t * 2.1 + position[0] * 3) * 0.025 + Math.sin(t * 3.9 + position[0]) * 0.012) * draftGain
    hingeRef.current.rotation.x = -0.045 - Math.abs(flutter) - peel
  })

  return (
    <Prop
      id={id}
      name="Sticky note · click to flip note"
      position={position}
      rotation-z={rotation}
      hit={[0.1, 0.1, 0.03]}
      bubbleAt={[0, 0.08, 0.02]}
      onSelect={() => {
        flippedAt.current = now()
        sound.blip(740)
        setIndex((current) => (current + 1) % list.length)
      }}
    >
      <group ref={hingeRef} position={[0, 0.045, 0]}>
        <Part position={[0, -0.045, 0]} geometry={<planeGeometry args={[0.09, 0.09]} />} material={<meshStandardMaterial map={texture} side={THREE.DoubleSide} roughness={0.95} />} />
      </group>
    </Prop>
  )
}

function drawPennant(ctx, w, h) {
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#b3121f'
  ctx.beginPath()
  ctx.moveTo(10, 10)
  ctx.lineTo(w - 10, 10)
  ctx.lineTo(w - 10, h * 0.7)
  ctx.lineTo(w / 2, h - 10)
  ctx.lineTo(10, h * 0.7)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#e8c766'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.fillStyle = '#e8c766'
  ctx.textAlign = 'center'
  ctx.font = `700 64px ${PIXEL_FONT}`
  ctx.fillText('☭', w / 2, 96)
  ctx.font = `700 22px ${PIXEL_FONT}`
  ctx.fillText('ПЕРЕДОВИК', w / 2, 150)
  ctx.fillText('ПРОИЗВОДСТВА', w / 2, 178)
  ctx.font = `600 14px ${MONO_FONT}`
  ctx.fillText('DevOps · 2018–2026', w / 2, 214)
}

// In Moscow a felt "best worker" pennant hangs under the nameplate; it opens the credentials.
function SovietCrest() {
  const desk = useDesk()
  const texture = useCanvasTexture(256, 320, drawPennant)
  return (
    <Prop id="pennant" name="Вымпел · shock-worker pennant · credentials" position={[-1.32, 0.95, -0.81]} hit={[0.2, 0.26, 0.03]} bubbleAt={[0, 0.16, 0.03]} onSelect={() => desk.openApp('credentials')}>
      <Part position={[0, 0.125, 0.002]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.004, 0.004, 0.22, 8]} />} color="#c9a24a" metalness={0.7} roughness={0.3} />
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[0.2, 0.25]} />
        <meshStandardMaterial map={texture} transparent roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </Prop>
  )
}

// A framed May Day print propped on the back of the Moscow desk.
function DeskPosterFrame() {
  const desk = useDesk()
  const photo = useImageTexture(MOSCOW_POSTERS.mayDay.file)
  const w = 0.2
  const h = w * MOSCOW_POSTERS.mayDay.aspect
  return (
    <Prop id="desk-poster" name="«Да здравствует 1 Мая!» · framed print · about me" position={[0.96, 0, -0.64]} rotation-y={-0.32} hit={[w + 0.04, h + 0.04, 0.06]} bubbleAt={[0, h + 0.1, 0]} onSelect={() => desk.openApp('about')}>
      <group position={[0, h / 2 + 0.02, 0]} rotation-x={-0.12}>
        <Part geometry={<boxGeometry args={[w + 0.03, h + 0.03, 0.014]} />} color="#5a3216" roughness={0.45} />
        <mesh position={[0, 0, 0.008]}>
          <planeGeometry args={[w, h]} />
          <meshStandardMaterial key={photo ? 'photo' : 'blank'} map={photo} color={photo ? '#ffffff' : '#b3121f'} roughness={0.35} />
        </mesh>
      </group>
      <Part position={[0, 0.12, -0.07]} rotation-x={0.42} geometry={<boxGeometry args={[0.03, 0.26, 0.008]} />} color="#3d2210" />
    </Prop>
  )
}

const noRaycast = () => null

// Background set dressing behind the Moscow cubicle: a board of honour and a ceiling banner.
function HonorBoard() {
  const board = useCanvasTexture(768, 512, drawHonorBoard)
  const photo = useImageTexture(MOSCOW_POSTERS.progress.file)
  const posterH = 0.86
  const posterW = posterH / MOSCOW_POSTERS.progress.aspect
  return (
    <group position={[1.15, -0.95, -2.25]} rotation-y={-0.12}>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.25, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.04, 2.5, 0.04]} />
          <meshStandardMaterial color="#5a3216" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 2.42, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[1.3, 0.86, 0.03]} />
        <meshStandardMaterial map={board} roughness={0.8} />
      </mesh>
      <mesh position={[-0.33, 2.37, 0.037]} raycast={noRaycast}>
        <planeGeometry args={[posterW * 0.82, posterH * 0.82]} />
        <meshStandardMaterial key={photo ? 'photo' : 'blank'} map={photo} color={photo ? '#ffffff' : '#c8402f'} roughness={0.85} />
      </mesh>
    </group>
  )
}

function LabourBanner() {
  const banner = useCanvasTexture(1024, 128, drawLabourBanner)
  return (
    <group position={[-1.0, 1.74, -2.7]}>
      {[-1.05, 1.05].map((x) => (
        <mesh key={x} position={[x, 0.55, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.004, 0.004, 0.8, 6]} />
          <meshStandardMaterial color="#888" metalness={0.6} />
        </mesh>
      ))}
      <mesh raycast={noRaycast}>
        <planeGeometry args={[2.3, 0.3]} />
        <meshStandardMaterial map={banner} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// Wooden счёты (Russian abacus): ten wires of ten beads, the two middle beads dark, as on the real thing.
function Abacus() {
  const rows = 8
  const [shifted, setShifted] = useState(0)
  return (
    <Prop id="abacus" name={`Счёты · ${shifted} rows tallied · click to count`} position={[0.8, 0, 0.3]} rotation-y={-0.15} hit={[0.3, 0.06, 0.2]} hitAt={[0, 0.02, 0]} bubbleAt={[0, 0.12, 0]} onSelect={() => { setShifted((n) => (n + 1) % (rows + 1)); sound.click?.() }}>
      {[-0.14, 0.14].map((x) => <Part key={x} position={[x, 0.012, 0]} geometry={<boxGeometry args={[0.018, 0.022, 0.2]} />} color="#6b3f1f" roughness={0.5} />)}
      {[-0.095, 0.095].map((z) => <Part key={z} position={[0, 0.012, z]} geometry={<boxGeometry args={[0.3, 0.022, 0.016]} />} color="#6b3f1f" roughness={0.5} />)}
      {Array.from({ length: rows }, (_, r) => {
        const z = -0.075 + r * (0.15 / (rows - 1))
        return (
          <group key={r} position={[0, 0.014, z]}>
            <mesh rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.0015, 0.0015, 0.27, 4]} />
              <meshStandardMaterial color="#cfcfcf" metalness={0.8} roughness={0.3} />
            </mesh>
            {Array.from({ length: 10 }, (_, b) => {
              const base = -0.115 + b * 0.016
              const x = r < shifted ? base + 0.07 : base
              return (
                <mesh key={b} position={[x, 0, 0]} rotation-z={Math.PI / 2}>
                  <cylinderGeometry args={[0.008, 0.008, 0.013, 10]} />
                  <meshStandardMaterial color={b === 4 || b === 5 ? '#2a1a10' : '#e8dcc0'} roughness={0.45} />
                </mesh>
              )
            })}
          </group>
        )
      })}
    </Prop>
  )
}

function DeskFlag() {
  const flag = useCanvasTexture(192, 96, (ctx, w, h) => {
    ctx.fillStyle = '#c8102e'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f3d27a'
    ctx.font = `700 30px ${PIXEL_FONT}`
    ctx.fillText('☭', 14, 40)
    ctx.font = `700 16px ${PIXEL_FONT}`
    ctx.fillText('★', 24, 16)
  })
  return (
    <group position={[-0.6, 0, -0.62]} rotation-y={0.35}>
      <mesh position={[0, 0.008, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.035, 0.04, 0.016, 18]} />
        <meshStandardMaterial color="#2a2622" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.16, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.003, 0.003, 0.3, 6]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0.07, 0.27, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.14, 0.07]} />
        <meshStandardMaterial map={flag} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  )
}

function Nameplate() {
  const desk = useDesk()
  const moscow = desk?.city === 'moscow'
  const texture = useCanvasTexture(512, 128, moscow ? drawMinistryNameplate : drawNameplate, [moscow])
  return (
    <Prop id="nameplate" name="Nameplate · about me" position={[-1.32, 1.26, -0.812]} hit={[0.34, 0.09, 0.03]} bubbleAt={[0, 0.1, 0.03]} onSelect={() => desk.openApp('about')}>
      <Part geometry={<boxGeometry args={[0.32, 0.08, 0.006]} />} material={<meshStandardMaterial map={texture} metalness={0.6} roughness={0.35} />} />
    </Prop>
  )
}

function drawCommitChart(ctx, w, h, data, moscow = false) {
  ctx.fillStyle = moscow ? '#1a0d0b' : '#0d1117'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = moscow ? '#5a1912' : '#30363d'
  ctx.lineWidth = 6
  ctx.strokeRect(4, 4, w - 8, h - 8)
  ctx.fillStyle = moscow ? '#f2c84b' : '#58d1c5'
  ctx.font = `700 22px ${PIXEL_FONT}`
  ctx.fillText(moscow ? 'ПЯТИЛЕТКА · ПЛАН ВЫПОЛНЕН' : 'GITHUB CADENCE · 2026', 24, 38)
  ctx.fillStyle = '#9da7b3'
  ctx.font = `600 13px ${MONO_FONT}`
  ctx.fillText(`${data?.totalContributions || 460} ${moscow ? 'коммитов · 5-year plan · click for stats' : 'contributions · click for stats'}`, 24, 60)

  const weeks = data?.weeks || []
  const palette = moscow ? ['#2a1512', '#5a1912', '#8e2a1f', '#c8402f', '#ff6a4a'] : ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353']
  const cols = Math.min(26, weeks.length || 26)
  const cell = 14
  const gap = 4
  const startX = 24
  const startY = 82
  for (let wIdx = 0; wIdx < cols; wIdx += 1) {
    const days = weeks[wIdx] || []
    for (let dIdx = 0; dIdx < 7; dIdx += 1) {
      const count = days[dIdx] ?? ((wIdx * 3 + dIdx * 2) % 6)
      const level = count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 6 ? 3 : 4
      ctx.fillStyle = palette[level]
      ctx.fillRect(startX + wIdx * (cell + gap), startY + dIdx * (cell + gap), cell, cell)
    }
  }
}

function CommitChartPoster() {
  const desk = useDesk()
  const [contribData, setContribData] = useState(null)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const load = () => {
      getContributions?.({ signal: controller.signal })
        ?.then((data) => {
          if (!cancelled && data) setContribData(data)
        })
        .catch(() => {})
    }
    load()
    const interval = window.setInterval(load, 300_000)
    return () => {
      cancelled = true
      controller.abort()
      window.clearInterval(interval)
    }
  }, [])

  const texture = useCanvasTexture(
    512,
    240,
    (ctx, w, h) => drawCommitChart(ctx, w, h, contribData, desk?.city === 'moscow'),
    [contribData, desk?.city],
  )

  return (
    <Prop
      id="commit-chart"
      name="GitHub cadence heatmap · click for stats"
      position={[1.824, 0.72, -0.05]}
      rotation-y={-Math.PI / 2}
      hit={[0.62, 0.3, 0.04]}
      bubbleAt={[0, 0.2, 0.04]}
      onSelect={() => desk.openApp('github')}
    >
      <Part position={[0, 0, -0.008]} geometry={<boxGeometry args={[0.62, 0.3, 0.014]} />} color="#1a1d24" roughness={0.6} />
      <mesh>
        <planeGeometry args={[0.58, 0.27]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </Prop>
  )
}

function SkylineWindow({ sky, layers, lowFx: tierLow }) {
  const layerRefs = useRef([])
  const { pointer } = useThree()
  const fx = useSkylineFx()
  const lowFx = tierLow || !fx
  useFrame(({ clock }) => {
    for (let index = 0; index < layerRefs.current.length; index += 1) {
      const group = layerRefs.current[index]
      if (!group) continue
      const depth = index + 1
      const pointerDrift = lowFx ? 0 : pointer.x * depth * 0.004
      group.position.x = pointerDrift + (lowFx ? 0 : Math.sin(clock.elapsedTime * 0.1 + index) * depth * 0.0015)
    }
  })
  return (
    <>
      <mesh position={[0, 1.72, -3.72]} renderOrder={0} raycast={() => null}>
        <planeGeometry args={[9, 2.6]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {layers.map((texture, index) => (
        <group
          key={index}
          ref={(node) => { layerRefs.current[index] = node }}
          position={[0, 0, -3.69 + index * 0.025]}
          renderOrder={index + 1}
        >
          <mesh position={[0, 1.72, 0]} raycast={() => null}>
            <planeGeometry args={[9, 2.6]} />
            <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  )
}

export function Room() {
  const desk = useDesk()
  const timePeriod = resolveTimePeriod(desk?.timePeriod ?? 'auto')
  const weather = desk?.weather ?? 'clear'
  const lampOn = desk?.lampOn ?? true
  const moscow = desk?.city === 'moscow'
  const env = useMemo(() => getEnvironmentProfile(timePeriod, weather), [timePeriod, weather])
  const [blotterIst, setBlotterIst] = useState(() => getIstClockParts(new Date()))
  useEffect(() => {
    const checkDay = () => {
      const next = getIstClockParts(new Date())
      setBlotterIst((prev) => (prev.dayKey === next.dayKey ? prev : next))
    }
    const timer = window.setInterval(checkDay, 30000)
    return () => window.clearInterval(timer)
  }, [])

  const fabric = useWrapped(useCanvasTexture(512, 512, moscow ? drawWoodPanel : drawFabric, [moscow]), 4, 3)
  const sideFabric = useWrapped(useCanvasTexture(512, 512, moscow ? drawWoodPanel : drawFabric, [moscow]), 2, 3)
  const carpet = useWrapped(useCanvasTexture(512, 512, moscow ? drawRedCarpet : drawCarpet, [moscow]), moscow ? 2 : 8, moscow ? 2 : 6)
  const ceiling = useWrapped(useCanvasTexture(1024, 512, drawCeiling), 2, 3)
  const lowFx = detectQualityTier() === 'low'
  const skylineLayout = useMemo(() => generateSkylineLayout(), [])
  const skylineWidth = lowFx ? 1024 : 2048
  const skylineHeight = lowFx ? 320 : 640
  const skylineSky = useCanvasTexture(
    skylineWidth,
    skylineHeight,
    (ctx, w, h) => drawSkylineSky(ctx, w, h, timePeriod, weather),
    [timePeriod, weather, lowFx],
  )
  const drawLayer = (index) => (ctx, w, h) => (moscow
    ? drawMoscowLayer(ctx, w, h, timePeriod, weather, index, lowFx)
    : drawSkylineLayer(ctx, w, h, timePeriod, weather, skylineLayout, index, lowFx))
  const skylineFar = useCanvasTexture(skylineWidth, skylineHeight, drawLayer(0), [timePeriod, weather, skylineLayout, lowFx, moscow])
  const skylineMiddle = useCanvasTexture(skylineWidth, skylineHeight, drawLayer(1), [timePeriod, weather, skylineLayout, lowFx, moscow])
  const skylineNear = useCanvasTexture(skylineWidth, skylineHeight, drawLayer(2), [timePeriod, weather, skylineLayout, lowFx, moscow])
  const skylineLayers = [skylineFar, skylineMiddle, skylineNear]
  const blotter = useCanvasTexture(
    1024,
    560,
    (ctx, w, h) => drawBlotter(ctx, w, h, blotterIst),
    [blotterIst.dayKey],
  )
  return (
    <group>
      {/* Laminate work surface with a dark T-moulding edge (polished walnut in the Moscow ministry). */}
      <mesh position={[-0.1, -0.03, -0.02]} receiveShadow castShadow>
        <boxGeometry args={[3.9, 0.06, 1.62]} />
        <meshStandardMaterial color={moscow ? '#5a3520' : '#cbbfa7'} roughness={moscow ? 0.32 : 0.62} />
      </mesh>
      <mesh position={[-0.1, -0.03, 0.795]}>
        <boxGeometry args={[3.9, 0.062, 0.012]} />
        <meshStandardMaterial color={moscow ? '#2e1a0e' : '#5b4a3a'} roughness={0.5} />
      </mesh>
      {/* Raised 3D desk blotter slab (top y=0.004) with polygonOffset to avoid surface Z-fighting */}
      <mesh position={[0.02, 0.002, 0.2]} receiveShadow>
        <boxGeometry args={[1.72, 0.004, 0.94]} />
        <meshStandardMaterial map={blotter} color={moscow ? '#7fae8a' : '#ffffff'} roughness={0.88} />
      </mesh>

      <Partition length={3.9} position={[-0.1, 0, -0.85]} fabric={fabric} tint={env.ambientTint} />
      <Partition length={1.75} position={[1.86, 0, 0.0]} rotationY={Math.PI / 2} fabric={sideFabric} tint={env.ambientTint} />
      <Partition length={1.75} position={[-2.06, 0, 0.0]} rotationY={Math.PI / 2} fabric={sideFabric} tint={env.ambientTint} />
      <Partition length={3.4} position={[-1.2, 0, -2.4]} fabric={fabric} top={0.78} tint={env.ambientTint} />
      <Partition length={2.6} position={[2.4, 0, -2.0]} fabric={fabric} top={0.78} tint={env.ambientTint} />

      <mesh position={[0, -0.95, 0.8]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial map={carpet} roughness={1} />
      </mesh>

      {/* Drop ceiling with buzzing fluorescent troffers. */}
      <mesh position={[0, 2.7, 0.2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial map={ceiling} color={env.ambientTint} roughness={1} />
      </mesh>
      {[[-1.4, -0.6], [1.2, -0.6], [-1.4, -2.4], [1.2, -2.4], [0, 1.1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 2.69, z]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[1.2, 0.6]} />
          <meshBasicMaterial color={env.lighting.fluorescentColor} toneMapped={false} />
        </mesh>
      ))}

      <SkylineWindow sky={skylineSky} layers={skylineLayers} lowFx={lowFx} />
      {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => (
        <mesh key={x} position={[x, 1.72, -3.58]}>
          <boxGeometry args={[0.07, 2.6, 0.05]} />
          <meshStandardMaterial color="#2e2e33" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.44, -3.58]}>
        <boxGeometry args={[9, 0.08, 0.1]} />
        <meshStandardMaterial color="#2e2e33" metalness={0.5} roughness={0.4} />
      </mesh>

      <Suspense fallback={null}>
        <OfficeLife timePeriod={timePeriod} weather={weather} lampOn={lampOn} />
      </Suspense>

      <Poster id="poster-loop" name={moscow ? '«Ленин» · banner over the Kremlin · my approach' : 'The DevOps loop · my approach'} x={-0.78} y={moscow ? 1.0 : 1.02} draw={moscow ? drawPlanPoster : drawLoopPoster} photo={moscow ? MOSCOW_POSTERS.lenin : null} variant={moscow ? 'moscow' : 'nyc'} app="approach" tilt={0.015} />
      <WallIstClockAndCalendar />
      <Poster id="poster-beck" name={moscow ? '«Во имя мира» · about me' : 'First, make it work. · about me'} x={0.02} draw={moscow ? drawWorkPoster : drawBeckPoster} photo={moscow ? MOSCOW_POSTERS.peace : null} variant={moscow ? 'moscow' : 'nyc'} app="about" tilt={-0.01} />
      <Poster id="poster-ship" name={moscow ? '«Страна Октября — родина космонавтики» · everything I\'ve shipped' : 'Ship it. · everything I\'ve shipped'} x={0.72} draw={moscow ? drawSputnikPoster : drawShipPoster} photo={moscow ? MOSCOW_POSTERS.sputnik : null} variant={moscow ? 'moscow' : 'nyc'} app="projects" tilt={0.02} />
      <Nameplate />
      {moscow ? (
        <>
          <StickyNote key="m-ops" id="sticky-ops" position={[-0.36, 0.72, -0.814]} notes={['позвонить\nв ГОСПЛАН', 'проверить\nЭВМ!', 'без\nпростоя']} color="#f7e463" rotation={0.06} />
          <StickyNote key="m-rollback" id="sticky-rollback" position={[0.33, 0.66, -0.814]} notes={['план\nотката!!', 'отчёт\nв райком', '5 секретов\nна столе?']} color="#ff9fc0" rotation={-0.05} />
          <StickyNote key="m-ext" id="sticky-ext" position={[1.06, 0.74, -0.814]} notes={['доб. 42', 'спроси\nв ЭВМ', 'гостевая\nкнига']} color="#a8e6a1" rotation={0.03} />
        </>
      ) : (
        <>
          <StickyNote key="n-ops" id="sticky-ops" position={[-0.36, 0.72, -0.814]} notes={['call ops\nre: pager', 'check aks\nnodes!', 'zero\ndowntime']} color="#f7e463" rotation={0.06} />
          <StickyNote key="n-rollback" id="sticky-rollback" position={[0.33, 0.66, -0.814]} notes={['rollback\nplan!!', 'tf plan\nbefore!', '5 secrets\non desk?']} color="#ff9fc0" rotation={-0.05} />
          <StickyNote key="n-ext" id="sticky-ext" position={[1.06, 0.74, -0.814]} notes={['ext. 4207', 'ask cmd\nin mac', 'guestbook\nin OS']} color="#a8e6a1" rotation={0.03} />
        </>
      )}
      {moscow && (
        <>
          <SovietCrest />
          <Poster id="poster-motherland" name="«На защиту Родины» · credentials" x={-1.7} y={0.93} photo={MOSCOW_POSTERS.motherland} app="credentials" tilt={-0.012} />
          <DeskPosterFrame />
          <Abacus />
          <DeskFlag />
          <HonorBoard />
          <LabourBanner />
        </>
      )}
      <CommitChartPoster />
    </group>
  )
}

export function Lights() {
  const desk = useDesk()
  const lampOn = desk?.lampOn ?? true
  const timePeriod = resolveTimePeriod(desk?.timePeriod ?? 'auto')
  const weather = desk?.weather ?? 'clear'
  const env = useMemo(() => getEnvironmentProfile(timePeriod, weather), [timePeriod, weather])

  const ambientRef = useRef()
  const hemiRef = useRef()
  const dirRef = useRef()
  const windowRef = useRef()
  const screenRef = useRef()

  const targetColors = useMemo(() => ({
    ambient: new THREE.Color(),
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    dir: new THREE.Color(),
    window: new THREE.Color(),
    stormFlash: new THREE.Color('#d2e6ff'),
  }), [])

  const lightning = useRef({ timer: 0, nextAt: 6.2, pulse: 0 })

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const speed = 5.5

    let flashBoost = 0
    if (weather === 'storm') {
      const s = lightning.current
      s.timer += delta
      if (s.timer >= s.nextAt) {
        s.timer = 0
        s.nextAt = 6.5 + ((Math.sin(clock.elapsedTime * 13.7) * 0.5 + 0.5) * 7)
        s.pulse = 1
      }
      s.pulse = Math.max(0, s.pulse - delta * 2.8)
      const doubleStrike = s.pulse > 0.45 && s.pulse < 0.68 ? 0.85 : s.pulse
      flashBoost = doubleStrike
    } else {
      lightning.current.pulse = 0
    }

    targetColors.ambient.set(env.lighting.ambientColor)
    targetColors.hemiSky.set(env.lighting.hemiSky)
    targetColors.hemiGround.set(env.lighting.hemiGround)
    targetColors.dir.set(env.lighting.dirColor)
    targetColors.window.set(env.lighting.windowLightColor)
    if (flashBoost > 0.01) {
      targetColors.window.lerp(targetColors.stormFlash, Math.min(1, flashBoost * 0.85))
    }

    const ambGoal = (lampOn ? env.lighting.ambientIntensity : env.lighting.ambientDimIntensity) + flashBoost * 0.25
    const hemiGoal = (lampOn ? env.lighting.hemiIntensity : env.lighting.hemiDimIntensity) + flashBoost * 0.22
    const dirGoal = (lampOn ? env.lighting.dirIntensity : env.lighting.dirDimIntensity) + flashBoost * 0.2
    const winGoal = env.lighting.windowLightIntensity + flashBoost * 1.4
    const scrGoal = lampOn ? 0.3 : (timePeriod === 'night' ? 0.92 : 0.78)

    if (ambientRef.current) {
      ambientRef.current.color.lerp(targetColors.ambient, Math.min(1, delta * speed))
      ambientRef.current.intensity = THREE.MathUtils.damp(ambientRef.current.intensity, ambGoal, speed, delta)
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerp(targetColors.hemiSky, Math.min(1, delta * speed))
      hemiRef.current.groundColor.lerp(targetColors.hemiGround, Math.min(1, delta * speed))
      hemiRef.current.intensity = THREE.MathUtils.damp(hemiRef.current.intensity, hemiGoal, speed, delta)
    }
    if (dirRef.current) {
      dirRef.current.color.lerp(targetColors.dir, Math.min(1, delta * speed))
      dirRef.current.intensity = THREE.MathUtils.damp(dirRef.current.intensity, dirGoal, speed, delta)
      dirRef.current.position.x = THREE.MathUtils.damp(dirRef.current.position.x, env.lighting.dirPosition[0], speed, delta)
      dirRef.current.position.y = THREE.MathUtils.damp(dirRef.current.position.y, env.lighting.dirPosition[1], speed, delta)
      dirRef.current.position.z = THREE.MathUtils.damp(dirRef.current.position.z, env.lighting.dirPosition[2], speed, delta)
    }
    if (windowRef.current) {
      windowRef.current.color.lerp(targetColors.window, Math.min(1, delta * (flashBoost > 0.05 ? 24 : speed)))
      windowRef.current.intensity = THREE.MathUtils.damp(windowRef.current.intensity, winGoal, flashBoost > 0.05 ? 24 : speed, delta)
    }
    if (screenRef.current) {
      screenRef.current.intensity = THREE.MathUtils.damp(screenRef.current.intensity, scrGoal, speed, delta)
      screenRef.current.distance = THREE.MathUtils.damp(screenRef.current.distance, lampOn ? 1.4 : 2.2, speed, delta)
    }
  })

  // Office fluorescents & exterior window spill react smoothly to shift & weather.
  return (
    <>
      <ambientLight ref={ambientRef} intensity={env.lighting.ambientIntensity} color={env.lighting.ambientColor} />
      <hemisphereLight ref={hemiRef} args={[env.lighting.hemiSky, env.lighting.hemiGround, env.lighting.hemiIntensity]} />
      <directionalLight
        ref={dirRef}
        position={env.lighting.dirPosition}
        intensity={env.lighting.dirIntensity}
        color={env.lighting.dirColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-1}
      />
      <pointLight ref={windowRef} position={[0, 1.9, -2.5]} intensity={env.lighting.windowLightIntensity} distance={7.5} decay={1.3} color={env.lighting.windowLightColor} />
      <pointLight ref={screenRef} position={[0, 0.38, 0.15]} intensity={lampOn ? 0.3 : 0.78} distance={lampOn ? 1.4 : 2.1} color="#5fd0d0" />
    </>
  )
}

export function Lamp() {
  const { lampOn, toggleLamp } = useDesk()
  const target = useMemo(() => new THREE.Object3D(), [])
  const armRef = useRef()
  const shadeRef = useRef()
  const chainRef = useRef()
  const bulbMatRef = useRef()
  const spotRef = useRef()
  const bounceRef = useRef()
  const motesRef = useRef()
  const stateRef = useRef({ prev: lampOn, toggledAt: -10 })
  const nightRef = useRef(false)
  const ambientMotion = useMemo(() => !prefersReducedMotion() && detectQualityTier() !== 'low', [])

  useEffect(() => {
    const sync = (env) => { nightRef.current = env.timePeriod === 'night' }
    sync(sound.getEnvironment())
    return sound.subscribeEnvironment(sync)
  }, [])

  const moteSeeds = useMemo(
    () =>
      Array.from({ length: LAMP_MOTE_COUNT }, (_, idx) => ({
        phase: idx * 0.43,
        rx: 0.03 + ((idx * 17) % 10) * 0.011,
        rz: 0.03 + ((idx * 23) % 10) * 0.011,
        speed: 0.25 + (idx % 5) * 0.09,
        scale: 0.7 + (idx % 4) * 0.25,
      })),
    [],
  )

  useEffect(() => {
    if (stateRef.current.prev !== lampOn) {
      stateRef.current.prev = lampOn
      stateRef.current.toggledAt = now()
    }
  }, [lampOn])

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    const age = now() - stateRef.current.toggledAt
    let factor = lampOn ? 1 : 0
    if (lampOn && age >= 0 && age < 0.45) {
      // Warm tungsten filament surge & settle
      factor = 1 + Math.sin((age / 0.45) * Math.PI) * 0.32 * Math.exp(-age * 4)
    }
    const flicker = ambientMotion && lampOn && nightRef.current ? lampFlicker(t, 1) : 1
    const speed = lampOn ? 16 : 12
    if (bulbMatRef.current) {
      bulbMatRef.current.emissiveIntensity = THREE.MathUtils.damp(bulbMatRef.current.emissiveIntensity, factor * 4 * flicker, speed, delta)
    }
    if (spotRef.current) {
      spotRef.current.intensity = THREE.MathUtils.damp(spotRef.current.intensity, factor * 7 * flicker, speed, delta)
    }
    if (bounceRef.current) {
      bounceRef.current.intensity = THREE.MathUtils.damp(bounceRef.current.intensity, factor * 1.1, speed, delta)
    }

    // Mechanical pull-chain yank + gooseneck shade nod
    const springImpulse = age >= 0 && age < 1.3 ? Math.sin(age * 16) * Math.exp(-age * 4.5) : 0
    if (armRef.current) {
      armRef.current.rotation.z = -0.12 - springImpulse * 0.045
    }
    if (shadeRef.current) {
      shadeRef.current.rotation.z = -springImpulse * 0.09
    }
    if (chainRef.current) {
      const pullDrop = age >= 0 && age < 0.24 ? Math.sin((age / 0.24) * Math.PI) * -0.022 : 0
      chainRef.current.position.y = -0.09 + pullDrop
      chainRef.current.rotation.z = springImpulse * 0.32 + Math.sin(t * 1.2) * 0.02
    }

    if (motesRef.current) {
      const showMotes = lampOn || factor > 0.08
      motesRef.current.visible = showMotes
      if (showMotes) {
        for (let i = 0; i < LAMP_MOTE_COUNT; i += 1) {
          const seed = moteSeeds[i]
          const u = (t * seed.speed * 0.35 + seed.phase) % 1
          const y = -0.12 - u * 0.48
          const spread = 0.04 + u * 0.16
          _moteDummy.position.set(
            Math.cos(t * 0.8 + seed.phase) * spread + (seed.rx - 0.07),
            y,
            Math.sin(t * 0.72 + seed.phase) * spread + (seed.rz - 0.07),
          )
          const fade = Math.sin(u * Math.PI) * seed.scale
          _moteDummy.scale.setScalar(fade)
          _moteDummy.updateMatrix()
          motesRef.current.setMatrixAt(i, _moteDummy.matrix)
        }
        motesRef.current.instanceMatrix.needsUpdate = true
      }
    }
  })

  return (
    <Prop id="lamp" name={lampOn ? 'Lamp · click to switch off' : 'Lamp · click to switch on'} onSelect={toggleLamp} {...LAMP_HITBOX}>
      <primitive object={target} position={[0.6, 0, 0.62]} />
      <Part position={[0, 0.015, 0]} geometry={<cylinderGeometry args={[0.09, 0.1, 0.03, 32]} />} color="#26221e" roughness={0.4} />
      <Part position={[0, 0.36, 0]} geometry={<cylinderGeometry args={[0.012, 0.012, 0.7, 12]} />} color="#2f2a25" metalness={0.4} roughness={0.4} />
      <group ref={armRef} position={[0, 0.71, 0]} rotation={[0, -0.5, -0.12]}>
        <Part position={[0.19, 0, 0]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.011, 0.011, 0.38, 12]} />} color="#2f2a25" metalness={0.4} roughness={0.4} />
        <group ref={shadeRef} position={[0.38, -0.03, 0]}>
          <Part position={[0, -0.03, 0]} geometry={<coneGeometry args={[0.085, 0.13, 32, 1, true]} />} material={<meshStandardMaterial color="#1e1a17" side={THREE.DoubleSide} roughness={0.5} />} />
          <mesh position={[0, -0.085, 0]}>
            <sphereGeometry args={[0.034, 16, 16]} />
            <meshStandardMaterial ref={bulbMatRef} color="#fff3d6" emissive="#ffd98a" emissiveIntensity={lampOn ? 4 : 0} />
          </mesh>
          {/* Brass beaded pull-switch chain */}
          <group ref={chainRef} position={[-0.045, -0.09, 0.02]}>
            <mesh position={[0, -0.035, 0]}>
              <cylinderGeometry args={[0.0018, 0.0018, 0.07, 6]} />
              <meshStandardMaterial color="#d4b36a" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.074, 0]}>
              <sphereGeometry args={[0.006, 8, 8]} />
              <meshStandardMaterial color="#e3c578" metalness={0.7} roughness={0.25} />
            </mesh>
          </group>
          <instancedMesh ref={motesRef} args={[null, null, LAMP_MOTE_COUNT]} frustumCulled={false}>
            <sphereGeometry args={[0.0028, 6, 6]} />
            <meshBasicMaterial color="#ffedc2" transparent opacity={0.32} depthWrite={false} />
          </instancedMesh>
          <spotLight
            ref={spotRef}
            position={[0, -0.08, 0]}
            target={target}
            intensity={lampOn ? 7 : 0}
            angle={1.05}
            penumbra={0.75}
            distance={4}
            decay={1.6}
            color="#ffc98a"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
          />
          <pointLight ref={bounceRef} position={[0, -0.05, 0.05]} intensity={lampOn ? 1.1 : 0} distance={2.6} color="#ffb877" />
        </group>
      </group>
    </Prop>
  )
}

function Rocket({ active, ...props }) {
  const desk = useDesk()
  const ref = useRef()
  const flameRef = useRef()
  const flameMatRef = useRef()
  const start = useRef(-10)
  useFrame(({ clock }) => {
    const t = now() - start.current
    const activePulse = t >= 0 && t < 1.35
    if (ref.current) {
      const idleBob = Math.sin(clock.elapsedTime * 1.4) * 0.002
      if (activePulse) {
        const decay = Math.exp(-t * 2.3)
        ref.current.rotation.z = Math.sin(t * 22) * 0.22 * decay
        ref.current.position.y = Math.sin((t / 1.35) * Math.PI) * 0.045 * decay + Math.abs(Math.sin(t * 11)) * 0.014 * decay
      } else {
        ref.current.rotation.z = 0
        ref.current.position.y = idleBob
      }
    }
    if (flameRef.current && flameMatRef.current) {
      const flare = activePulse ? Math.max(0, 1 - t / 1.1) : 0
      flameRef.current.visible = flare > 0.02
      flameRef.current.scale.set(1, 0.6 + Math.sin(t * 48) * 0.28 + flare * 0.6, 1)
      flameMatRef.current.emissiveIntensity = flare * 3.8
      flameMatRef.current.opacity = flare * 0.9
    }
  })
  return (
    <group {...props}>
      <Prop id="rocket" child enabled={active} name="Rocket · it wiggles" hit={[0.12, 0.34, 0.12]} hitAt={[0, 0.16, 0]} bubbleAt={[0, 0.38, 0]} onSelect={() => { start.current = now(); sound.blip(520); desk.unlockSecret?.('shelf') }}>
        <group ref={ref}>
          <Part position={[0, 0.13, 0]} geometry={<cylinderGeometry args={[0.04, 0.045, 0.2, 24]} />} color="#ece6da" roughness={0.4} />
          <Part position={[0, 0.275, 0]} geometry={<coneGeometry args={[0.04, 0.09, 24]} />} color="#c8402f" roughness={0.4} />
          <Part position={[0, 0.17, 0.042]} rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.017, 0.017, 0.01, 18]} />} color="#5fb8b8" />
          {[0, 1, 2].map((index) => (
            <group key={index} rotation-y={(index * Math.PI * 2) / 3}>
              <Part position={[0, 0.05, 0.05]} geometry={<boxGeometry args={[0.005, 0.07, 0.05]} />} color="#c8402f" />
            </group>
          ))}
          <Part position={[0, 0.02, 0]} geometry={<cylinderGeometry args={[0.03, 0.022, 0.03, 18]} />} color="#2a2522" />
          <mesh ref={flameRef} position={[0, -0.005, 0]} rotation-x={Math.PI} visible={false}>
            <coneGeometry args={[0.02, 0.045, 14]} />
            <meshStandardMaterial ref={flameMatRef} color="#ffae42" emissive="#ff7b1c" emissiveIntensity={0} transparent opacity={0} />
          </mesh>
        </group>
      </Prop>
    </group>
  )
}

function Planet({ active, ...props }) {
  const desk = useDesk()
  const ref = useRef()
  const start = useRef(-10)
  useFrame((_, delta) => {
    if (!ref.current) return
    const t = now() - start.current
    ref.current.position.y = t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 0.16 : 0
    ref.current.rotation.y += delta * 0.25
  })
  return (
    <group {...props}>
      <Prop id="planet" child enabled={active} name="Planet · it jumps" hit={[0.17, 0.17, 0.17]} bubbleAt={[0, 0.16, 0]} onSelect={() => { start.current = now(); sound.blip(330); desk.unlockSecret?.('shelf') }}>
        <group ref={ref}>
          <Part geometry={<icosahedronGeometry args={[0.078, 1]} />} material={<meshStandardMaterial color="#b8352a" flatShading roughness={0.8} />} />
          {[[0.05, 0.04, 0.045], [-0.04, -0.02, 0.06], [0.02, -0.05, -0.055]].map((position, index) => (
            <mesh key={index} position={position}><sphereGeometry args={[0.016, 8, 8]} /><meshStandardMaterial color="#7d2019" flatShading /></mesh>
          ))}
        </group>
      </Prop>
    </group>
  )
}

function drawRobotFace(ctx, w, h) {
  ctx.fillStyle = '#0f1f12'; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#6fe65f'
  const px = 10
  ;[[4, 3], [11, 3], [4, 4], [11, 4], [3, 8], [12, 8], [4, 9], [5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9], [11, 9]].forEach(([x, y]) => ctx.fillRect(x * px, y * px, px - 1, px - 1))
}

function Robot({ active, ...props }) {
  const desk = useDesk()
  const head = useRef()
  const start = useRef(-10)
  const face = useCanvasTexture(160, 120, drawRobotFace)
  useFrame(({ clock }) => {
    if (!head.current) return
    const t = now() - start.current
    const groove = desk.radio && !desk.radio.paused ? Math.sin(clock.elapsedTime * 5.2) * 0.08 : 0
    head.current.rotation.z = 0.14 + groove + (t < 1.2 ? Math.sin(t * 12) * 0.18 * (1.2 - t) : 0)
  })
  const orange = '#e2632b'
  if (desk.city === 'moscow') {
    // A bronze "best worker" bust on a marble plinth, the kind every ministry shelf had.
    const bronze = '#8a6a3a'
    return (
      <group {...props}>
        <Prop id="robot" child enabled={active} name="Бронзовый бюст · doorway to my previous portfolio ↗" hit={[0.2, 0.3, 0.2]} hitAt={[0, 0.14, 0]} bubbleAt={[0, 0.34, 0]} onSelect={() => { desk.unlockSecret?.('shelf'); window.open(staticPortfolioUrl, '_blank', 'noopener') }}>
          <Part position={[0, 0.03, 0]} geometry={<boxGeometry args={[0.12, 0.06, 0.1]} />} color="#e4ddd0" roughness={0.25} />
          <Part position={[0, 0.1, 0]} geometry={<cylinderGeometry args={[0.04, 0.075, 0.09, 16]} />} color={bronze} metalness={0.75} roughness={0.35} />
          <Part position={[0, 0.155, 0]} geometry={<cylinderGeometry args={[0.02, 0.024, 0.03, 12]} />} color={bronze} metalness={0.75} roughness={0.35} />
          <group ref={head} position={[0, 0.2, 0]}>
            <Part geometry={<sphereGeometry args={[0.042, 16, 14]} />} color={bronze} metalness={0.75} roughness={0.35} />
          </group>
        </Prop>
      </group>
    )
  }
  return (
    <group {...props}>
      <Prop
        id="robot"
        child
        enabled={active}
        name="Robot · doorway to my previous portfolio ↗"
        hit={[0.2, 0.28, 0.2]}
        hitAt={[0, 0.13, 0.03]}
        bubbleAt={[0, 0.34, 0]}
        onSelect={() => { start.current = now(); desk.unlockSecret?.('shelf'); window.open(staticPortfolioUrl, '_blank', 'noopener') }}
      >
        <Part position={[0, 0.06, 0]} geometry={<boxGeometry args={[0.13, 0.09, 0.08]} />} color={orange} roughness={0.5} />
        {['#4f9d5d', '#3a6ea5', '#c8402f'].map((color, index) => (
          <mesh key={color} position={[-0.035 + index * 0.022, 0.065, 0.041]}><boxGeometry args={[0.016, 0.024, 0.004]} /><meshStandardMaterial color={color} /></mesh>
        ))}
        <group ref={head} position={[0, 0.17, 0]}>
          <Part geometry={<boxGeometry args={[0.16, 0.12, 0.1]} />} color={orange} roughness={0.5} />
          <mesh position={[0, 0, 0.051]}><planeGeometry args={[0.12, 0.085]} /><meshBasicMaterial map={face} toneMapped={false} /></mesh>
          <Part position={[-0.065, 0.085, 0]} rotation-z={0.3} geometry={<boxGeometry args={[0.015, 0.06, 0.02]} />} color="#ece6da" />
          <Part position={[0.065, 0.085, 0]} rotation-z={-0.3} geometry={<boxGeometry args={[0.015, 0.06, 0.02]} />} color="#ece6da" />
        </group>
        {[-0.035, 0.035].map((x) => (
          <group key={x}>
            <Part position={[x, 0.02, 0.07]} rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.012, 0.012, 0.11, 10]} />} color="#c9c3b7" />
            <Part position={[x, 0.025, 0.13]} geometry={<boxGeometry args={[0.035, 0.04, 0.03]} />} color={orange} />
          </group>
        ))}
      </Prop>
    </group>
  )
}

export function Shelf() {
  const desk = useDesk()
  const posts = [[-0.27, -0.14], [0.27, -0.14], [-0.27, 0.14], [0.27, 0.14]]
  return (
    <group position={[1.4, 0, -0.44]}>
      <Prop id="shelf" name="The shelf" enabled={desk.top !== 'shelf'} onSelect={() => desk.focus('shelf')} hit={[0.6, 1.3, 0.34]} hitAt={[0, 0.65, 0]} bubbleAt={[0, 1.42, 0]}>
        {posts.map(([x, z]) => <Part key={`${x}${z}`} position={[x, 0.66, z]} geometry={<boxGeometry args={[0.03, 1.32, 0.03]} />} color={WOOD} />)}
        {[0.44, 0.9, 1.31].map((y) => <Part key={y} position={[0, y, 0]} geometry={<boxGeometry args={[0.6, 0.025, 0.32]} />} color={WOOD} />)}
        {[0.85, -0.85].map((angle) => <Part key={angle} position={[0, 0.67, -0.15]} rotation-z={angle} geometry={<boxGeometry args={[0.02, 0.74, 0.015]} />} color="#8d6234" />)}
      </Prop>
      <Rocket active={desk.top === 'shelf'} position={[-0.13, 0.912, 0]} />
      <Planet active={desk.top === 'shelf'} position={[0.13, 0.993, 0]} />
      <Robot active={desk.top === 'shelf'} position={[0.15, 0.452, 0.02]} rotation-y={-0.25} />
      <Binders active={desk.top === 'shelf'} position={[-0.12, 0.452, 0.0]} />
    </group>
  )
}

const BINDER_COLORS = ['#0b6f6f', '#c8402f', '#e8a33d', '#3a6ea5', '#4f9d5d', '#efe8d8', '#2a2a2a', '#8e6cc0', '#0b6f6f', '#c8402f']

const SOVIET_FOLDER_COLORS = ['#c8b48a', '#b89f72', '#8a7a5a', '#c8b48a', '#6e5a3e', '#d2c29c', '#9a8a68', '#b89f72', '#c8b48a', '#7a2a1e']

function drawBinderLabel(ctx, w, h, moscow) {
  ctx.fillStyle = '#f4efe1'; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#111'; ctx.font = `700 22px ${PIXEL_FONT}`; ctx.textAlign = 'center'
  ctx.fillText(moscow ? 'ДЕЛО №' : 'CERTS', w / 2, 30)
}

// One binder per certification, filed on the top shelf.
function Binders({ active, ...props }) {
  const desk = useDesk()
  const moscow = desk.city === 'moscow'
  const label = useCanvasTexture(128, 40, (ctx, w, h) => drawBinderLabel(ctx, w, h, moscow), [moscow])
  const colors = moscow ? SOVIET_FOLDER_COLORS : BINDER_COLORS
  return (
    <group {...props}>
      <Prop id="binders" child enabled={active} name={`Certifications · ${BINDER_COLORS.length} on file`} onSelect={() => desk.openApp('credentials')} hit={[0.3, 0.2, 0.22]} hitAt={[0, 0.1, 0]} bubbleAt={[0, 0.25, 0]}>
        {colors.map((color, index) => (
          <Part key={index} position={[-0.135 + index * 0.03, 0.09, 0]} rotation-z={index === 9 ? -0.2 : 0} geometry={<boxGeometry args={[0.026, 0.18, 0.2]} />} color={color} roughness={0.6} />
        ))}
        <mesh position={[0, 0.12, 0.101]}><planeGeometry args={[0.16, 0.05]} /><meshStandardMaterial map={label} /></mesh>
      </Prop>
    </group>
  )
}

function drawMugLabel(ctx, w, h, moscow) {
  ctx.clearRect(0, 0, w, h)
  ctx.textAlign = 'center'
  if (moscow) {
    // Soviet "Олимпиада-80" souvenir mug for the Moscow office.
    ctx.fillStyle = '#b3121f'
    ctx.font = `900 30px Georgia, serif`
    ctx.fillText('★ МОСКВА ★', w / 2, 40)
    ctx.font = `700 30px Georgia, serif`
    ctx.fillText('ОЛИМПИАДА-80', w / 2, 80)
    return
  }
  ctx.fillStyle = '#111'
  ctx.font = `900 58px Georgia, serif`
  ctx.fillText('I', w * 0.22, 74)
  ctx.fillText('NY', w * 0.72, 74)
  ctx.fillStyle = '#d0142c'
  ctx.font = `900 64px Georgia, serif`
  ctx.fillText('♥', w * 0.42, 76)
}

export function Mug() {
  const desk = useDesk()
  const moscow = desk.city === 'moscow'
  const label = useCanvasTexture(256, 96, (ctx, w, h) => drawMugLabel(ctx, w, h, moscow), [moscow])
  const [sips, setSips] = useState(0)
  const cupRef = useRef()
  const liquidRef = useRef()
  const steamRef = useRef()
  const steamBurstAt = useRef(-10)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const dt = now() - steamBurstAt.current
    const boost = Math.max(0, 1 - dt / 2.2)
    if (cupRef.current) {
      if (dt >= 0 && dt < 0.88) {
        if (dt < 0.56) {
          // Lift up toward user + sip tilt
          const arc = Math.sin((dt / 0.56) * Math.PI)
          cupRef.current.position.y = 0.004 + arc * 0.052
          cupRef.current.rotation.z = arc * 0.34
          cupRef.current.rotation.x = arc * 0.09
        } else {
          // Settle bounce back onto cork coaster
          const setT = dt - 0.56
          const bounce = Math.abs(Math.sin(setT * 24)) * Math.exp(-setT * 11) * 0.009
          cupRef.current.position.y = 0.004 + bounce
          cupRef.current.rotation.z = Math.sin(setT * 22) * Math.exp(-setT * 10) * 0.08
          cupRef.current.rotation.x = 0
        }
      } else {
        cupRef.current.position.y = 0.004
        cupRef.current.rotation.z = 0
        cupRef.current.rotation.x = 0
      }
    }
    if (liquidRef.current) {
      const sloshAge = Math.max(0, dt - 0.35)
      const slosh = dt >= 0.35 && sloshAge < 2.2 ? Math.exp(-sloshAge * 2.2) : 0
      liquidRef.current.rotation.x = -Math.PI / 2 + Math.sin(t * 7.5) * 0.08 * slosh
      liquidRef.current.rotation.y = Math.cos(t * 6.2) * 0.06 * slosh
    }
    const group = steamRef.current
    if (!group) return
    group.children.forEach((puff, index) => {
      const phase = (t * (0.4 + boost * 0.52) + index / group.children.length) % 1
      puff.position.y = 0.108 + phase * (0.13 + boost * 0.08)
      puff.position.x = Math.sin(t * 2.0 + index * 1.4 + phase * 4) * (0.008 + phase * 0.012)
      puff.position.z = Math.cos(t * 1.6 + index * 1.9 + phase * 3.5) * (0.007 + phase * 0.01)
      const scale = 0.45 + Math.sin(phase * Math.PI) * (0.68 + boost * 0.48)
      puff.scale.set(scale * 0.9, scale * 1.65, scale * 0.9)
      if (puff.material) {
        puff.material.opacity = Math.sin(phase * Math.PI) * (0.21 + boost * 0.16)
      }
    })
  })
  return (
    <Prop
      id="mug"
      name={moscow ? (sips ? `Стакан чая · ${sips} sip${sips === 1 ? '' : 's'} of tea` : 'Стакан чая в подстаканнике · click for a sip') : sips ? `/dev/coffee · ${sips} sip${sips === 1 ? '' : 's'} taken` : '/dev/coffee · click for a sip'}
      position={[-0.38, 0.004, 0.44]}
      hit={[0.12, 0.12, 0.1]}
      hitAt={[0.01, 0.05, 0]}
      bubbleAt={[0, 0.16, 0]}
      onSelect={() => {
        steamBurstAt.current = now()
        setSips((count) => count + 1)
        desk.unlockSecret?.('coffee')
        sound.blip(260)
      }}
    >
      {/* Cork coaster anchored directly on the blotter */}
      <mesh position={[0, 0.002, 0]} receiveShadow>
        <cylinderGeometry args={[0.052, 0.054, 0.004, 24]} />
        <meshStandardMaterial color="#7d5a34" roughness={0.92} />
      </mesh>
      <group ref={cupRef} position={[0, 0.004, 0]}>
        {moscow ? (
          <>
            <mesh position={[0, 0.062, 0]}>
              <cylinderGeometry args={[0.036, 0.033, 0.112, 24, 1, true]} />
              <meshStandardMaterial color="#dfe8ea" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.034, 0.031, 0.085, 24]} />
              <meshStandardMaterial color="#8a3a0c" transparent opacity={0.85} roughness={0.1} />
            </mesh>
            <Part position={[0, 0.032, 0]} geometry={<cylinderGeometry args={[0.041, 0.036, 0.064, 24, 1, true]} />} color="#b9a46a" metalness={0.85} roughness={0.28} />
            <Part position={[0, 0.004, 0]} geometry={<cylinderGeometry args={[0.044, 0.046, 0.008, 24]} />} color="#a8935a" metalness={0.85} roughness={0.3} />
            <Part position={[0.05, 0.036, 0]} geometry={<torusGeometry args={[0.022, 0.0045, 8, 18]} />} color="#b9a46a" metalness={0.85} roughness={0.28} />
            <Part position={[-0.012, 0.1, 0.01]} rotation-z={0.25} geometry={<cylinderGeometry args={[0.0025, 0.0025, 0.13, 6]} />} color="#d0d0cc" metalness={0.9} roughness={0.2} />
          </>
        ) : (
          <>
        <Part position={[0, 0.05, 0]} geometry={<cylinderGeometry args={[0.042, 0.038, 0.1, 28]} />} color="#efe8d8" roughness={0.35} />
        <mesh position={[0, 0.052, 0]}>
          <cylinderGeometry args={[0.0425, 0.0395, 0.05, 28, 1, true, -0.75, 1.5]} />
          <meshStandardMaterial map={label} transparent roughness={0.35} />
        </mesh>
        <Part position={[0.046, 0.052, 0]} geometry={<torusGeometry args={[0.025, 0.007, 10, 20]} />} color="#efe8d8" roughness={0.35} />
          </>
        )}
        <mesh ref={liquidRef} position={[0, moscow ? 0.093 : 0.094, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[moscow ? 0.033 : 0.037, 24]} />
          <meshStandardMaterial color={moscow ? '#7a300a' : '#3b2416'} roughness={0.18} metalness={0.08} />
        </mesh>
      </group>
      <group ref={steamRef}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <mesh key={index} position={[0, 0.11, 0]}>
            <sphereGeometry args={[0.01, 8, 8]} />
            <meshBasicMaterial color="#eef6ff" transparent opacity={0.21} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </Prop>
  )
}

const FACE_COLORS = ['#c41e3a', '#ff5800', '#f4f4f4', '#ffd500', '#009e60', '#0051ba']

export function Cube() {
  const wholeRef = useRef()
  const cubieRefs = useRef([])
  const palette = useMemo(
    () => [
      ...FACE_COLORS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.35 })),
      new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.5 }),
    ],
    [],
  )

  const cubies = useMemo(() => {
    const black = palette[6]
    const list = []
    for (let x = -1; x <= 1; x += 1) {
      for (let y = -1; y <= 1; y += 1) {
        for (let z = -1; z <= 1; z += 1) {
          list.push({
            key: `${x}${y}${z}`,
            init: [x, y, z],
            position: [x * 0.026, y * 0.026, z * 0.026],
            materials: [
              x === 1 ? palette[0] : black,
              x === -1 ? palette[1] : black,
              y === 1 ? palette[2] : black,
              y === -1 ? palette[3] : black,
              z === 1 ? palette[4] : black,
              z === -1 ? palette[5] : black,
            ],
          })
        }
      }
    }
    return list
  }, [palette])

  const twistState = useRef(null)
  const ensureTwistState = () => {
    if (!twistState.current) {
      twistState.current = {
        moveIdx: 0,
        activeMove: null,
        start: -10,
        pieces: cubies.map((c) => ({ gx: c.init[0], gy: c.init[1], gz: c.init[2], quat: new THREE.Quaternion() })),
      }
    }
    return twistState.current
  }

  const finalizeActiveTurn = () => {
    const s = ensureTwistState()
    if (!s.activeMove) return
    const { axis, layer, dir } = s.activeMove
    for (let i = 0; i < s.pieces.length; i += 1) {
      const piece = s.pieces[i]
      if (piece[`g${axis}`] === layer) {
        rotateCubieCoord(piece, axis, dir)
      }
      const mesh = cubieRefs.current[i]
      if (mesh) {
        mesh.position.set(piece.gx * 0.026, piece.gy * 0.026, piece.gz * 0.026)
        mesh.quaternion.copy(piece.quat)
      }
    }
    s.activeMove = null
  }

  useFrame(() => {
    const s = ensureTwistState()
    if (!s.activeMove) {
      if (wholeRef.current) {
        wholeRef.current.position.y = 0
        wholeRef.current.rotation.x = 0
      }
      return
    }
    const rawT = Math.min(1, Math.max(0, (now() - s.start) / 0.36))
    if (rawT >= 1) {
      finalizeActiveTurn()
      if (wholeRef.current) {
        wholeRef.current.position.y = 0
        wholeRef.current.rotation.x = 0
      }
      return
    }
    const spring = 1 - Math.exp(-10 * rawT) * Math.cos(13.5 * rawT)
    const { axis, layer, dir } = s.activeMove
    const angle = spring * dir * (Math.PI / 2)
    _cubeQuat.setFromAxisAngle(_cubeAxes[axis], angle)
    for (let i = 0; i < s.pieces.length; i += 1) {
      const piece = s.pieces[i]
      const mesh = cubieRefs.current[i]
      if (!mesh || piece[`g${axis}`] !== layer) continue
      _cubePos.set(piece.gx * 0.026, piece.gy * 0.026, piece.gz * 0.026).applyAxisAngle(_cubeAxes[axis], angle)
      mesh.position.copy(_cubePos)
      mesh.quaternion.multiplyQuaternions(_cubeQuat, piece.quat)
    }
    if (wholeRef.current) {
      wholeRef.current.position.y = Math.sin(rawT * Math.PI) * 0.016
      wholeRef.current.rotation.x = Math.sin(rawT * Math.PI) * 0.1
    }
  })

  return (
    <Prop
      id="cube"
      name="Rubik's cube · twist a slice"
      position={[-0.34, 0.043, 0.0]}
      hit={[0.09, 0.09, 0.09]}
      bubbleAt={[0, 0.1, 0]}
      onSelect={() => {
        finalizeActiveTurn()
        const s = ensureTwistState()
        s.activeMove = CUBE_MOVES[s.moveIdx % CUBE_MOVES.length]
        s.moveIdx += 1
        s.start = now()
        sound.blip(990)
      }}
    >
      <group ref={wholeRef} rotation-y={0.5}>
        {cubies.map((cubie, idx) => (
          <mesh
            key={cubie.key}
            ref={(node) => { cubieRefs.current[idx] = node }}
            position={cubie.position}
            material={cubie.materials}
            castShadow
          >
            <boxGeometry args={[0.024, 0.024, 0.024]} />
            <Glow />
          </mesh>
        ))}
      </group>
    </Prop>
  )
}

function drawDeskCalendarFace(ctx, w, h, ist) {
  ctx.fillStyle = '#f8f4ea'
  ctx.fillRect(0, 0, w, h)
  // Top crimson month strip
  ctx.fillStyle = '#b42b20'
  ctx.fillRect(0, 0, w, 60)
  ctx.fillStyle = '#ffeae4'
  ctx.font = `700 20px ${PIXEL_FONT}`
  ctx.textAlign = 'left'
  ctx.fillText(`${ist.monthShort} ${ist.year}`, 16, 40)
  ctx.font = `700 11px ${MONO_FONT}`
  ctx.textAlign = 'right'
  ctx.fillText('IST · +05:30', w - 14, 38)

  // Punch ring holes
  ;[62, w - 62].forEach((hx) => {
    ctx.fillStyle = '#1b1d22'
    ctx.beginPath()
    ctx.arc(hx, 13, 6, 0, Math.PI * 2)
    ctx.fill()
  })

  // Weekday + big current IST date
  ctx.textAlign = 'center'
  ctx.fillStyle = '#5a5f69'
  ctx.font = `700 16px ${MONO_FONT}`
  ctx.fillText(ist.weekdayShort, w / 2, 86)

  ctx.fillStyle = '#15181c'
  ctx.font = `700 68px ${PIXEL_FONT}`
  ctx.fillText(String(ist.day).padStart(2, '0'), w / 2, 146)

  ctx.strokeStyle = '#d8d0c0'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(18, 162)
  ctx.lineTo(w - 18, 162)
  ctx.stroke()

  // Mini month calendar grid auto-synced to current IST month/day
  const colW = (w - 32) / 7
  const headers = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  ctx.font = `700 11px ${MONO_FONT}`
  headers.forEach((lbl, idx) => {
    ctx.fillStyle = idx === 0 ? '#b42b20' : '#6b7280'
    ctx.fillText(lbl, 16 + colW * idx + colW / 2, 180)
  })

  ctx.font = `600 12px ${MONO_FONT}`
  for (let d = 1; d <= ist.daysInMonth; d += 1) {
    const slot = ist.firstWeekday + (d - 1)
    const col = slot % 7
    const row = Math.floor(slot / 7)
    const cx = 16 + colW * col + colW / 2
    const cy = 200 + row * 19
    if (d === ist.day) {
      ctx.fillStyle = '#b42b20'
      ctx.beginPath()
      ctx.arc(cx, cy - 4, 9.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
    } else {
      ctx.fillStyle = col === 0 ? '#b42b20' : '#252930'
    }
    ctx.fillText(String(d), cx, cy)
  }

  ctx.fillStyle = '#6f7682'
  ctx.font = `600 10px ${MONO_FONT}`
  ctx.fillText('ASIA/KOLKATA · AUTO-SYNC', w / 2, h - 9)
  ctx.textAlign = 'left'
}

function drawDigitalIstClock(ctx, w, h, ist) {
  ctx.fillStyle = '#0c1015'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#2b323d'
  ctx.lineWidth = 2
  ctx.strokeRect(2, 2, w - 4, h - 4)
  ctx.fillStyle = '#58d1c5'
  ctx.font = `700 28px ${MONO_FONT}`
  ctx.textAlign = 'center'
  ctx.fillText(`${ist.timeShort} IST`, w / 2, 40)
  ctx.fillStyle = '#9aa6b5'
  ctx.font = `600 11px ${MONO_FONT}`
  ctx.fillText(ist.dateLabel, w / 2, 62)
  ctx.textAlign = 'left'
}

function drawClockDial(ctx, w, h) {
  const cx = w / 2
  const cy = h / 2
  const r = Math.min(cx, cy) - 8
  ctx.fillStyle = '#f5f1e6'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#c5a152'
  ctx.lineWidth = 4
  ctx.stroke()

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2
    const major = i % 3 === 0
    ctx.strokeStyle = major ? '#181a1f' : '#5b616b'
    ctx.lineWidth = major ? 4 : 2
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * (r - (major ? 18 : 11)), cy + Math.sin(a) * (r - (major ? 18 : 11)))
    ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5))
    ctx.stroke()
  }
  ctx.fillStyle = '#1d2229'
  ctx.font = `700 16px ${MONO_FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('IST', cx, cy + 32)
  ctx.textAlign = 'left'
}

function WallIstClockAndCalendar() {
  const desk = useDesk()
  const [ist, setIst] = useState(() => getIstClockParts(new Date()))
  const hourRef = useRef()
  const minRef = useRef()
  const secRef = useRef()

  useEffect(() => {
    const sync = () => {
      const next = getIstClockParts(new Date())
      setIst((prev) => (prev.timeShort === next.timeShort && prev.dayKey === next.dayKey ? prev : next))
    }
    const timer = window.setInterval(sync, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const calTex = useCanvasTexture(280, 320, (ctx, w, h) => drawDeskCalendarFace(ctx, w, h, ist), [ist.dayKey])
  const digiTex = useCanvasTexture(220, 76, (ctx, w, h) => drawDigitalIstClock(ctx, w, h, ist), [ist.timeShort, ist.dayKey])
  const dialTex = useCanvasTexture(220, 220, drawClockDial)

  useFrame(() => {
    const live = getIstClockParts(new Date())
    const ms = new Date().getMilliseconds() / 1000
    const secExact = live.second + ms
    const minExact = live.minute + secExact / 60
    const hourExact = (live.hour % 12) + minExact / 60
    if (secRef.current) secRef.current.rotation.z = -(secExact / 60) * Math.PI * 2
    if (minRef.current) minRef.current.rotation.z = -(minExact / 60) * Math.PI * 2
    if (hourRef.current) hourRef.current.rotation.z = -(hourExact / 12) * Math.PI * 2
  })

  return (
    <Prop
      id="wall-calendar-clock"
      name={`IST Wall Clock & Today Calendar · ${ist.dateLabel} · ${ist.timeShort} IST`}
      position={[-0.35, 1.03, -0.804]}
      hit={[0.38, 0.42, 0.06]}
      bubbleAt={[0, 0.24, 0.05]}
      onSelect={() => {
        sound.blip(880)
        desk.focus('wallclock')
      }}
    >
      {/* Brushed brass station analog clock mounted eye-level above Macintosh */}
      <group position={[-0.085, 0.06, 0.01]}>
        <mesh rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.105, 0.108, 0.024, 32]} />
          <meshStandardMaterial color="#181b20" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0, 0.012]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.101, 0.101, 0.004, 32]} />
          <meshStandardMaterial color="#c7a454" metalness={0.78} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0, 0.0145]}>
          <circleGeometry args={[0.092, 32]} />
          <meshBasicMaterial map={dialTex} toneMapped={false} />
        </mesh>
        <group ref={hourRef} position={[0, 0, 0.016]}>
          <mesh position={[0, 0.024, 0]}><boxGeometry args={[0.006, 0.048, 0.002]} /><meshStandardMaterial color="#14171c" /></mesh>
        </group>
        <group ref={minRef} position={[0, 0, 0.0175]}>
          <mesh position={[0, 0.035, 0]}><boxGeometry args={[0.0045, 0.07, 0.002]} /><meshStandardMaterial color="#14171c" /></mesh>
        </group>
        <group ref={secRef} position={[0, 0, 0.019]}>
          <mesh position={[0, 0.037, 0]}><boxGeometry args={[0.0022, 0.075, 0.002]} /><meshStandardMaterial color="#d43527" emissive="#d43527" emissiveIntensity={0.4} /></mesh>
        </group>
        <mesh position={[0, 0, 0.02]}>
          <sphereGeometry args={[0.0055, 12, 12]} />
          <meshStandardMaterial color="#c7a454" metalness={0.82} roughness={0.2} />
        </mesh>
      </group>
      {/* Digital IST strip directly beneath wall dial */}
      <mesh position={[-0.085, -0.095, 0.012]}>
        <planeGeometry args={[0.19, 0.066]} />
        <meshBasicMaterial map={digiTex} toneMapped={false} />
      </mesh>
      {/* Tear-off IST wall calendar right beside the clock */}
      <group position={[0.11, -0.01, 0.01]}>
        <Part position={[0, 0, -0.005]} geometry={<boxGeometry args={[0.175, 0.22, 0.012]} />} color="#1a1d22" roughness={0.5} />
        <mesh position={[0, 0, 0.003]}>
          <planeGeometry args={[0.165, 0.21]} />
          <meshBasicMaterial map={calTex} toneMapped={false} />
        </mesh>
      </group>
    </Prop>
  )
}

export function DeskCalendarAndClock() {
  const desk = useDesk()
  const [ist, setIst] = useState(() => getIstClockParts(new Date()))
  const flipStartRef = useRef(-10)
  const lastDayKeyRef = useRef(ist.dayKey)
  const leafRef = useRef()
  const hourHandRef = useRef()
  const minuteHandRef = useRef()
  const secondHandRef = useRef()

  useEffect(() => {
    const syncIst = () => {
      const next = getIstClockParts(new Date())
      setIst((prev) => {
        if (next.dayKey !== lastDayKeyRef.current) {
          lastDayKeyRef.current = next.dayKey
          flipStartRef.current = now()
        }
        return prev.timeShort === next.timeShort && prev.dayKey === next.dayKey ? prev : next
      })
    }
    const timer = window.setInterval(syncIst, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const calendarTex = useCanvasTexture(
    280,
    320,
    (ctx, w, h) => drawDeskCalendarFace(ctx, w, h, ist),
    [ist.dayKey],
  )
  const digitalClockTex = useCanvasTexture(
    220,
    76,
    (ctx, w, h) => drawDigitalIstClock(ctx, w, h, ist),
    [ist.timeShort, ist.dayKey],
  )
  const dialTex = useCanvasTexture(220, 220, drawClockDial)

  useFrame(() => {
    const live = getIstClockParts(new Date())
    const ms = new Date().getMilliseconds() / 1000
    const secExact = live.second + ms
    const minExact = live.minute + secExact / 60
    const hourExact = (live.hour % 12) + minExact / 60

    if (secondHandRef.current) secondHandRef.current.rotation.z = -(secExact / 60) * Math.PI * 2
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = -(minExact / 60) * Math.PI * 2
    if (hourHandRef.current) hourHandRef.current.rotation.z = -(hourExact / 12) * Math.PI * 2

    if (leafRef.current) {
      const age = now() - flipStartRef.current
      if (age >= 0 && age < 0.55) {
        leafRef.current.rotation.x = Math.sin((age / 0.55) * Math.PI) * 0.65
      } else {
        leafRef.current.rotation.x = 0
      }
    }
  })

  return (
    <Prop
      id="calendar-clock"
      name={`Today (${ist.dateLabel}) · ${ist.timeShort} IST`}
      position={[-0.50, 0.004, 0.20]}
      rotation-y={0.28}
      hit={[0.3, 0.17, 0.16]}
      hitAt={[0.02, 0.08, 0]}
      bubbleAt={[0, 0.2, 0]}
      onSelect={() => {
        flipStartRef.current = now()
        sound.blip(860)
        desk.focus('calendar')
      }}
    >
      {/* Left half: Perpetual flip desk calendar auto-updating at 00:00 IST */}
      <group position={[-0.058, 0, 0]}>
        <Part position={[0, 0.005, 0]} geometry={<boxGeometry args={[0.132, 0.01, 0.095]} />} color="#181a1f" roughness={0.45} metalness={0.35} />
        <Part position={[0, 0.072, -0.028]} rotation-x={0.28} geometry={<boxGeometry args={[0.118, 0.134, 0.008]} />} color="#23272e" roughness={0.5} />
        <group position={[0, 0.074, 0.004]} rotation-x={-0.22}>
          <Part position={[0, 0, -0.004]} geometry={<boxGeometry args={[0.114, 0.13, 0.006]} />} color="#e8e2d3" roughness={0.85} />
          <group ref={leafRef} position={[0, 0.064, 0]}>
            <mesh position={[0, -0.064, 0.001]}>
              <planeGeometry args={[0.11, 0.126]} />
              <meshBasicMaterial map={calendarTex} toneMapped={false} />
            </mesh>
          </group>
          {[-0.028, 0.028].map((rx) => (
            <mesh key={rx} position={[rx, 0.066, 0.002]} rotation-y={Math.PI / 2}>
              <torusGeometry args={[0.008, 0.0018, 8, 18]} />
              <meshStandardMaterial color="#cfd5dc" metalness={0.85} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Right half: Visible analog + digital IST desk clock */}
      <group position={[0.088, 0, 0.012]} rotation-y={-0.12}>
        <Part position={[0, 0.006, 0]} geometry={<boxGeometry args={[0.106, 0.012, 0.072]} />} color="#14161a" metalness={0.4} roughness={0.4} />
        {/* Analog brushed brass bezel + ticking IST hands */}
        <group position={[0, 0.088, -0.006]} rotation-x={-0.14}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.048, 0.05, 0.026, 28]} />
            <meshStandardMaterial color="#181a1f" metalness={0.55} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0, 0.0135]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.046, 0.046, 0.003, 28]} />
            <meshStandardMaterial color="#c7a454" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 0.0155]}>
            <circleGeometry args={[0.041, 28]} />
            <meshBasicMaterial map={dialTex} toneMapped={false} />
          </mesh>
          <group ref={hourHandRef} position={[0, 0, 0.017]}>
            <mesh position={[0, 0.011, 0]}>
              <boxGeometry args={[0.0034, 0.022, 0.001]} />
              <meshStandardMaterial color="#14171c" />
            </mesh>
          </group>
          <group ref={minuteHandRef} position={[0, 0, 0.018]}>
            <mesh position={[0, 0.0155, 0]}>
              <boxGeometry args={[0.0024, 0.031, 0.001]} />
              <meshStandardMaterial color="#14171c" />
            </mesh>
          </group>
          <group ref={secondHandRef} position={[0, 0, 0.019]}>
            <mesh position={[0, 0.0165, 0]}>
              <boxGeometry args={[0.0012, 0.034, 0.001]} />
              <meshStandardMaterial color="#d43527" emissive="#d43527" emissiveIntensity={0.4} />
            </mesh>
          </group>
          <mesh position={[0, 0, 0.02]}>
            <sphereGeometry args={[0.0028, 12, 12]} />
            <meshStandardMaterial color="#c7a454" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
        {/* Front digital IST strip */}
        <mesh position={[0, 0.026, 0.023]} rotation-x={-0.36}>
          <planeGeometry args={[0.092, 0.032]} />
          <meshBasicMaterial map={digitalClockTex} toneMapped={false} />
        </mesh>
      </group>
    </Prop>
  )
}

function drawPhoneLcd(ctx, w, h, incident, timeShort, ringing = false) {
  const lcd = getPhoneLcdContent(incident, timeShort, ringing)
  ctx.fillStyle = lcd.bg
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = lcd.border
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, w - 4, h - 4)
  ctx.fillStyle = lcd.headerColor
  ctx.font = `700 13px ${MONO_FONT}`
  ctx.fillText(lcd.header, 10, 22)
  ctx.fillStyle = '#ffffff'
  ctx.font = `700 ${ringing ? 17 : 15}px ${PIXEL_FONT}`
  ctx.fillText(lcd.title, 10, ringing ? 48 : 46)
  ctx.fillStyle = lcd.subtitleColor
  ctx.font = `600 11px ${MONO_FONT}`
  ctx.fillText(lcd.subtitle, 10, ringing ? 68 : 66)
}

// Matte-black multi-line enterprise VoIP telephone situated cleanly on the right side of the desk.
export const PHONE_RING_EVENT = 'desk-phone-ring'

export function Phone() {
  const desk = useDesk()
  const ringUntil = useRef(0)
  const body = useRef()
  const handset = useRef()
  const cord = useRef()
  const keyRefs = useRef([])
  const liftedAt = useRef(-10)
  const lamp = useRef()
  const openTimerRef = useRef(0)
  const [istTime, setIstTime] = useState(() => getIstClockParts(new Date()).timeShort)
  const [ringing, setRinging] = useState(false)

  useEffect(() => {
    let stopTimer = 0
    const onRing = () => {
      ringUntil.current = now() + 2.2
      setRinging(true)
      window.clearTimeout(stopTimer)
      stopTimer = window.setTimeout(() => setRinging(false), 2200)
    }
    window.addEventListener(PHONE_RING_EVENT, onRing)
    const timer = window.setInterval(() => {
      const next = getIstClockParts(new Date()).timeShort
      setIstTime((prev) => (prev === next ? prev : next))
    }, 15000)
    return () => {
      window.removeEventListener(PHONE_RING_EVENT, onRing)
      window.clearTimeout(stopTimer)
      window.clearInterval(timer)
      window.clearTimeout(openTimerRef.current)
    }
  }, [])

  const lcdTex = useCanvasTexture(
    220,
    80,
    (ctx, w, h) => drawPhoneLcd(ctx, w, h, desk.incident, istTime, ringing),
    [Boolean(desk.incident?.active), desk.incident?.scenarioId, istTime, ringing],
  )

  useFrame(({ clock }) => {
    const t = now() - liftedAt.current
    if (handset.current) {
      if (t >= 0 && t < 0.9) {
        const up = Math.sin(Math.min(1, t / 0.22) * (Math.PI / 2))
        handset.current.position.y = 0.088 + up * 0.068
        handset.current.rotation.z = -up * 0.24
      } else if (t >= 0.9 && t < 1.55) {
        const settleT = t - 0.9
        const drop = Math.max(0, 1 - settleT / 0.22)
        const bounce = settleT > 0.2 ? Math.abs(Math.sin((settleT - 0.2) * 26)) * Math.exp(-(settleT - 0.2) * 8) * 0.016 : 0
        handset.current.position.y = 0.088 + drop * 0.068 + bounce
        handset.current.rotation.z = -drop * 0.24 - (settleT > 0.2 ? Math.sin((settleT - 0.2) * 22) * Math.exp(-(settleT - 0.2) * 7) * 0.06 : 0)
      } else {
        handset.current.position.y = 0.088
        handset.current.rotation.z = 0
      }
    }
    if (body.current) {
      const left = ringUntil.current - now()
      const ringing = left > 0
      // Classic bell rhythm: two short bursts, then a pause.
      const burst = ringing && (now() * 2.5) % 1 < 0.6
      const shake = burst && !prefersReducedMotion() ? Math.sin(now() * 70) * 0.012 : 0
      body.current.position.x = shake
      body.current.rotation.z = shake * 1.5
      if (ringing && handset.current && t > 1.55) {
        handset.current.position.y = 0.088 + (burst ? Math.abs(Math.sin(now() * 35)) * 0.008 : 0)
      }
    }
    // Sequential backlit dialpad animation
    for (let k = 0; k < keyRefs.current.length; k += 1) {
      const mesh = keyRefs.current[k]
      if (!mesh) continue
      let depth = 0
      for (let step = 0; step < DIAL_SEQUENCE.length; step += 1) {
        if (DIAL_SEQUENCE[step] === k) {
          const kAge = t - (0.1 + step * 0.11)
          if (kAge >= 0 && kAge < 0.09) depth = Math.sin((kAge / 0.09) * Math.PI) * 0.003
        }
      }
      mesh.position.y = 0.056 - depth
    }
    if (cord.current) {
      const swayBoost = t >= 0 && t < 1.8 ? Math.exp(-t * 1.8) * 0.18 : 0
      cord.current.rotation.x = Math.sin(clock.elapsedTime * 2.1) * (0.03 + swayBoost)
      cord.current.rotation.y = Math.cos(clock.elapsedTime * 1.7) * (0.025 + swayBoost * 0.7)
    }
    if (lamp.current) {
      const rate = desk.incident?.active ? 6 : 1.5
      lamp.current.emissiveIntensity = Math.floor(clock.elapsedTime * rate) % 2 ? (desk.incident?.active ? 4.4 : 2.1) : 0.25
    }
  })

  const moscow = desk.city === 'moscow'
  const matteBlack = moscow ? '#e9dfc6' : '#16181d'
  const charcoalTrim = '#22262e'
  return (
    <Prop
      id="phone"
      name={desk.incident?.active ? 'Black IP Phone · ACTIVE PAGER ALERT (answer -> MacTerminal)' : moscow ? 'Телефон ТА-68 · rotary line to the ministry / Mail' : 'Executive IP Phone · Line 1 / Mail'}
      position={[1.34, 0, 0.34]}
      rotation-y={-0.42}
      hit={[0.25, 0.14, 0.22]}
      hitAt={[0, 0.06, 0]}
      bubbleAt={[0, 0.2, 0]}
      onSelect={() => {
        liftedAt.current = now()
        sound.ring()
        window.clearTimeout(openTimerRef.current)
        const targetApp = desk.incident?.active ? 'terminal' : 'mail'
        openTimerRef.current = window.setTimeout(() => desk.openApp(targetApp), 700)
      }}
    >
      <group ref={body}>
      {/* Low-profile matte-black VoIP chassis */}
      <Part position={[0, 0.026, 0.01]} rotation-x={-0.2} geometry={<boxGeometry args={[0.23, 0.044, 0.19]} />} color={matteBlack} roughness={0.42} metalness={0.22} />
      <Part position={[0, 0.012, 0.01]} geometry={<boxGeometry args={[0.236, 0.02, 0.196]} />} color={moscow ? '#cfc3a6' : '#101216'} roughness={0.55} />

      {moscow ? (
        // TA-68 style rotary dial: a cream finger wheel over a numbered card.
        <group position={[0.04, 0.052, 0.025]} rotation-x={-0.2}>
          <mesh>
            <cylinderGeometry args={[0.05, 0.05, 0.006, 28]} />
            <meshStandardMaterial color="#f4efe2" roughness={0.3} />
          </mesh>
          {Array.from({ length: 10 }, (_, hole) => {
            const a = -0.6 + hole * 0.5
            return (
              <mesh key={hole} position={[Math.cos(a) * 0.035, 0.004, Math.sin(a) * 0.035]}>
                <cylinderGeometry args={[0.008, 0.008, 0.004, 10]} />
                <meshStandardMaterial color="#2a2622" roughness={0.6} />
              </mesh>
            )
          })}
          <mesh position={[0, 0.005, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.004, 16]} />
            <meshStandardMaterial color="#b3121f" roughness={0.5} />
          </mesh>
        </group>
      ) : (
        <>
      {/* Hinged backlit executive LCD caller-ID display */}
      <group position={[0.028, 0.09, -0.05]} rotation-x={-0.42}>
        <Part position={[0, 0, -0.006]} geometry={<boxGeometry args={[0.132, 0.066, 0.014]} />} color={charcoalTrim} roughness={0.38} metalness={0.28} />
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[0.118, 0.052]} />
          <meshBasicMaterial map={lcdTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Dark graphite tactile keypad (right console zone) */}
      {Array.from({ length: 12 }, (_, key) => (
        <mesh
          key={key}
          ref={(n) => { keyRefs.current[key] = n }}
          position={[0.012 + (key % 3) * 0.023, 0.056, 0.028 + Math.floor(key / 3) * 0.019]}
          rotation-x={-0.2}
        >
          <boxGeometry args={[0.017, 0.007, 0.014]} />
          <meshStandardMaterial color="#2a2f38" roughness={0.35} metalness={0.18} />
        </mesh>
      ))}

      {/* BLF programmable line LEDs (line 1 pulses red on outage / emerald idle) */}
      {[0, 1, 2, 3].map((line) => (
        <mesh key={line} position={[0.088, 0.058, -0.006 + line * 0.021]} rotation-x={-0.2}>
          <boxGeometry args={[0.022, 0.006, 0.012]} />
          <meshStandardMaterial
            ref={line === 0 ? lamp : undefined}
            color={line === 0 ? (desk.incident?.active ? '#e53935' : '#26a65b') : '#343942'}
            emissive={line === 0 ? (desk.incident?.active ? '#ff2a14' : '#1fd676') : '#000'}
            emissiveIntensity={0}
            roughness={0.35}
          />
        </mesh>
      ))}
        </>
      )}

      {/* Matte-black sculpted handset on left cradle + coiled black cord */}
      <group position={[-0.078, 0.05, -0.004]} rotation-x={-0.18}>
        <Part geometry={<boxGeometry args={[0.056, 0.016, 0.165]} />} color={moscow ? '#cfc3a6' : '#101215'} roughness={0.55} />
      </group>
      <group ref={handset} position={[-0.078, 0.088, -0.004]} rotation-x={-0.18}>
        <Part geometry={<boxGeometry args={[0.038, 0.024, 0.182]} />} color={matteBlack} roughness={0.36} metalness={moscow ? 0 : 0.2} />
        {[-0.076, 0.076].map((zOff) => (
          <Part key={zOff} position={[0, -0.012, zOff]} geometry={<cylinderGeometry args={[0.024, 0.024, 0.022, 18]} />} color={moscow ? '#e9dfc6' : '#121418'} roughness={0.42} />
        ))}
      </group>
      <mesh ref={cord} position={[-0.125, 0.024, -0.028]} rotation-x={Math.PI / 2}>
        <torusKnotGeometry args={[0.013, 0.0032, 48, 6, 2, 9]} />
        <meshStandardMaterial color={moscow ? '#d8ccae' : '#111317'} roughness={0.55} />
      </mesh>
      </group>
    </Prop>
  )
}

export function Headphones() {
  const { muted, radio, focus } = useDesk()
  const cupRefs = useRef([])
  useFrame(({ clock }) => {
    const active = !muted && radio && !radio.paused
    const t = clock.elapsedTime
    cupRefs.current.forEach((cup, side) => {
      if (!cup) return
      const beat = active ? 1 + Math.max(0, Math.sin(t * 13 + side * 0.4)) * 0.07 : 1
      cup.scale.set(beat, 1, beat)
    })
  })
  return (
    <Prop id="headphones" name="Headphones · tune in on the radio" position={[0.64, 0, 0.5]} rotation-y={0.5} onSelect={() => focus('radio')} hit={[0.24, 0.07, 0.16]} hitAt={[0, 0.03, 0.03]} bubbleAt={[0, 0.12, 0]}>
      <Part position={[0, 0.012, 0]} rotation-x={-Math.PI / 2} geometry={<torusGeometry args={[0.085, 0.011, 10, 32, Math.PI]} />} color="#2b2b2b" roughness={0.4} />
      {[-0.085, 0.085].map((x, side) => (
        <group key={x} ref={(n) => { cupRefs.current[side] = n }} position={[x, 0.02, 0]}>
          <Part geometry={<cylinderGeometry args={[0.042, 0.042, 0.035, 28]} />} color="#262626" roughness={0.5} />
          <mesh position={[0, 0.019, 0]}><cylinderGeometry args={[0.032, 0.032, 0.004, 24]} /><meshStandardMaterial color={muted ? '#555' : '#c8402f'} /></mesh>
        </group>
      ))}
    </Prop>
  )
}

function drawMainframeCrt(ctx, w, h, incident) {
  ctx.fillStyle = '#090b08'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = incident?.active ? '#ff4d40' : '#ffb84d'
  ctx.lineWidth = 3
  ctx.strokeRect(4, 4, w - 8, h - 8)
  ctx.fillStyle = incident?.active ? '#ff6b5f' : '#ffb84d'
  ctx.font = `700 18px ${PIXEL_FONT}`
  ctx.fillText('IBM ES-1840 MAINFRAME', 14, 30)
  ctx.fillStyle = incident?.active ? '#ffd6d2' : '#6fe65f'
  ctx.font = `600 12px ${MONO_FONT}`
  ctx.fillText(incident?.active ? `ALARM: ${incident.scenarioId.toUpperCase()}` : 'SYS: NOMINAL · 10 SCENARIOS', 14, 58)
  ctx.fillText(`FIXED COUNT: ${incident?.resolvedCount || 0}`, 14, 80)
  ctx.fillText(incident?.active ? 'CLICK TO INSPECT & MITIGATE' : 'CLICK TO SIMULATE OUTAGES', 14, 112)
}

export function Mainframe() {
  const desk = useDesk()
  const reelLeft = useRef()
  const reelRight = useRef()
  const tensionArmRef = useRef()
  const fanRef = useRef()
  const needleRef = useRef()
  const leverRef = useRef()
  const ledRefs = useRef([])
  const focused = desk.mode === 'explore' && desk.top === 'mainframe'
  const active = Boolean(desk.incident?.active)
  const scenarioId = desk.incident?.scenarioId || 'aks-oom'
  const resolvedCount = desk.incident?.resolvedCount || 0

  const crtTexture = useCanvasTexture(
    256,
    132,
    (ctx, w, h) => drawMainframeCrt(ctx, w, h, { active, scenarioId, resolvedCount }),
    [active, scenarioId, resolvedCount],
  )

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    const speed = active ? 3.8 : 1.15
    if (reelLeft.current) reelLeft.current.rotation.z -= delta * speed
    if (reelRight.current) reelRight.current.rotation.z -= delta * (speed * 0.92)
    if (tensionArmRef.current) {
      tensionArmRef.current.rotation.z = Math.sin(t * (active ? 18 : 5.5)) * (active ? 0.14 : 0.04)
    }
    if (fanRef.current) {
      fanRef.current.rotation.z -= delta * (active ? 18 : 7.5)
    }
    if (needleRef.current) {
      const targetAngle = active
        ? -0.52 + Math.sin(t * 21) * 0.14 + Math.cos(t * 13) * 0.06
        : 0.18 + Math.sin(t * 3.1) * 0.08
      needleRef.current.rotation.z = THREE.MathUtils.damp(needleRef.current.rotation.z, targetAngle, 12, delta)
    }
    if (leverRef.current) {
      leverRef.current.rotation.x = THREE.MathUtils.damp(leverRef.current.rotation.x, active ? -0.58 : 0.55, 16, delta)
    }
    ledRefs.current.forEach((led, idx) => {
      if (!led) return
      if (active) {
        led.emissiveIntensity = idx < 2 ? (Math.floor(t * 6 + idx) % 2 ? 4.4 : 0.4) : 0.2
      } else {
        const chase = Math.floor(t * 3.2) % 6 === idx
        led.emissiveIntensity = idx >= 4 ? (chase ? 3.0 : 1.5) : (chase ? 1.6 : 0.22)
      }
    })
  })

  return (
    <group position={[-1.66, 0, -0.34]} rotation-y={0.28}>
      <Prop
        id="mainframe"
        name={active ? 'Mainframe ES-1840 · SEV-1 OUTAGE ACTIVE' : 'Mainframe ES-1840 · livesite outage simulator'}
        enabled={!focused}
        onSelect={() => desk.focus('mainframe')}
        hit={[0.38, 0.62, 0.38]}
        hitAt={[0, 0.31, 0]}
        bubbleAt={[0, 0.68, 0]}
      >
        <Part position={[0, 0.29, 0]} geometry={<boxGeometry args={[0.34, 0.58, 0.32]} />} color="#cfc7b2" roughness={0.6} />
        <Part position={[0, 0.29, 0.161]} geometry={<boxGeometry args={[0.31, 0.54, 0.012]} />} color="#26282b" roughness={0.5} />

        {/* Dual magnetic 9-track tape reels */}
        {[-0.072, 0.072].map((x, idx) => (
          <group key={x} ref={idx === 0 ? reelLeft : reelRight} position={[x, 0.45, 0.172]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.055, 0.055, 0.016, 24]} />
              <meshStandardMaterial color="#b9c0c8" metalness={0.45} roughness={0.35} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} position={[0, 0, 0.004]}>
              <cylinderGeometry args={[0.044, 0.044, 0.014, 24]} />
              <meshStandardMaterial color="#18191b" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.022, 0.01]}>
              <boxGeometry args={[0.01, 0.036, 0.005]} />
              <meshStandardMaterial color="#e0e6ec" />
            </mesh>
          </group>
        ))}

        {/* Bouncing magnetic tape tension arm */}
        <group ref={tensionArmRef} position={[0, 0.402, 0.174]}>
          <mesh position={[0, 0.014, 0]}>
            <boxGeometry args={[0.006, 0.032, 0.004]} />
            <meshStandardMaterial color="#9ea5ad" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.03, 0.002]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.006, 0.006, 0.006, 12]} />
            <meshStandardMaterial color="#e2632b" roughness={0.4} />
          </mesh>
        </group>

        {/* Front LED diagnostic chase bank */}
        {[-0.1, -0.06, -0.02, 0.02, 0.06].map((x, idx) => (
          <mesh key={x} position={[x, 0.355, 0.172]}>
            <boxGeometry args={[0.022, 0.014, 0.008]} />
            <meshStandardMaterial
              ref={(n) => { ledRefs.current[idx] = n }}
              color={idx < 2 ? '#e03b2c' : idx < 4 ? '#f3a33d' : '#4ec970'}
              emissive={idx < 2 ? '#ff2a14' : idx < 4 ? '#ffa726' : '#3fb950'}
              emissiveIntensity={idx >= 4 && !active ? 2 : 0.4}
            />
          </mesh>
        ))}

        {/* Analog VU Load Gauge Meter (Left lower bay) */}
        <group position={[-0.078, 0.092, 0.168]}>
          <mesh>
            <boxGeometry args={[0.095, 0.06, 0.006]} />
            <meshStandardMaterial color="#efe8d8" roughness={0.35} />
          </mesh>
          <mesh position={[0.024, 0.016, 0.004]}>
            <boxGeometry args={[0.032, 0.008, 0.002]} />
            <meshStandardMaterial color="#e03b2c" />
          </mesh>
          <group ref={needleRef} position={[0, -0.02, 0.006]}>
            <mesh position={[0, 0.022, 0]}>
              <boxGeometry args={[0.003, 0.042, 0.002]} />
              <meshStandardMaterial color="#18191b" />
            </mesh>
          </group>
        </group>

        {/* Spinning lower exhaust cooling fan behind vent louvers (Right lower bay) */}
        <group position={[0.075, 0.092, 0.165]}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.042, 0.042, 0.006, 20]} />
            <meshStandardMaterial color="#101214" roughness={0.85} />
          </mesh>
          <group ref={fanRef} position={[0, 0, 0.004]}>
            {[0, Math.PI / 2].map((ang) => (
              <mesh key={ang} rotation-z={ang}>
                <boxGeometry args={[0.074, 0.012, 0.003]} />
                <meshStandardMaterial color="#6a7178" metalness={0.5} roughness={0.4} />
              </mesh>
            ))}
          </group>
          {[-0.022, 0, 0.022].map((vy) => (
            <mesh key={vy} position={[0, vy, 0.009]}>
              <boxGeometry args={[0.092, 0.006, 0.003]} />
              <meshStandardMaterial color="#181a1d" />
            </mesh>
          ))}
        </group>
      </Prop>

      {/* Interactive CRT & Tape controls when focused on the Mainframe */}
      <Prop
        id="mainframe-console"
        child
        enabled={focused}
        name="Operator Console · open 10-scenario simulator"
        position={[0, 0.24, 0.171]}
        hit={[0.26, 0.14, 0.03]}
        bubbleAt={[0, 0.1, 0.03]}
        onSelect={() => desk.openApp('mainframe')}
      >
        <mesh>
          <planeGeometry args={[0.24, 0.12]} />
          <meshBasicMaterial map={crtTexture} toneMapped={false} />
        </mesh>
      </Prop>

      <Prop
        id="mainframe-switch"
        child
        enabled={focused}
        name={active ? 'Fault switch · active alert (click -> console)' : 'Fault switch · inject random SEV-1'}
        position={[0.11, 0.355, 0.176]}
        hit={[0.07, 0.06, 0.04]}
        bubbleAt={[0, 0.08, 0.02]}
        onSelect={() => {
          sound.floppy()
          if (!active) desk.triggerIncident?.('cert-expiry')
          desk.openApp('mainframe')
        }}
      >
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.009, 0.009, 0.008, 12]} />
          <meshStandardMaterial color="#b9c0c8" metalness={0.7} roughness={0.3} />
        </mesh>
        <group ref={leverRef} position={[0, 0, 0.004]} rotation-x={0.55}>
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.024, 10]} />
            <meshStandardMaterial color="#e2632b" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.024, 0]}>
            <sphereGeometry args={[0.007, 10, 10]} />
            <meshStandardMaterial color="#e2632b" roughness={0.35} />
          </mesh>
        </group>
      </Prop>
    </group>
  )
}
