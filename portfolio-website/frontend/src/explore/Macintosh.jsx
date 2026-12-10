import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MONO_FONT, PIXEL_FONT, useCanvasReady, useCanvasTexture, useDesk } from './deskHooks.js'
import { htmlScreenEventHandlers, isMacScreenVisible } from './focus.js'
import { DeskHtml, Part, Prop, RoundPart } from './kit.jsx'
import { sound } from './sound.js'
import { crtFlicker, cursorVisible } from './motion.js'
import { detectQualityTier, prefersReducedMotion } from './scenePrefs.js'
import System7, { SCREEN_W } from './System7.jsx'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const KEY_GEOMETRY = new RoundedBoxGeometry(0.031, 0.016, 0.031, 2, 0.005)

function keyPositions() {
  const list = []
  for (let row = 0; row < 4; row += 1) for (let col = 0; col < 14; col += 1) list.push([-0.245 + col * 0.0377 + (row % 2) * 0.01, -0.055 + row * 0.037])
  return list
}

const LEGENDS = {
  nyc: [
    ['esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'del'],
    ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'ret', ''],
    ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift', 'opt', 'cmd'],
  ],
  moscow: [
    ['Esc', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'ВК'],
    ['Tab', 'Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ', '\\'],
    ['РУС', 'Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э', 'Ввод', ''],
    ['Shift', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', '.', 'Shift', 'Alt', ''],
  ],
}

// Printed keycap legends and a soft top highlight, laid just above the key grid.
function drawKeyLegends(ctx, w, h, soviet) {
  ctx.clearRect(0, 0, w, h)
  const sx = w / 0.56
  const sz = h / 0.14
  const rows = soviet ? LEGENDS.moscow : LEGENDS.nyc
  const keys = keyPositions()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  keys.forEach(([x, z], i) => {
    const px = (x - 0.005 + 0.28) * sx
    const pz = (z - 0.0005 + 0.07) * sz
    const kw = 0.026 * sx
    const kh = 0.026 * sz
    ctx.fillStyle = soviet ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.28)'
    ctx.beginPath()
    ctx.roundRect(px - kw / 2, pz - kh / 2, kw, kh, 5)
    ctx.fill()
    const label = rows[Math.floor(i / 14)][i % 14]
    if (!label) return
    ctx.fillStyle = soviet ? '#d9d6cc' : '#4a4538'
    ctx.font = `${label.length > 2 ? 600 : 700} ${label.length > 2 ? 15 : 24}px ${MONO_FONT}`
    ctx.fillText(label, px, pz + 1)
  })
}

// CRT glass: a diagonal reflection and darker, rounded corners.
function drawScreenGlass(ctx, w, h) {
  ctx.clearRect(0, 0, w, h)
  const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.62)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.42)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)
  const sheen = ctx.createLinearGradient(0, 0, w, h)
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)')
  sheen.addColorStop(0.28, 'rgba(255,255,255,0.05)')
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)')
  ctx.fillStyle = sheen
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(w * 0.62, 0)
  ctx.lineTo(0, h * 0.7)
  ctx.closePath()
  ctx.fill()
}

// Lower case front: recessed drive bay, panel seams and the model wordmark.
function drawCaseFront(ctx, w, h, soviet) {
  ctx.clearRect(0, 0, w, h)
  const sx = w / 0.455
  const sy = h / 0.19
  ctx.strokeStyle = soviet ? 'rgba(0,0,0,0.35)' : 'rgba(80,68,44,0.4)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 4)
  ctx.lineTo(w, 4)
  ctx.moveTo(0, h - 5)
  ctx.lineTo(w, h - 5)
  ctx.stroke()
  const bayX = (0.08 + 0.2275) * sx
  const bayY = (0.095 - 0.045 + 0.0) * sy + h * 0.02
  const g = ctx.createLinearGradient(0, bayY - 26, 0, bayY + 26)
  g.addColorStop(0, soviet ? 'rgba(0,0,0,0.45)' : 'rgba(70,58,36,0.5)')
  g.addColorStop(1, soviet ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.35)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.roundRect(bayX - 0.085 * sx, bayY - 0.026 * sy, 0.17 * sx, 0.052 * sy, 6)
  ctx.fill()
  if (!soviet) {
    ctx.fillStyle = '#5b5444'
    ctx.font = `italic 600 30px Georgia, serif`
    ctx.textAlign = 'right'
    ctx.fillText('Macintosh', w - 26, h - 22)
    ;['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'].forEach((c, i) => {
      ctx.fillStyle = c
      ctx.fillRect(26 + i * 9, h - 40, 7, 16)
    })
  }
}

