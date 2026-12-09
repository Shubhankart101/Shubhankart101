import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { formatClock } from '../spotifyHelpers.js'
import { markTextureDirty, MONO_FONT, PIXEL_FONT, useCanvasTexture, useDesk } from './deskHooks.js'
import { Part, Prop, RoundPart } from './kit.jsx'

const CREAM = '#e9e3d1'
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

function Lcd({ radio }) {
  const canvas = useMemo(() => Object.assign(document.createElement('canvas'), { width: LCD_PX[0], height: LCD_PX[1] }), [])
  const texture = useMemo(() => {
    const result = new THREE.CanvasTexture(canvas)
    result.colorSpace = THREE.SRGBColorSpace
    result.anisotropy = 8
    return result
  }, [canvas])
  const radioRef = useRef(radio)
  const last = useRef(-1)
  useEffect(() => { radioRef.current = radio }, [radio])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (t - last.current < 1 / 15) return
    last.current = t
    drawLcd(canvas.getContext('2d'), radioRef.current, t)
    markTextureDirty(texture)
  })
  return (
    <mesh position={[0, 0.112, 0.0535]}>
      <planeGeometry args={[LCD_W, LCD_H]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

function drawKey(symbol) {
  return (ctx, w, h) => {
    ctx.fillStyle = '#2f2a26'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#efeae0'
    ctx.font = `700 ${symbol.length > 1 ? 40 : 52}px ${MONO_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(symbol, w / 2, h / 2 + 3)
  }
}

// A physical key on the radio's front: it sinks while pressed (or while latched, like a tape deck's play key).
function Key({ id, name, symbol, x, latched, onPress, enabled }) {
  const ref = useRef()
  const pressedAt = useRef(-10)
  const face = useCanvasTexture(128, 80, drawKey(symbol), [symbol])
  const materials = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({ color: '#2f2a26', roughness: 0.5 })
    return [body, body, body, body, new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }), body]
  }, [face])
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

// A boombox sitting on top of the CRT, tuned to the Spotify rotation (or, in Moscow, a VEF-style
// wood-cased Soviet receiver tuned to Radio Mayak).
export function Radio() {
  const desk = useDesk()
  const { radio } = desk
  const soviet = Boolean(radio.soviet)
  const casing = soviet ? '#5a3320' : CREAM
  const label = soviet ? 'Радио «Маяк»' : 'Radio · Spotify on repeat'
  const focused = desk.mode === 'explore' && desk.top === 'radio'
  const cones = useRef([])
  const spoolLeft = useRef()
  const spoolRight = useRef()
  const eqLeds = useRef([])
  const antennaRef = useRef()
  const needleRef = useRef()
  const tuneWhipAt = useRef(-10)

  useEffect(() => {
    tuneWhipAt.current = clockNow()
  }, [radio.index, radio.paused])

  // Speaker cones, cassette spools, signal EQ bars, and whip antenna react to playback & tuning.
  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    cones.current.forEach((cone, side) => {
      if (!cone) return
      const beat = radio.paused ? 1 : 1 + Math.max(0, Math.sin(t * 13 + side)) * 0.15 * (0.65 + 0.35 * Math.sin(t * 2.1))
      cone.scale.set(beat, 1, beat)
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
    if (needleRef.current) {
      needleRef.current.position.x = (radio.paused ? 0 : Math.sin(t * 0.9) * 0.012 + Math.sin(t * 3.1) * 0.003) - 0.05
    }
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
        <RoundPart args={[0.4, 0.17, 0.1]} radius={0.016} position={[0, 0.085, 0]} color={casing} roughness={soviet ? 0.38 : 0.5} />
        <Part position={[0, 0.085, 0.051]} geometry={<boxGeometry args={[0.388, 0.156, 0.002]} />} color={soviet ? '#3b2a1c' : '#2a2522'} roughness={0.6} />
        {soviet && <Part position={[0, 0.006, 0.052]} geometry={<boxGeometry args={[0.06, 0.008, 0.002]} />} color="#c9a24a" metalness={0.8} roughness={0.3} />}
        {[-0.135, 0.135].map((x, side) => (
          <group key={x} position={[x, 0.085, 0.053]}>
            <Part rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.058, 0.058, 0.004, 40]} />} color="#b9b1a0" metalness={0.5} roughness={0.35} />
            <Part position={[0, 0, 0.003]} rotation-x={Math.PI / 2} geometry={<cylinderGeometry args={[0.05, 0.05, 0.004, 40]} />} color="#1b1b1b" roughness={0.9} />
            <group ref={(node) => { cones.current[side] = node }} position={[0, 0, 0.006]} rotation-x={Math.PI / 2}>
              <Part geometry={<cylinderGeometry args={[0.018, 0.018, 0.004, 24]} />} color="#3a3a3a" metalness={0.4} roughness={0.4} />
            </group>
          </group>
        ))}
        {/* Cassette tape bay window with visible turning spools & hardware LED VU bar */}
        <Part position={[0, 0.062, 0.0522]} geometry={<boxGeometry args={[0.104, 0.024, 0.002]} />} color="#141414" roughness={0.3} />
        {[-0.026, 0.026].map((sx, idx) => (
          <group key={sx} ref={idx === 0 ? spoolLeft : spoolRight} position={[sx, 0.062, 0.054]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.0085, 0.0085, 0.002, 12]} />
              <meshStandardMaterial color="#e6dfd1" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.0014]}>
              <boxGeometry args={[0.013, 0.0025, 0.001]} />
              <meshStandardMaterial color="#302b28" />
            </mesh>
          </group>
        ))}
        {[-0.056, -0.046, -0.036, -0.026, -0.016].map((lx, idx) => (
          <mesh key={lx} position={[lx + 0.036, 0.024, 0.053]}>
            <boxGeometry args={[0.007, 0.005, 0.002]} />
            <meshStandardMaterial
              ref={(node) => { eqLeds.current[idx] = node }}
              color={idx >= 4 ? '#ff5f56' : idx >= 3 ? '#ffbd2e' : '#3fb950'}
              emissive={idx >= 4 ? '#ff5f56' : idx >= 3 ? '#ffbd2e' : '#3fb950'}
              emissiveIntensity={0.12}
            />
          </mesh>
        ))}
        <Part position={[0, 0.112, 0.0525]} geometry={<boxGeometry args={[LCD_W + 0.012, LCD_H + 0.012, 0.002]} />} color="#b9b1a0" metalness={0.5} roughness={0.35} />
        <Lcd radio={radio} />
        <mesh ref={needleRef} position={[-0.05, 0.146, 0.0535]} raycast={() => null}>
          <boxGeometry args={[0.0012, 0.014, 0.001]} />
          <meshBasicMaterial color="#ff5f56" toneMapped={false} />
        </mesh>
        <Part position={[0, 0.2, -0.01]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.008, 0.008, 0.24, 12]} />} color="#2a2522" />
        {[-0.12, 0.12].map((x) => <Part key={x} position={[x, 0.185, -0.01]} geometry={<boxGeometry args={[0.012, 0.03, 0.012]} />} color="#2a2522" />)}
        <group ref={antennaRef} position={[0.12, 0.17, -0.03]} rotation-z={-0.45}>
          <Part position={[0, 0.095, 0]} geometry={<cylinderGeometry args={[0.003, 0.003, 0.2, 8]} />} color="#cfcfcf" metalness={0.8} roughness={0.25} />
          <mesh position={[0, 0.195, 0]}><sphereGeometry args={[0.006, 10, 10]} /><meshStandardMaterial color="#e0e6ec" metalness={0.85} roughness={0.2} /></mesh>
        </group>
        <pointLight position={[0, 0.112, 0.09]} intensity={radio.paused ? 0.05 : 0.18} distance={0.35} color="#b4d27c" />
      </Prop>
      <Key id="radio-prev" name="◀◀ Previous station" symbol="◀◀" x={-0.045} enabled={focused} onPress={() => radio.tune(-1)} />
      <Key id="radio-play" name={radio.paused ? '▶ Play' : '❚❚ Pause'} symbol={radio.paused ? '▶' : '❚❚'} x={0} latched={!radio.paused} enabled={focused} onPress={radio.togglePlay} />
      <Key id="radio-next" name="▶▶ Next station" symbol="▶▶" x={0.045} enabled={focused} onPress={() => radio.tune(1)} />
    </group>
  )
}
