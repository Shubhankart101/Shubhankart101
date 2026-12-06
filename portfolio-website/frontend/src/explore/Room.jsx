import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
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
import { getSkyPalette } from './secrets.js'
import { sound } from './sound.js'

const WOOD = '#a8763f'
const now = () => performance.now() / 1000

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

function drawSkyline(ctx, w, h) {
  const palette = getSkyPalette()
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, palette.skyTop)
  sky.addColorStop(0.65, palette.skyBottom)
  sky.addColorStop(1, palette.period === 'day' ? '#c8e4f8' : palette.skyBottom)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  const rand = seeded(1989)
  const layer = (base, color, minH, maxH, lit) => {
    let x = -20
    while (x < w) {
      const bw = 30 + rand() * 70
      const bh = minH + rand() * (maxH - minH)
      ctx.fillStyle = color
      ctx.fillRect(x, h - bh - base, bw, bh + base)
      if (rand() > 0.6) ctx.fillRect(x + bw * 0.3, h - bh - base - 14, bw * 0.4, 14)
      if (lit) {
        for (let wy = h - bh - base + 8; wy < h - 6; wy += 9) {
          for (let wx = x + 5; wx < x + bw - 5; wx += 7) {
            if (rand() > 0.62) { ctx.fillStyle = rand() > 0.3 ? palette.windowLit : 'rgba(190,220,255,.7)'; ctx.fillRect(wx, wy, 3, 4) }
          }
        }
      }
      x += bw + rand() * 6
    }
  }
  layer(0, palette.period === 'day' ? '#6580a0' : '#3b3a5a', 120, 300, false)
  // A slim Art Deco spire tower, the skyline's landmark.
  const sx = w * 0.34
  ctx.fillStyle = palette.period === 'day' ? '#495c78' : '#26253d'
  ctx.fillRect(sx - 40, h - 330, 80, 330)
  ctx.fillRect(sx - 28, h - 380, 56, 50)
  ctx.fillRect(sx - 16, h - 420, 32, 40)
  ctx.fillRect(sx - 6, h - 470, 12, 50)
  ctx.fillRect(sx - 1.5, h - 520, 3, 50)
  layer(0, palette.windowDark, 90, 320, true)
}

function drawBlotter(ctx, w, h) {
  ctx.fillStyle = '#244a35'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e8e0cb'
  ctx.fillRect(120, 18, w - 240, h - 36)
  ctx.fillStyle = '#1b1b1b'
  ctx.textAlign = 'center'
  ctx.font = `700 40px ${PIXEL_FONT}`
  ctx.fillText('DECEMBER 1989', w / 2, 70)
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
      const day = row * 7 + col - 4
      ctx.strokeRect(gx + gw * col, gy + 12 + gh * row, gw, gh)
      if (day >= 1 && day <= 31) {
        ctx.textAlign = 'left'
        ctx.fillStyle = col === 0 ? '#b3261e' : '#1b1b1b'
        ctx.font = `600 15px ${MONO_FONT}`
        ctx.fillText(String(day), gx + gw * col + 6, gy + 30 + gh * row)
      }
    }
  }
  // Handwritten-style notes in ballpoint blue and red.
  ctx.textAlign = 'left'
  ctx.font = `italic 600 17px ${MONO_FONT}`
  ctx.fillStyle = '#1f3f9a'
  ctx.fillText('deploy v1 →', gx + gw * 5 + 6, gy + 52 + gh * 1)
  ctx.fillText('backups!', gx + gw * 2 + 6, gy + 52 + gh * 3)
  ctx.fillStyle = '#b3261e'
  ctx.fillText('ON CALL', gx + gw * 1 + 6, gy + 52 + gh * 2)
  ctx.lineWidth = 3
  ctx.strokeStyle = '#b3261e'
  ctx.beginPath()
  ctx.ellipse(gx + gw * 3.5, gy + 12 + gh * 4.5, gw * 0.45, gh * 0.4, 0, 0, Math.PI * 2)
  ctx.stroke()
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