export const MAC_POSITION = new THREE.Vector3(0, 0, -0.18)
export const SLOT_OFFSET = new THREE.Vector3(0.08, 0.14, 0.242)
export const RACK_POSITION = new THREE.Vector3(0.6, 0, -0.16)
export const RACK_SIZE = 40
const DISK_GAP = 0.019
const SCREEN_WIDTH = 0.33
const BEIGE = '#d9cfb6'
const now = () => performance.now() / 1000

// In the Moscow office the Mac becomes a period Soviet "Электроника МС 0511" (УКНЦ) workstation.
const CASES = {
  nyc: { body: BEIGE, base: '#c9bfa5', bezel: '#cfc4a8', idle: '#0b6f6f', cursor: '#9ff5ee', badge: '#008080', vents: '#bfb398', trim: '#c4b99d' },
  moscow: { body: '#8a9096', base: '#5d6369', bezel: '#4a4f55', idle: '#0b3d12', cursor: '#7dff8a', badge: '#b3121f', vents: '#5d6369', trim: '#6c737a' },
}

function drawSovietBadge(ctx, w, h) {
  ctx.fillStyle = '#20242a'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#c9a24a'
  ctx.lineWidth = 3
  ctx.strokeRect(3, 3, w - 6, h - 6)
  ctx.fillStyle = '#e8c766'
  ctx.textAlign = 'center'
  ctx.font = `700 26px ${PIXEL_FONT}`
  ctx.fillText('ЭЛЕКТРОНИКА', w / 2, 34)
  ctx.font = `600 18px ${MONO_FONT}`
  ctx.fillText('МС 0511 · УКНЦ', w / 2, 60)
}

