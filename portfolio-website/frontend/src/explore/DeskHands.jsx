import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useDesk } from './deskHooks.js'
import { shouldShowHands } from './focus.js'
import { prefersReducedMotion } from './scenePrefs.js'
import { sound } from './sound.js'

// Your own hands at the desk: the left one rests on the keyboard's home row, the right one on the
// mouse (riding its glide as you move the pointer). Press keys and both hands type; leave the desk
// alone for a while and they drift back to work in short typing bursts.

const noRaycast = () => null
const HAND_SCALE = 1.1
// World-space rest poses over the keyboard (home row is at z ~0.22, key tops at y ~0.057).
const LEFT_KEYS = { x: -0.15, y: 0.094, z: 0.33, yaw: -0.16 }
const RIGHT_KEYS = { x: 0.085, y: 0.094, z: 0.33, yaw: 0.16 }
// Offset from the mouse body's origin so the palm sits on its hump and the fingers reach the button.
const MOUSE_GRIP = { y: 0.05, z: 0.034 }
const FINGERS = [
  { x: 0.027, len: 0.8, curl: 0.34 },
  { x: 0.009, len: 0.96, curl: 0.28 },
  { x: -0.009, len: 1.05, curl: 0.26 },
  { x: -0.027, len: 0.97, curl: 0.3 },
]
const INDEX_FINGER = 3
const CITY_STYLE = {
  nyc: { sleeve: '#2c3a55', sleeveRough: 0.85, cuff: '#f1ede4', strap: '#1c1c1c', watch: '#9ea3a8', dial: '#8f9c86' },
  moscow: { sleeve: '#4a4a46', sleeveRough: 0.9, cuff: '#e6e2d6', strap: '#5a3a22', watch: '#b48a4a', dial: '#e9e0c8' },
}

function useHandMaterials(city) {
  const style = CITY_STYLE[city] ?? CITY_STYLE.nyc
  return useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: '#b27b56', roughness: 0.72 }),
    knuckle: new THREE.MeshStandardMaterial({ color: '#a87250', roughness: 0.74 }),
    nail: new THREE.MeshStandardMaterial({ color: '#cfa28c', roughness: 0.5 }),
    sleeve: new THREE.MeshStandardMaterial({ color: style.sleeve, roughness: style.sleeveRough }),
    cuff: new THREE.MeshStandardMaterial({ color: style.cuff, roughness: 0.7 }),
    button: new THREE.MeshStandardMaterial({ color: '#d8d2c2', roughness: 0.4 }),
    strap: new THREE.MeshStandardMaterial({ color: style.strap, roughness: 0.6 }),
    watch: new THREE.MeshStandardMaterial({ color: style.watch, metalness: 0.75, roughness: 0.3 }),
    dial: new THREE.MeshStandardMaterial({ color: style.dial, roughness: 0.4 }),
  }), [style])
}

function M({ geometry, material, ...props }) {
  return <mesh {...props} geometry={geometry} material={material} castShadow raycast={noRaycast} />
}

function useHandGeometries() {
  return useMemo(() => {
    const sphere = new THREE.SphereGeometry(1, 20, 14)
    const segment = new THREE.CapsuleGeometry(0.0066, 0.021, 4, 10)
    segment.rotateX(Math.PI / 2)
    segment.translate(0, 0, -0.0174)
    const tip = new THREE.CapsuleGeometry(0.006, 0.016, 4, 10)
    tip.rotateX(Math.PI / 2)
    tip.translate(0, 0, -0.0148)
    const forearm = new THREE.CylinderGeometry(0.03, 0.037, 0.42, 18)
    forearm.rotateX(Math.PI / 2)
    const cuff = new THREE.CylinderGeometry(0.0285, 0.03, 0.024, 18, 1, true)
    cuff.rotateX(Math.PI / 2)
    const band = new THREE.TorusGeometry(0.0255, 0.0045, 8, 24)
    const box = new THREE.BoxGeometry(1, 1, 1)
    return { sphere, segment, tip, forearm, cuff, band, box }
  }, [])
}

// In this rig a negative rotation-x bends a finger (which points along -z) down toward the desk.
function Finger({ finger, side, mats, geo, fingerRef }) {
  return (
    <group position={[finger.x * side, -0.002, -0.044]} scale={[1, 1, finger.len]}>
      <group ref={fingerRef} rotation-x={-finger.curl}>
        <M geometry={geo.segment} material={mats.skin} />
        <M geometry={geo.sphere} material={mats.knuckle} position={[0, 0.002, -0.001]} scale={[0.0068, 0.0052, 0.0066]} />
        <group position={[0, 0, -0.034]} rotation-x={-finger.curl * 1.25}>
          <M geometry={geo.tip} material={mats.skin} />
          <M geometry={geo.sphere} material={mats.nail} position={[0, 0.0052, -0.021]} scale={[0.0056, 0.0018, 0.0068]} />
        </group>
      </group>
    </group>
  )
}