function Poster({ id, name, x, draw, app, tilt = 0 }) {
  const desk = useDesk()
  const texture = useCanvasTexture(380, 520, draw)
  return (
    <Prop id={id} name={name} position={[x, 1.02, -0.812]} rotation-z={tilt} hit={[0.38, 0.5, 0.04]} bubbleAt={[0, 0.32, 0.05]} onSelect={() => desk.openApp(app)}>
      <Part geometry={<boxGeometry args={[0.36, 0.49, 0.003]} />} material={<meshStandardMaterial map={texture} roughness={0.9} />} />
      <Pin position={[-0.15, 0.22, 0.004]} />
      <Pin position={[0.15, 0.22, 0.004]} color="#3a6ea5" />
    </Prop>
  )
}

const PANEL_TOP = 1.42
const TRIM = '#b8b6ae'

// A fabric cubicle partition with an aluminium top cap, running along x (or z if `side`).
function Partition({ length, position, rotationY = 0, fabric }) {
  const height = PANEL_TOP + 0.95
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, height / 2 - 0.95, 0]} receiveShadow castShadow>
        <boxGeometry args={[length, height, 0.06]} />
        <meshStandardMaterial map={fabric} roughness={1} />
      </mesh>
      <mesh position={[0, PANEL_TOP + 0.012, 0]} castShadow>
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
  const list = notes?.length ? notes : [text || '']
  const [index, setIndex] = useState(0)
  const activeText = list[index % list.length]
  const texture = useCanvasTexture(160, 160, drawStickyNote(activeText, color), [activeText, color])
  return (
    <Prop
      id={id}
      name="Sticky note · click to flip note"
      position={position}
      rotation-z={rotation}
      hit={[0.1, 0.1, 0.03]}
      bubbleAt={[0, 0.08, 0.02]}
      onSelect={() => {
        sound.blip(740)
        setIndex((current) => (current + 1) % list.length)
      }}
    >
      <Part geometry={<planeGeometry args={[0.09, 0.09]} />} material={<meshStandardMaterial map={texture} roughness={0.95} />} />
    </Prop>
  )
}

function Nameplate() {
  const desk = useDesk()
  const texture = useCanvasTexture(512, 128, drawNameplate)
  return (
    <Prop id="nameplate" name="Nameplate · about me" position={[-1.32, 1.26, -0.812]} hit={[0.34, 0.09, 0.03]} bubbleAt={[0, 0.1, 0.03]} onSelect={() => desk.openApp('about')}>
      <Part geometry={<boxGeometry args={[0.32, 0.08, 0.006]} />} material={<meshStandardMaterial map={texture} metalness={0.6} roughness={0.35} />} />
    </Prop>
  )
}