export function Macintosh() {
  const desk = useDesk()
  const ready = useCanvasReady()
  const focused = isMacScreenVisible(desk.mode, desk.top)
  const showScreen = focused
  const chassisRef = useRef()
  const shutterRef = useRef()
  const plungerRef = useRef()
  const driveLedRef = useRef()
  const flickerRef = useRef()
  const cursorRef = useRef()
  const ambientMotion = useMemo(() => !prefersReducedMotion() && detectQualityTier() !== 'low', [])
  const diskPulseUntil = useRef(-10)
  const ejectPulseUntil = useRef(-10)
  const prevSlug = useRef(desk.browserSlug)
  const soviet = desk.city === 'moscow'
  const look = soviet ? CASES.moscow : CASES.nyc
  const badge = useCanvasTexture(256, 72, drawSovietBadge)
  const glass = useCanvasTexture(256, 192, drawScreenGlass)
  const caseFront = useCanvasTexture(1024, 428, (ctx, w, h) => drawCaseFront(ctx, w, h, soviet), [soviet])

  useEffect(() => {
    if (desk.browserSlug) {
      diskPulseUntil.current = now() + 0.85
    } else if (prevSlug.current && !desk.browserSlug) {
      ejectPulseUntil.current = now() + 0.45
    }
    prevSlug.current = desk.browserSlug
  }, [desk.browserSlug])

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    const flying = Boolean(desk.flying)
    if (ambientMotion) {
      if (flickerRef.current) flickerRef.current.opacity = Math.max(0, (crtFlicker(t, 0.5, 2) - 1) * 0.06 + 0.04)
      if (cursorRef.current) cursorRef.current.visible = cursorVisible(t)
    }
    const reading = now() < diskPulseUntil.current
    const ejecting = now() < ejectPulseUntil.current
    const flightAge = flying ? now() - desk.flying.start : -1

    if (driveLedRef.current) {
      if (flying) {
        // Seek/head click rhythm once floppy approaches & seats into drive
        driveLedRef.current.emissiveIntensity = flightAge > 0.55 ? (Math.sin(t * 38) > 0 ? 4.2 : 0.4) : 1.4
      } else if (reading || ejecting) {
        driveLedRef.current.emissiveIntensity = Math.sin(t * 28) > -0.2 ? 3.4 : 0.3
      } else {
        driveLedRef.current.emissiveIntensity = 0.15
      }
    }

    if (shutterRef.current) {
      const flapOpen = (flying && flightAge > 0.48 && flightAge < 1.06) || ejecting
      const flapGoal = flapOpen ? -1.18 : 0
      shutterRef.current.rotation.x = THREE.MathUtils.damp(shutterRef.current.rotation.x, flapGoal, 22, delta)
    }

    if (plungerRef.current) {
      const plungerGoal = ejecting ? 0.238 : 0.242
      plungerRef.current.position.z = THREE.MathUtils.damp(plungerRef.current.position.z, plungerGoal, 28, delta)
    }

    if (chassisRef.current) {
      // Micro chassis impact thump when floppy locks into drive bay
      const latchAge = flightAge - 0.82
      const thump = flying && latchAge > 0 && latchAge < 0.28
        ? Math.sin(latchAge * 36) * Math.exp(-latchAge * 14) * 0.0032
        : 0
      chassisRef.current.position.y = thump
    }
  })

  return (
    <Prop id="mac" name={soviet ? 'Электроника МС 0511 · my Soviet PC' : 'My Macintosh'} enabled={!focused} onSelect={() => desk.focus('mac')} position={MAC_POSITION.toArray()} hit={[0.48, 0.62, 0.5]} hitAt={[0, 0.31, 0]} bubbleAt={[0, 0.68, 0]}>
      <group
        ref={chassisRef}
        onClick={focused ? (event) => event.stopPropagation() : undefined}
        onPointerOver={focused ? (event) => event.stopPropagation() : undefined}
      >
        <RoundPart args={[0.46, 0.58, 0.48]} radius={soviet ? 0.012 : 0.028} position={[0, 0.3, 0]} color={look.body} roughness={soviet ? 0.42 : 0.55} />
        <Part position={[0, 0.006, 0.02]} geometry={<boxGeometry args={[0.4, 0.012, 0.42]} />} color={look.base} />
        {/* Pushed forward so the ~6° backwards lean keeps the top edge in front of the case face. */}
        <group position={[0, 0.385, 0.258]} rotation-x={-0.1}>
          <Part position={[0, 0, -0.002]} geometry={<boxGeometry args={[0.39, 0.31, 0.012]} />} color={look.bezel} />
          <mesh position={[0, 0, 0.004]}>
            <boxGeometry args={[0.355, 0.272, 0.004]} />
            <meshStandardMaterial color="#121212" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.0065]}>
            <planeGeometry args={[SCREEN_WIDTH, SCREEN_WIDTH * 0.75]} />
            <meshBasicMaterial color={look.idle} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.0068]} raycast={() => null}>
            <planeGeometry args={[SCREEN_WIDTH, SCREEN_WIDTH * 0.75]} />
            <meshBasicMaterial ref={flickerRef} color="#000000" transparent opacity={0.04} depthWrite={false} toneMapped={false} />
          </mesh>
          {!showScreen && (
            <mesh position={[0, 0, 0.0074]} raycast={() => null}>
              <planeGeometry args={[SCREEN_WIDTH, SCREEN_WIDTH * 0.75]} />
              <meshBasicMaterial map={glass} transparent depthWrite={false} toneMapped={false} />
            </mesh>
          )}
          {!showScreen && (
            <mesh ref={cursorRef} position={[-0.1, 0.07, 0.0072]} raycast={() => null}>
              <planeGeometry args={[0.018, 0.03]} />
              <meshBasicMaterial color={look.cursor} toneMapped={false} />
            </mesh>
          )}
          {ready && <DeskHtml
            transform
            position={[0, 0, 0.007]}
            distanceFactor={(SCREEN_WIDTH * 400) / SCREEN_W}
            zIndexRange={[30, 10]}
            pointerEvents={focused ? 'auto' : 'none'}
            className="mac-screen-html"
            visible={showScreen}
            wrapperProps={{ inert: !focused, ...htmlScreenEventHandlers }}
          >
            <System7
              projects={desk.allProjects?.length ? desk.allProjects : desk.projects}
              profile={desk.profile}
              resumeUrl={desk.resumeUrl}
              browserSlug={desk.browserSlug}
              request={desk.macRequest}
              secrets={desk.unlockedSecrets}
              incident={desk.incident}
              onTriggerIncident={desk.triggerIncident}
              onResolveIncident={desk.resolveIncident}
              onUnlockSecret={desk.unlockSecret}
              onOpenProject={desk.insertDisk}
              onEject={desk.eject}
              onShutDown={desk.shutDown ?? desk.back}
              city={desk.city}
            />
          </DeskHtml>}
        </group>
        <mesh position={[0, 0.135, 0.2402]} raycast={() => null}>
          <planeGeometry args={[0.455, 0.19]} />
          <meshStandardMaterial map={caseFront} transparent roughness={0.6} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
        </mesh>
        <Part position={[SLOT_OFFSET.x, SLOT_OFFSET.y, 0.241]} geometry={<boxGeometry args={[0.13, 0.012, 0.006]} />} color="#1e1b18" />
        {/* Hinged 3.5-inch floppy dust shutter flap */}
        <group ref={shutterRef} position={[SLOT_OFFSET.x, SLOT_OFFSET.y + 0.005, 0.244]}>
          <mesh position={[0, -0.005, 0]}>
            <boxGeometry args={[0.122, 0.01, 0.002]} />
            <meshStandardMaterial color="#2a2723" metalness={0.35} roughness={0.45} />
          </mesh>
        </group>
        {/* Mechanical disk eject plunger button */}
        <mesh ref={plungerRef} position={[SLOT_OFFSET.x - 0.056, SLOT_OFFSET.y - 0.016, 0.242]}>
          <boxGeometry args={[0.014, 0.008, 0.006]} />
          <meshStandardMaterial color={look.trim} roughness={0.5} />
        </mesh>
        {/* Floppy drive access LED */}
        <mesh position={[SLOT_OFFSET.x + 0.052, SLOT_OFFSET.y - 0.016, 0.242]}>
          <boxGeometry args={[0.018, 0.006, 0.004]} />
          <meshStandardMaterial ref={driveLedRef} color={soviet ? '#b3261e' : '#46b84e'} emissive={soviet ? '#ff3b2a' : '#5ef568'} emissiveIntensity={0.15} roughness={0.35} />
        </mesh>
        {soviet ? (
          <mesh position={[-0.12, 0.14, 0.2425]}>
            <planeGeometry args={[0.15, 0.042]} />
            <meshStandardMaterial map={badge} metalness={0.4} roughness={0.4} />
          </mesh>
        ) : (
          <Part position={[-0.16, 0.14, 0.241]} geometry={<boxGeometry args={[0.03, 0.03, 0.004]} />} color={look.badge} />
        )}
        {[-0.1, -0.06, -0.02, 0.02, 0.06, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.598, -0.05]}><boxGeometry args={[0.012, 0.004, 0.18]} /><meshStandardMaterial color={look.vents} /></mesh>
        ))}
        {[-1, 1].map((side) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <mesh key={`${side}-${i}`} position={[side * 0.2305, 0.5 - i * 0.026, 0.02]} raycast={() => null}>
            <boxGeometry args={[0.003, 0.008, 0.2]} />
            <meshStandardMaterial color={soviet ? '#2e3236' : '#8f8566'} roughness={0.8} />
          </mesh>
        )))}
        {/* Carrying handle recess across the top rear */}
        <mesh position={[0, 0.593, -0.17]} raycast={() => null}>
          <boxGeometry args={[0.16, 0.006, 0.03]} />
          <meshStandardMaterial color={soviet ? '#40454a' : '#a89e82'} roughness={0.7} />
        </mesh>
      </group>
    </Prop>
  )
}