function Hand({ side, mats, geo, rootRef, fingerRefs, thumbRef, children }) {
  // side: +1 right hand, -1 left hand. Palm down, fingers toward the Mac, thumb on the inner side.
  return (
    <group ref={rootRef} scale={HAND_SCALE}>
      <M geometry={geo.forearm} material={mats.sleeve} position={[0.012 * side, -0.03, 0.245]} rotation-x={0.12} />
      <M geometry={geo.cuff} material={mats.cuff} position={[0.008 * side, -0.011, 0.05]} rotation-x={0.12} />
      <M geometry={geo.sphere} material={mats.button} position={[0.022 * side, -0.004, 0.052]} scale={0.0032} />
      <M geometry={geo.sphere} material={mats.skin} position={[0.004 * side, -0.006, 0.026]} scale={[0.026, 0.017, 0.03]} />
      <M geometry={geo.sphere} material={mats.skin} position={[0, 0, -0.012]} scale={[0.037, 0.012, 0.045]} />
      {FINGERS.map((finger) => (
        <M key={finger.x} geometry={geo.sphere} material={mats.knuckle} position={[finger.x * side, 0.005, -0.043]} scale={[0.0072, 0.005, 0.0068]} />
      ))}
      {FINGERS.map((finger, index) => (
        <Finger key={finger.x} finger={finger} side={side} mats={mats} geo={geo} fingerRef={(node) => { fingerRefs.current[index] = node }} />
      ))}
      <group position={[-0.036 * side, -0.008, -0.004]} rotation={[0, 0.75 * side, 0.45 * side]}>
        <group ref={thumbRef} rotation-x={-0.12}>
          <M geometry={geo.segment} material={mats.skin} scale={[1.18, 1.1, 0.95]} />
          <group position={[0, 0, -0.033]} rotation-x={-0.2}>
            <M geometry={geo.tip} material={mats.skin} scale={[1.15, 1.05, 0.95]} />
            <M geometry={geo.sphere} material={mats.nail} position={[0, 0.006, -0.02]} scale={[0.0062, 0.0018, 0.0072]} />
          </group>
        </group>
      </group>
      {children}
    </group>
  )
}

function Watch({ mats, geo }) {
  return (
    <group position={[-0.004, -0.006, 0.034]}>
      <M geometry={geo.band} material={mats.strap} scale={[1.08, 0.75, 1]} />
      <M geometry={geo.box} material={mats.watch} position={[0, 0.0185, 0]} scale={[0.022, 0.006, 0.02]} />
      <M geometry={geo.box} material={mats.dial} position={[0, 0.0218, 0]} scale={[0.016, 0.0012, 0.014]} />
    </group>
  )
}

const tapPulse = (age, length = 0.16) => (age >= 0 && age < length ? Math.sin((age / length) * Math.PI) : 0)