function drawCommitChart(ctx, w, h, data) {
  ctx.fillStyle = '#0d1117'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#30363d'
  ctx.lineWidth = 6
  ctx.strokeRect(4, 4, w - 8, h - 8)
  ctx.fillStyle = '#58d1c5'
  ctx.font = `700 22px ${PIXEL_FONT}`
  ctx.fillText('GITHUB CADENCE · 2026', 24, 38)
  ctx.fillStyle = '#9da7b3'
  ctx.font = `600 13px ${MONO_FONT}`
  ctx.fillText(`${data?.totalContributions || 460} contributions · click for stats`, 24, 60)

  const weeks = data?.weeks || []
  const palette = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353']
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
    const controller = new AbortController()
    getContributions?.({ signal: controller.signal })
      ?.then((data) => {
        if (data) setContribData(data)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const texture = useCanvasTexture(
    512,
    240,
    (ctx, w, h) => drawCommitChart(ctx, w, h, contribData),
    [contribData],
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

export function Room() {
  const fabric = useWrapped(useCanvasTexture(512, 512, drawFabric), 4, 3)
  const sideFabric = useWrapped(useCanvasTexture(512, 512, drawFabric), 2, 3)
  const carpet = useWrapped(useCanvasTexture(512, 512, drawCarpet), 8, 6)
  const ceiling = useWrapped(useCanvasTexture(1024, 512, drawCeiling), 2, 3)
  const skyline = useCanvasTexture(2048, 640, drawSkyline)
  const blotter = useCanvasTexture(1024, 560, drawBlotter)
  return (
    <group>
      {/* Laminate work surface with a dark T-moulding edge. */}
      <mesh position={[-0.1, -0.03, -0.02]} receiveShadow castShadow>
        <boxGeometry args={[3.9, 0.06, 1.62]} />
        <meshStandardMaterial color="#cbbfa7" roughness={0.62} />
      </mesh>
      <mesh position={[-0.1, -0.03, 0.795]}>
        <boxGeometry args={[3.9, 0.062, 0.012]} />
        <meshStandardMaterial color="#5b4a3a" roughness={0.5} />
      </mesh>
      <mesh position={[0.02, 0.001, 0.2]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[1.72, 0.94]} />
        <meshStandardMaterial map={blotter} roughness={0.85} />
      </mesh>

      <Partition length={3.9} position={[-0.1, 0, -0.85]} fabric={fabric} />
      <Partition length={1.75} position={[1.86, 0, 0.0]} rotationY={Math.PI / 2} fabric={sideFabric} />
      <Partition length={1.75} position={[-2.06, 0, 0.0]} rotationY={Math.PI / 2} fabric={sideFabric} />
      <Partition length={3.4} position={[-1.2, 0, -2.4]} fabric={fabric} />
      <Partition length={2.6} position={[2.4, 0, -2.0]} fabric={fabric} />

      <mesh position={[0, -0.95, 0.8]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial map={carpet} roughness={1} />
      </mesh>

      {/* Drop ceiling with buzzing fluorescent troffers. */}
      <mesh position={[0, 2.7, 0.2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[14, 12]} />
        <meshStandardMaterial map={ceiling} roughness={1} />
      </mesh>
      {[[-1.4, -0.6], [1.2, -0.6], [-1.4, -2.4], [1.2, -2.4], [0, 1.1]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 2.69, z]} rotation-x={Math.PI / 2}>
          <planeGeometry args={[1.2, 0.6]} />
          <meshBasicMaterial color="#f4f8ff" toneMapped={false} />
        </mesh>
      ))}

      {/* Floor-to-ceiling office windows onto Manhattan at dusk. */}
      <mesh position={[0, 1.9, -3.6]}>
        <planeGeometry args={[9, 2.6]} />
        <meshBasicMaterial map={skyline} toneMapped={false} />
      </mesh>
      {[-4, -2.4, -0.8, 0.8, 2.4, 4].map((x) => (
        <mesh key={x} position={[x, 1.9, -3.58]}>
          <boxGeometry args={[0.07, 2.6, 0.05]} />
          <meshStandardMaterial color="#2e2e33" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.62, -3.58]}>
        <boxGeometry args={[9, 0.08, 0.1]} />
        <meshStandardMaterial color="#2e2e33" metalness={0.5} roughness={0.4} />
      </mesh>

      <Poster id="poster-loop" name="The DevOps loop · my approach" x={-0.68} draw={drawLoopPoster} app="approach" tilt={0.015} />
      <Poster id="poster-beck" name="First, make it work. · about me" x={0.02} draw={drawBeckPoster} app="about" tilt={-0.01} />
      <Poster id="poster-ship" name="Ship it. · everything I've shipped" x={0.72} draw={drawShipPoster} app="projects" tilt={0.02} />
      <Nameplate />
      <StickyNote id="sticky-ops" position={[-0.36, 0.72, -0.814]} notes={['call ops\nre: pager', 'check aks\nnodes!', 'zero\ndowntime']} color="#f7e463" rotation={0.06} />
      <StickyNote id="sticky-rollback" position={[0.33, 0.66, -0.814]} notes={['rollback\nplan!!', 'tf plan\nbefore!', '5 secrets\non desk?']} color="#ff9fc0" rotation={-0.05} />
      <StickyNote id="sticky-ext" position={[1.06, 0.74, -0.814]} notes={['ext. 4207', 'ask cmd\nin mac', 'guestbook\nin OS']} color="#a8e6a1" rotation={0.03} />
      <CommitChartPoster />
    </group>
  )
}

export function Lights() {
  const { lampOn } = useDesk()
  const skyTint = useMemo(() => getSkyPalette().ambientTint, [])
  // Office fluorescents are always on; the desk lamp switches between "working late" and "after hours".
  return (
    <>
      <ambientLight intensity={lampOn ? 0.42 : 0.16} color={skyTint} />
      <hemisphereLight args={[skyTint, '#3a3530', lampOn ? 0.5 : 0.16]} />
      <directionalLight
        position={[0.4, 2.6, 0.9]}
        intensity={lampOn ? 0.85 : 0.35}
        color="#f2f6ff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-1}
      />
      <pointLight position={[0, 0.38, 0.15]} intensity={lampOn ? 0.3 : 0.78} distance={lampOn ? 1.4 : 2.1} color="#5fd0d0" />
    </>
  )
}

export function Lamp() {
  const { lampOn, toggleLamp } = useDesk()
  const target = useMemo(() => new THREE.Object3D(), [])
  return (
    <Prop id="lamp" name={lampOn ? 'Lamp · click to switch off' : 'Lamp · click to switch on'} onSelect={toggleLamp} {...LAMP_HITBOX}>
      <primitive object={target} position={[0.6, 0, 0.62]} />
      <Part position={[0, 0.015, 0]} geometry={<cylinderGeometry args={[0.09, 0.1, 0.03, 32]} />} color="#26221e" roughness={0.4} />
      <Part position={[0, 0.36, 0]} geometry={<cylinderGeometry args={[0.012, 0.012, 0.7, 12]} />} color="#2f2a25" metalness={0.4} roughness={0.4} />
      <group position={[0, 0.71, 0]} rotation={[0, -0.5, -0.12]}>
        <Part position={[0.19, 0, 0]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.011, 0.011, 0.38, 12]} />} color="#2f2a25" metalness={0.4} roughness={0.4} />
        <group position={[0.38, -0.03, 0]}>
          <Part position={[0, -0.03, 0]} geometry={<coneGeometry args={[0.085, 0.13, 32, 1, true]} />} material={<meshStandardMaterial color="#1e1a17" side={THREE.DoubleSide} roughness={0.5} />} />
          <mesh position={[0, -0.085, 0]}>
            <sphereGeometry args={[0.034, 16, 16]} />
            <meshStandardMaterial color="#fff3d6" emissive="#ffd98a" emissiveIntensity={lampOn ? 4 : 0} />
          </mesh>
          <spotLight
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
          <pointLight position={[0, -0.05, 0.05]} intensity={lampOn ? 1.1 : 0} distance={2.6} color="#ffb877" />
        </group>
      </group>
    </Prop>
  )
}

function Rocket({ active, ...props }) {
  const desk = useDesk()
  const ref = useRef()
  const start = useRef(-10)
  useFrame(() => {
    const t = now() - start.current
    if (!ref.current) return
    ref.current.rotation.z = t < 1 ? Math.sin(t * 30) * 0.2 * (1 - t) : 0
    ref.current.position.y = t < 1 ? Math.abs(Math.sin(t * 15)) * 0.03 * (1 - t) : 0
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

function drawBinderLabel(ctx, w, h) {
  ctx.fillStyle = '#f4efe1'; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#111'; ctx.font = `700 22px ${PIXEL_FONT}`; ctx.textAlign = 'center'
  ctx.fillText('CERTS', w / 2, 30)
}

// One binder per certification, filed on the top shelf.
function Binders({ active, ...props }) {
  const desk = useDesk()
  const label = useCanvasTexture(128, 40, drawBinderLabel)
  return (
    <group {...props}>
      <Prop id="binders" child enabled={active} name={`Certifications · ${BINDER_COLORS.length} on file`} onSelect={() => desk.openApp('credentials')} hit={[0.3, 0.2, 0.22]} hitAt={[0, 0.1, 0]} bubbleAt={[0, 0.25, 0]}>
        {BINDER_COLORS.map((color, index) => (
          <Part key={index} position={[-0.135 + index * 0.03, 0.09, 0]} rotation-z={index === 9 ? -0.2 : 0} geometry={<boxGeometry args={[0.026, 0.18, 0.2]} />} color={color} roughness={0.6} />
        ))}
        <mesh position={[0, 0.12, 0.101]}><planeGeometry args={[0.16, 0.05]} /><meshStandardMaterial map={label} /></mesh>
      </Prop>
    </group>
  )
}

function drawMugLabel(ctx, w, h) {
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#111'
  ctx.textAlign = 'center'
  ctx.font = `900 58px Georgia, serif`
  ctx.fillText('I', w * 0.22, 74)
  ctx.fillText('NY', w * 0.72, 74)
  ctx.fillStyle = '#d0142c'
  ctx.font = `900 64px Georgia, serif`
  ctx.fillText('♥', w * 0.42, 76)
}

export function Mug() {
  const desk = useDesk()
  const label = useCanvasTexture(256, 96, drawMugLabel)
  const [sips, setSips] = useState(0)
  const steamRef = useRef()
  const steamBurstAt = useRef(-10)
  useFrame(({ clock }) => {
    const group = steamRef.current
    if (!group) return
    const boost = Math.max(0, 1 - (now() - steamBurstAt.current) / 1.8)
    group.children.forEach((puff, index) => {
      const phase = ((clock.elapsedTime * (0.45 + boost * 0.6) + index * 0.33) % 1)
      puff.position.y = 0.105 + phase * (0.09 + boost * 0.06)
      puff.position.x = Math.sin(clock.elapsedTime * 2 + index) * 0.012
      const scale = 0.6 + Math.sin(phase * Math.PI) * (0.65 + boost * 0.45)
      puff.scale.setScalar(scale)
    })
  })
  return (
    <Prop
      id="mug"
      name={sips ? `/dev/coffee · ${sips} sip${sips === 1 ? '' : 's'} taken` : '/dev/coffee · click for a sip'}
      position={[-0.38, 0, 0.44]}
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
      <Part position={[0, 0.05, 0]} geometry={<cylinderGeometry args={[0.042, 0.038, 0.1, 28]} />} color="#efe8d8" roughness={0.35} />
      <mesh position={[0, 0.052, 0]}>
        <cylinderGeometry args={[0.0425, 0.0395, 0.05, 28, 1, true, -0.75, 1.5]} />
        <meshStandardMaterial map={label} transparent roughness={0.35} />
      </mesh>
      <Part position={[0.046, 0.052, 0]} geometry={<torusGeometry args={[0.025, 0.007, 10, 20]} />} color="#efe8d8" roughness={0.35} />
      <mesh position={[0, 0.094, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.037, 24]} /><meshStandardMaterial color="#3b2416" roughness={0.2} /></mesh>
      <group ref={steamRef}>
        {[0, 1, 2].map((index) => (
          <mesh key={index} position={[0, 0.11, 0]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshBasicMaterial color="#eef6ff" transparent opacity={0.28} />
          </mesh>
        ))}
      </group>
    </Prop>
  )
}

const FACE_COLORS = ['#c41e3a', '#ff5800', '#f4f4f4', '#ffd500', '#009e60', '#0051ba']

function Cubie({ position, materials }) {
  return (
    <mesh position={position} material={materials} castShadow>
      <boxGeometry args={[0.024, 0.024, 0.024]} />
      <Glow />
    </mesh>
  )
}

export function Cube() {
  const ref = useRef()
  const spin = useRef({ start: -10, from: 0 })
  const palette = useMemo(() => [...FACE_COLORS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.35 })), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.5 })], [])
  const cubies = useMemo(() => {
    const black = palette[6]
    const list = []
    for (let x = -1; x <= 1; x += 1) for (let y = -1; y <= 1; y += 1) for (let z = -1; z <= 1; z += 1) {
      list.push({ key: `${x}${y}${z}`, position: [x * 0.026, y * 0.026, z * 0.026], materials: [x === 1 ? palette[0] : black, x === -1 ? palette[1] : black, y === 1 ? palette[2] : black, y === -1 ? palette[3] : black, z === 1 ? palette[4] : black, z === -1 ? palette[5] : black] })
    }
    return list
  }, [palette])
  useFrame(() => {
    if (!ref.current) return
    const t = Math.min(1, (now() - spin.current.start) / 0.45)
    const eased = 1 - (1 - t) ** 3
    ref.current.rotation.y = spin.current.from + eased * (Math.PI / 2)
  })
  return (
    <Prop
      id="cube"
      name="Rubik's cube · give it a twist"
      position={[-0.34, 0.039, 0.0]}
      hit={[0.09, 0.09, 0.09]}
      bubbleAt={[0, 0.1, 0]}
      onSelect={() => { spin.current = { start: now(), from: ref.current?.rotation.y ?? 0 }; sound.blip(990) }}
    >
      <group ref={ref} rotation-y={0.5}>{cubies.map((cubie) => <Cubie key={cubie.key} position={cubie.position} materials={cubie.materials} />)}</group>
    </Prop>
  )
}

// A beige multi-line office phone. Picking up the handset opens Mail on the Mac.
export function Phone() {
  const desk = useDesk()
  const handset = useRef()
  const liftedAt = useRef(-10)
  const lamp = useRef()
  const openTimerRef = useRef(0)
  useEffect(() => () => window.clearTimeout(openTimerRef.current), [])
  useFrame(({ clock }) => {
    const t = now() - liftedAt.current
    if (handset.current) {
      const lift = t < 1.2 ? Math.sin(Math.min(1, t / 0.25) * Math.PI / 2) * (t > 0.9 ? (1.2 - t) / 0.3 : 1) : 0
      handset.current.position.y = 0.082 + lift * 0.06
      handset.current.rotation.z = lift * 0.25
    }
    if (lamp.current) {
      const rate = desk.incident?.active ? 6 : 1.5
      lamp.current.emissiveIntensity = Math.floor(clock.elapsedTime * rate) % 2 ? (desk.incident?.active ? 4.2 : 2.5) : 0.2
    }
  })
  const beige = '#d8ccb2'
  return (
    <Prop
      id="phone"
      name={desk.incident?.active ? 'Desk phone · ACTIVE PAGER ALERT (answer -> MacTerminal)' : 'Desk phone · Line 1 Pager / Mail'}
      position={[-0.66, 0, 0.5]}
      rotation-y={0.35}
      hit={[0.22, 0.12, 0.2]}
      hitAt={[0, 0.05, 0]}
      bubbleAt={[0, 0.18, 0]}
      onSelect={() => {
        liftedAt.current = now()
        sound.ring()
        window.clearTimeout(openTimerRef.current)
        const targetApp = desk.incident?.active ? 'terminal' : 'mail'
        openTimerRef.current = window.setTimeout(() => desk.openApp(targetApp), 700)
      }}
    >
      <Part position={[0, 0.03, 0]} rotation-x={-0.18} geometry={<boxGeometry args={[0.2, 0.05, 0.18]} />} color={beige} roughness={0.5} />
      {Array.from({ length: 12 }, (_, key) => (
        <mesh key={key} position={[-0.03 + (key % 3) * 0.022, 0.062, 0.045 - Math.floor(key / 3) * 0.02 + 0.03]} rotation-x={-0.18}>
          <boxGeometry args={[0.016, 0.006, 0.014]} />
          <meshStandardMaterial color="#f4efe1" roughness={0.4} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((line) => (
        <mesh key={line} position={[0.06, 0.06, 0.07 - line * 0.022]} rotation-x={-0.18}>
          <boxGeometry args={[0.028, 0.006, 0.014]} />
          <meshStandardMaterial ref={line === 0 ? lamp : undefined} color={line === 0 ? '#e03b2c' : '#3a3a3a'} emissive={line === 0 ? '#ff2a14' : '#000'} emissiveIntensity={0} roughness={0.4} />
        </mesh>
      ))}
      <group ref={handset} position={[0, 0.082, -0.045]}>
        <Part geometry={<boxGeometry args={[0.2, 0.026, 0.05]} />} color={beige} roughness={0.5} />
        {[-0.085, 0.085].map((x) => <Part key={x} position={[x, -0.012, 0]} geometry={<cylinderGeometry args={[0.022, 0.022, 0.02, 18]} />} color={beige} roughness={0.5} />)}
      </group>
      <mesh position={[-0.12, 0.02, -0.04]} rotation-z={Math.PI / 2}>
        <torusKnotGeometry args={[0.012, 0.003, 48, 6, 2, 9]} />
        <meshStandardMaterial color="#d8ccb2" roughness={0.6} />
      </mesh>
    </Prop>
  )
}

export function Headphones() {
  const { muted, focus } = useDesk()
  return (
    <Prop id="headphones" name="Headphones · tune in on the radio" position={[0.64, 0, 0.5]} rotation-y={0.5} onSelect={() => focus('radio')} hit={[0.24, 0.07, 0.16]} hitAt={[0, 0.03, 0.03]} bubbleAt={[0, 0.12, 0]}>
      <Part position={[0, 0.012, 0]} rotation-x={-Math.PI / 2} geometry={<torusGeometry args={[0.085, 0.011, 10, 32, Math.PI]} />} color="#2b2b2b" roughness={0.4} />
      {[-0.085, 0.085].map((x) => (
        <group key={x} position={[x, 0.02, 0]}>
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
  ctx.fillText(incident?.active ? `ALARM: ${incident.scenarioId.toUpperCase()}` : 'SYS: NOMINAL · 6 SCENARIOS', 14, 58)
  ctx.fillText(`FIXED COUNT: ${incident?.resolvedCount || 0}`, 14, 80)
  ctx.fillText(incident?.active ? 'CLICK TO INSPECT & MITIGATE' : 'CLICK TO SIMULATE OUTAGES', 14, 112)
}

export function Mainframe() {
  const desk = useDesk()
  const reelLeft = useRef()
  const reelRight = useRef()
  const alarmLed = useRef()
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
    const speed = desk.incident?.active ? 3.8 : 1.15
    if (reelLeft.current) reelLeft.current.rotation.z -= delta * speed
    if (reelRight.current) reelRight.current.rotation.z -= delta * (speed * 0.92)
    if (alarmLed.current) {
      alarmLed.current.emissiveIntensity = desk.incident?.active
        ? (Math.floor(clock.elapsedTime * 5) % 2 ? 4.5 : 0.4)
        : 0.2
    }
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

        {/* Front LED diagnostic strip */}
        {[-0.1, -0.06, -0.02, 0.02, 0.06, 0.1].map((x, idx) => (
          <mesh key={x} position={[x, 0.355, 0.172]}>
            <boxGeometry args={[0.022, 0.014, 0.008]} />
            <meshStandardMaterial
              ref={idx === 0 ? alarmLed : undefined}
              color={idx < 2 ? '#e03b2c' : idx < 4 ? '#f3a33d' : '#4ec970'}
              emissive={idx < 2 ? '#ff2a14' : idx < 4 ? '#ffa726' : '#3fb950'}
              emissiveIntensity={idx >= 4 && !active ? 2 : 0.4}
            />
          </mesh>
        ))}

        {/* Front vent louvers */}
        {[0.06, 0.09, 0.12].map((y) => (
          <Part key={y} position={[0, y, 0.17]} geometry={<boxGeometry args={[0.26, 0.012, 0.006]} />} color="#141618" roughness={0.8} />
        ))}
      </Prop>

      {/* Interactive CRT & Tape controls when focused on the Mainframe */}
      <Prop
        id="mainframe-console"
        child
        enabled={focused}
        name="Operator Console · open 6-scenario simulator"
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
        position={[0.11, 0.355, 0.178]}
        hit={[0.07, 0.06, 0.04]}
        bubbleAt={[0, 0.08, 0.02]}
        onSelect={() => {
          sound.floppy()
          if (!active) desk.triggerIncident?.('cert-expiry')
          desk.openApp('mainframe')
        }}
      >
        <mesh>
          <boxGeometry args={[0.026, 0.03, 0.015]} />
          <meshStandardMaterial color="#e2632b" roughness={0.4} />
        </mesh>
      </Prop>
    </group>
  )
}