const HOME_ROW_INDICES = [17, 19, 21, 24, 32, 35, 38]
// Keycaps stand proud of the 0.04-high keyboard deck so they read from the desk camera.
const KEY_Y = 0.044

export function Keyboard() {
  const desk = useDesk()
  const keys = useMemo(() => keyPositions(), [])
  const keysRef = useRef()
  const spaceRef = useRef()
  const keyAnimRef = useRef(null)
  const lastLiveKeyAt = useRef(0)

  useEffect(() => {
    if (desk.mode !== 'explore' || desk.top !== 'mac') return undefined
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      sound.noteKeystroke?.(240)
      lastLiveKeyAt.current = now()
      if (!keyAnimRef.current) {
        keyAnimRef.current = {
          offsets: new Float32Array(keys.length),
          targets: new Float32Array(keys.length),
          dummy: new THREE.Object3D(),
        }
      }
      const idx = (event.key.charCodeAt(0) * 7 + (event.code?.length || 1) * 3) % keys.length
      keyAnimRef.current.targets[idx] = -0.0075
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [desk.mode, desk.top, keys.length])

  useFrame(({ clock }, rawDelta) => {
    if (!keysRef.current) return
    if (!keyAnimRef.current) {
      keyAnimRef.current = {
        offsets: new Float32Array(keys.length),
        targets: new Float32Array(keys.length),
        dummy: new THREE.Object3D(),
      }
    }
    const { offsets: keyOffsets, targets: keyTargets, dummy } = keyAnimRef.current
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    const typingAudio = sound.isTypingActive?.()
    const liveRecent = now() - lastLiveKeyAt.current < 0.28

    // Gentle rhythmic travel on a couple of keys while terminal/typing audio is active
    if (typingAudio && !liveRecent) {
      const slot = Math.floor(t * 9.5)
      const activeA = HOME_ROW_INDICES[slot % HOME_ROW_INDICES.length]
      const activeB = HOME_ROW_INDICES[(slot + 3) % HOME_ROW_INDICES.length]
      const pulse = Math.max(0, Math.sin(t * 9.5 * Math.PI))
      for (let i = 0; i < HOME_ROW_INDICES.length; i += 1) {
        const kIdx = HOME_ROW_INDICES[i]
        keyTargets[kIdx] = (kIdx === activeA || kIdx === activeB) ? -0.0068 * pulse : 0
      }
    }

    let dirty = !keysRef.current.userData.ready
    for (let i = 0; i < keys.length; i += 1) {
      const goal = keyTargets[i]
      if (goal < 0 && !typingAudio) {
        // Spring back after real keystroke
        keyTargets[i] = Math.min(0, goal + delta * 0.055)
      }
      const next = THREE.MathUtils.damp(keyOffsets[i], goal, 26, delta)
      if (Math.abs(next - keyOffsets[i]) > 0.0001 || !keysRef.current.userData.ready) {
        keyOffsets[i] = Math.abs(next) < 0.0001 && goal === 0 ? 0 : next
        dirty = true
      }
      if (dirty) {
        const [x, z] = keys[i]
        dummy.position.set(x, KEY_Y + keyOffsets[i], z)
        dummy.updateMatrix()
        keysRef.current.setMatrixAt(i, dummy.matrix)
      }
    }
    if (dirty) {
      keysRef.current.instanceMatrix.needsUpdate = true
      keysRef.current.userData.ready = true
    }
    if (spaceRef.current) {
      const spaceGoal = typingAudio && Math.floor(t * 4.75) % 4 === 0 ? KEY_Y - 0.005 : KEY_Y
      spaceRef.current.position.y = THREE.MathUtils.damp(spaceRef.current.position.y, spaceGoal, 24, delta)
    }
  })
  const soviet = desk.city === 'moscow'
  const legends = useCanvasTexture(1120, 280, (ctx, w, h) => drawKeyLegends(ctx, w, h, soviet), [soviet])
  const cable = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 0.022, -0.108),
    new THREE.Vector3(0.14, 0.012, -0.15),
    new THREE.Vector3(0.07, 0.008, -0.2),
    new THREE.Vector3(0.0, 0.02, -0.25),
  ]), [])
  return (
    <Prop id="keyboard" name="Keyboard · opens the Mac" position={[0, 0.005, 0.2]} rotation-x={0.04} onSelect={() => desk.focus('mac')} hit={[0.62, 0.06, 0.22]} hitAt={[0, 0.025, 0]} bubbleAt={[0, 0.1, 0]}>
      <RoundPart args={[0.62, 0.04, 0.22]} radius={0.012} position={[0, 0.02, 0]} color={soviet ? CASES.moscow.body : BEIGE} />
      <instancedMesh ref={keysRef} args={[null, null, keys.length]} castShadow>
        <primitive object={KEY_GEOMETRY} attach="geometry" />
        <meshStandardMaterial color={soviet ? '#2c3035' : '#bdb196'} roughness={0.55} />
      </instancedMesh>
      <mesh ref={spaceRef} position={[0, KEY_Y, 0.093]} castShadow><boxGeometry args={[0.22, 0.016, 0.03]} /><meshStandardMaterial color={soviet ? '#2c3035' : '#bdb196'} roughness={0.55} /></mesh>
      <mesh position={[0.005, KEY_Y + 0.0084, 0.0005]} rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[0.56, 0.14]} />
        <meshBasicMaterial map={legends} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh raycast={() => null}>
        <tubeGeometry args={[cable, 24, 0.0035, 6, false]} />
        <meshStandardMaterial color={soviet ? '#2a2d31' : '#a89e82'} roughness={0.7} />
      </mesh>
    </Prop>
  )
}