export function DeskHands() {
  const desk = useDesk()
  const { scene } = useThree()
  const city = desk?.city === 'moscow' ? 'moscow' : 'nyc'
  const mats = useHandMaterials(city)
  const geo = useHandGeometries()
  const show = shouldShowHands(desk?.mode)
  const calm = useMemo(() => prefersReducedMotion(), [])

  const leftRef = useRef()
  const rightRef = useRef()
  const leftFingers = useRef([])
  const rightFingers = useRef([])
  const leftThumb = useRef()
  const rightThumb = useRef()
  const mouseBody = useRef(null)
  const scratch = useMemo(() => ({ mouse: new THREE.Vector3() }), [])
  const input = useRef({ clickAt: -10, leftTaps: [-10, -10, -10, -10], rightTaps: [-10, -10, -10, -10], lastKey: -10, lastPointer: -10, onKeys: 0 })

  useEffect(() => {
    const state = input.current
    const stamp = () => performance.now() / 1000
    const onMove = () => { state.lastPointer = stamp() }
    const onDown = (event) => {
      if (event.button === 0 || event.button === undefined) state.clickAt = stamp()
      state.lastPointer = stamp()
    }
    const onKey = (event) => {
      if (event.repeat && stamp() - state.lastKey < 0.09) return
      const code = event.code || event.key || ''
      let hash = 0
      for (let i = 0; i < code.length; i += 1) hash = (hash * 31 + code.charCodeAt(i)) >>> 0
      // Left half of a QWERTY board goes to the left hand, the rest to the right.
      const leftSide = /^(Key[QWERTASDFGZXCVB]|Digit[1-5]|Tab|Escape|CapsLock|ShiftLeft|Backquote)$/.test(code)
      const taps = leftSide || code === 'Space' ? state.leftTaps : state.rightTaps
      taps[hash % 4] = stamp()
      state.lastKey = stamp()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useFrame(({ clock }, rawDelta) => {
    const left = leftRef.current
    const right = rightRef.current
    if (!left || !right) return
    left.visible = show
    right.visible = show
    if (!show) return
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    const now = performance.now() / 1000
    const state = input.current
    const damp = THREE.MathUtils.damp

    // Idle routine: after a few quiet seconds, short typing bursts every ten seconds.
    const idle = now - Math.max(state.lastKey, state.lastPointer, state.clickAt)
    const burst = !calm && idle > 4 && (t % 10) < 3.4
    const typing = now - state.lastKey < 1.1 || burst || Boolean(sound.isTypingActive?.())
    const autoTap = (index, offset) => {
      if (!burst && !sound.isTypingActive?.()) return 0
      const beat = t * 8.5 + offset
      const finger = Math.floor(beat * 0.61 + Math.sin(Math.floor(beat) * 12.9898) * 3 + 4) % 4
      return finger === index ? Math.max(0, Math.sin((beat % 1) * Math.PI)) : 0
    }

    if (!mouseBody.current) mouseBody.current = scene.getObjectByName('desk-mouse-body') ?? null
    const body = mouseBody.current
    let mouseX = 0.42
    let mouseY = 0.009
    let mouseZ = 0.24
    let mouseYaw = -0.15
    if (body) {
      body.getWorldPosition(scratch.mouse)
      mouseX = scratch.mouse.x
      mouseY = scratch.mouse.y
      mouseZ = scratch.mouse.z
      mouseYaw = -0.15 + body.rotation.y
    }

    state.onKeys = calm ? (typing ? 1 : 0) : damp(state.onKeys, typing ? 1 : 0, 7, delta)
    const w = state.onKeys
    const travelLift = Math.sin(w * Math.PI) * 0.035
    const breath = calm ? 0 : Math.sin(t * 1.4) * 0.0012
    const gripX = mouseX + Math.sin(mouseYaw) * MOUSE_GRIP.z
    const gripZ = mouseZ + Math.cos(mouseYaw) * MOUSE_GRIP.z
    right.position.set(
      THREE.MathUtils.lerp(gripX, RIGHT_KEYS.x, w),
      THREE.MathUtils.lerp(mouseY + MOUSE_GRIP.y, RIGHT_KEYS.y, w) + travelLift + breath,
      THREE.MathUtils.lerp(gripZ, RIGHT_KEYS.z, w),
    )
    right.rotation.set(0.02, THREE.MathUtils.lerp(mouseYaw, RIGHT_KEYS.yaw, w), -0.05 * (1 - w))

    const typingDip = typing ? -0.002 : 0
    left.position.set(LEFT_KEYS.x, LEFT_KEYS.y + breath * 0.8 + typingDip, LEFT_KEYS.z)
    left.rotation.set(0.02, LEFT_KEYS.yaw, 0.04)

    const press = (1 - w) * tapPulse(now - state.clickAt, 0.22)
    rightFingers.current.forEach((node, index) => {
      if (!node) return
      const onMouse = (FINGERS[index].curl + 0.22) + (index === INDEX_FINGER ? press * 0.22 : 0)
      const onKeys = FINGERS[index].curl + (tapPulse(now - state.rightTaps[index]) + autoTap(index, 0.5)) * 0.45
      node.rotation.x = damp(node.rotation.x, -THREE.MathUtils.lerp(onMouse, onKeys, w), 24, delta)
    })
    leftFingers.current.forEach((node, index) => {
      if (!node) return
      const hover = !calm && !typing ? Math.max(0, Math.sin(t * 0.9 + index)) * 0.05 : 0
      const tap = tapPulse(now - state.leftTaps[index]) + autoTap(index, 0)
      node.rotation.x = damp(node.rotation.x, -(FINGERS[index].curl - hover + tap * 0.45), 26, delta)
    })
    if (rightThumb.current) rightThumb.current.rotation.x = -0.2 + w * 0.08
    if (leftThumb.current) leftThumb.current.rotation.x = -0.1 - tapPulse(now - state.leftTaps[0]) * 0.2
  })

  return (
    <group>
      <Hand side={1} mats={mats} geo={geo} rootRef={rightRef} fingerRefs={rightFingers} thumbRef={rightThumb} />
      <Hand side={-1} mats={mats} geo={geo} rootRef={leftRef} fingerRefs={leftFingers} thumbRef={leftThumb}>
        <Watch mats={mats} geo={geo} />
      </Hand>
    </group>
  )
}