export function Mouse() {
  const desk = useDesk()
  const bodyRef = useRef()
  const clickBtnRef = useRef()
  const lastHoverAt = useRef(-10)
  const prevHover = useRef(desk.hovered?.id)

  useEffect(() => {
    if (desk.hovered?.id !== prevHover.current) {
      prevHover.current = desk.hovered?.id
      lastHoverAt.current = now()
    }
  }, [desk.hovered?.id])

  useFrame(({ pointer }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const canGlide = desk.mode === 'explore' && (desk.top === 'desk' || desk.top === 'mac')
    const goalX = canGlide ? THREE.MathUtils.clamp(pointer.x * 0.042, -0.042, 0.042) : 0
    const goalZ = canGlide ? THREE.MathUtils.clamp(-pointer.y * 0.045, -0.045, 0.045) : 0
    if (bodyRef.current) {
      bodyRef.current.position.x = THREE.MathUtils.damp(bodyRef.current.position.x, goalX, 11, delta)
      bodyRef.current.position.z = THREE.MathUtils.damp(bodyRef.current.position.z, goalZ, 11, delta)
      bodyRef.current.rotation.y = THREE.MathUtils.damp(bodyRef.current.rotation.y, goalX * 1.6, 12, delta)
    }
    if (clickBtnRef.current) {
      const clickAge = now() - lastHoverAt.current
      const clicking = (clickAge >= 0 && clickAge < 0.09) || sound.isTypingActive?.()
      clickBtnRef.current.position.y = THREE.MathUtils.damp(clickBtnRef.current.position.y, clicking ? 0.0314 : 0.033, 30, delta)
    }
  })

  return (
    <group position={[0.42, 0, 0.24]} rotation-y={-0.15}>
      {/* Solid 3D slate mousepad raised cleanly above the desk blotter to eliminate WebGL Z-fighting */}
      <mesh position={[0, 0.007, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.2, 0.006, 0.24]} />
        <meshStandardMaterial color="#1f3b47" roughness={0.88} />
      </mesh>
      <Prop id="mouse" name="Mouse · opens the Mac" position={[0, 0.009, 0]} onSelect={() => desk.focus('mac')} hit={[0.09, 0.045, 0.13]} hitAt={[0, 0.02, 0]} bubbleAt={[0, 0.08, 0]}>
        <group ref={bodyRef} name="desk-mouse-body">
          <RoundPart args={[0.07, 0.032, 0.11]} radius={0.012} position={[0, 0.016, 0]} color={desk.city === 'moscow' ? CASES.moscow.body : BEIGE} />
          <mesh ref={clickBtnRef} position={[0, 0.033, -0.03]}><boxGeometry args={[0.055, 0.002, 0.035]} /><meshStandardMaterial color={desk.city === 'moscow' ? '#2c3035' : '#b3a88c'} /></mesh>
          {/* ADB mouse cord tail extending toward rear bus */}
          <mesh position={[-0.015, 0.012, -0.085]} rotation={[Math.PI / 2, 0, 0.22]}>
            <cylinderGeometry args={[0.0025, 0.0025, 0.09, 8]} />
            <meshStandardMaterial color="#aba189" roughness={0.65} />
          </mesh>
        </group>
      </Prop>
    </group>
  )
}

const DISK_COLORS = ['#c8402f', '#e8a33d', '#3a6ea5', '#4f9d5d', '#8e6cc0', '#5fb8b8', '#e9e3d1']

function wrapLines(ctx, text, width) {
  const words = text.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s-]+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > width && line) { lines.push(line); line = word } else line = next
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

function Floppy({ project, index, count }) {
  const desk = useDesk()
  const ref = useRef()
  const isGold = project.slug === 'MinistryOfDevOpsGold'
  const color = isGold ? '#f5c542' : DISK_COLORS[index % DISK_COLORS.length]
  const label = useCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = isGold ? '#9a6b0e' : '#1b1b1b'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = isGold ? '#fff8db' : '#f4efe1'; ctx.fillRect(22, 16, w - 44, 150)
    ctx.fillStyle = color; ctx.fillRect(22, 16, w - 44, 22)
    ctx.fillStyle = '#111'; ctx.font = `700 28px ${PIXEL_FONT}`
    wrapLines(ctx, project.title, w - 64).forEach((line, row) => ctx.fillText(line, 32, 72 + row * 30))
    ctx.font = `500 13px ${MONO_FONT}`; ctx.fillStyle = '#4a4744'
    ctx.fillText(`${String(index + 1).padStart(2, '0')} · ${project.category}`, 32, 156)
    ctx.fillStyle = isGold ? '#f2d27a' : '#9aa0a6'; ctx.fillRect(70, 186, 116, 70)
    ctx.fillStyle = isGold ? '#b8872f' : '#5c6166'; ctx.fillRect(150, 196, 22, 46)
  }, [project.title, project.category, index, color, isGold])
  const materials = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({
      color: isGold ? '#d4a017' : '#1b1b1b',
      roughness: isGold ? 0.25 : 0.5,
      metalness: isGold ? 0.75 : 0,
    })
    const face = new THREE.MeshStandardMaterial({ map: label, roughness: isGold ? 0.35 : 0.6, metalness: isGold ? 0.35 : 0 })
    return [face, face, body, body, body, body]
  }, [label, isGold])

  const home = useMemo(() => new THREE.Vector3((index - (count - 1) / 2) * DISK_GAP, 0.112, 0), [index, count])
  const slot = useMemo(() => MAC_POSITION.clone().add(SLOT_OFFSET).sub(RACK_POSITION), [])
  const front = useMemo(() => slot.clone().add(new THREE.Vector3(0, 0, 0.16)), [slot])
  const inside = useMemo(() => slot.clone().add(new THREE.Vector3(0, 0, -0.12)), [slot])
  const id = `disk:${project.slug}`
  const isFlying = desk.flying?.slug === project.slug
  const inserted = desk.browserSlug === project.slug

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const group = ref.current
    if (!group) return
    if (isFlying) {
      const t = Math.min(1, Math.max(0, (now() - desk.flying.start) / 1.15))
      group.visible = t < 1
      if (t < 0.68) {
        const k = t / 0.68
        // Smooth eased spring arc with subtle overshoot before aligning to bezel
        const eased = 1 - Math.pow(1 - k, 3) * (1 - 0.12 * Math.sin(k * Math.PI))
        group.position.lerpVectors(home, front, Math.min(1.02, eased))
        group.position.y += Math.sin(Math.PI * Math.min(1, k)) * 0.25
        group.rotation.set(
          Math.sin(Math.PI * k) * 0.16,
          -0.65 * (1 - Math.pow(1 - k, 2)),
          (Math.PI / 2) * eased,
        )
      } else {
        const ins = (t - 0.68) / 0.32
        // Tactile mechanical shutter catch & snap-in
        const latch = ins < 0.25 ? Math.sin((ins / 0.25) * Math.PI) * 0.008 : 0
        const slide = Math.min(1, ins * ins * (3 - 2 * ins))
        group.position.lerpVectors(front, inside, slide)
        group.position.z += latch
        group.rotation.set(0, 0, Math.PI / 2)
      }
      return
    }
    group.visible = !inserted
    const hovered = desk.hovered?.id === id
    const hoverFloat = hovered ? Math.sin(clock.elapsedTime * 3.4 + index * 0.7) * 0.003 : 0
    group.position.x = THREE.MathUtils.damp(group.position.x, home.x, 12, delta)
    group.position.z = THREE.MathUtils.damp(group.position.z, home.z, 12, delta)
    group.position.y = THREE.MathUtils.damp(group.position.y, home.y + (hovered ? 0.125 + hoverFloat : 0), 14, delta)
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, hovered ? 0.04 : 0, 12, delta)
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0, 14, delta)
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, hovered ? 0.65 : 0, 14, delta)
  })

  return (
    <group ref={ref} position={home.toArray()}>
      <Prop id={id} name={`${project.title} · insert disk`} child enabled={desk.top === 'rack' && !desk.flying} onSelect={() => desk.insertDisk(project.slug)} hit={[0.018, 0.17, 0.17]} bubbleAt={[0, 0.13, 0]}>
        <mesh material={materials} castShadow>
          <boxGeometry args={[0.008, 0.17, 0.17]} />
        </mesh>
      </Prop>
    </group>
  )
}

export function FloppyRack() {
  const desk = useDesk()
  const disks = desk.projects.slice(0, RACK_SIZE)
  const orange = '#e07a2a'
  // The rack grows with the featured list so every project gets its own disk.
  const width = Math.max(0.21, disks.length * DISK_GAP + 0.03)
  return (
    <group position={RACK_POSITION.toArray()}>
      <Prop id="rack" name={`Project disks · ${disks.length} featured`} enabled={desk.top !== 'rack'} onSelect={() => desk.focus('rack')} hit={[width + 0.01, 0.24, 0.2]} hitAt={[0, 0.1, 0]} bubbleAt={[0, 0.27, 0]}>
        <Part position={[0, 0.0125, 0]} geometry={<boxGeometry args={[width, 0.025, 0.19]} />} color={orange} roughness={0.5} />
        {[-width / 2, width / 2].map((x) => <Part key={x} position={[x, 0.05, 0]} geometry={<boxGeometry args={[0.012, 0.075, 0.19]} />} color={orange} roughness={0.5} />)}
        <Part position={[0, 0.035, 0.09]} geometry={<boxGeometry args={[width, 0.045, 0.012]} />} color={orange} roughness={0.5} />
      </Prop>
      {disks.map((project, index) => <Floppy key={project.slug} project={project} index={index} count={disks.length} />)}
    </group>
  )
}
