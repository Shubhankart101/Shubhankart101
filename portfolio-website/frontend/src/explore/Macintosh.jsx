import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MONO_FONT, PIXEL_FONT, useCanvasReady, useCanvasTexture, useDesk } from './deskHooks.js'
import { htmlScreenEventHandlers } from './focus.js'
import { DeskHtml, Part, Prop, RoundPart } from './kit.jsx'
import System7, { SCREEN_W } from './System7.jsx'

export const MAC_POSITION = new THREE.Vector3(0, 0, -0.18)
export const SLOT_OFFSET = new THREE.Vector3(0.08, 0.14, 0.242)
export const RACK_POSITION = new THREE.Vector3(0.6, 0, -0.16)
export const RACK_SIZE = 40
const DISK_GAP = 0.019
const SCREEN_WIDTH = 0.33
const BEIGE = '#d9cfb6'
const now = () => performance.now() / 1000

export function Macintosh() {
  const desk = useDesk()
  const ready = useCanvasReady()
  const focused = desk.mode === 'explore' && desk.top === 'mac'
  // HTML is a DOM layer over the canvas, so it cannot be hidden by props in front of it.
  // Only show it from viewpoints where nothing can overlap the screen.
  const showScreen = ['desk', 'mac'].includes(desk.spot)
  return (
    <Prop id="mac" name="My Macintosh" enabled={!focused} onSelect={() => desk.focus('mac')} position={MAC_POSITION.toArray()} hit={[0.48, 0.62, 0.5]} hitAt={[0, 0.31, 0]} bubbleAt={[0, 0.68, 0]}>
      <group
        onClick={focused ? (event) => event.stopPropagation() : undefined}
        onPointerOver={focused ? (event) => event.stopPropagation() : undefined}
      >
        <RoundPart args={[0.46, 0.58, 0.48]} radius={0.028} position={[0, 0.3, 0]} color={BEIGE} roughness={0.55} />
        <Part position={[0, 0.006, 0.02]} geometry={<boxGeometry args={[0.4, 0.012, 0.42]} />} color="#c9bfa5" />
        {/* Pushed forward so the ~6° backwards lean keeps the top edge in front of the case face. */}
        <group position={[0, 0.385, 0.258]} rotation-x={-0.1}>
          <Part position={[0, 0, -0.002]} geometry={<boxGeometry args={[0.39, 0.31, 0.012]} />} color="#cfc4a8" />
          <mesh position={[0, 0, 0.004]}>
            <boxGeometry args={[0.355, 0.272, 0.004]} />
            <meshStandardMaterial color="#121212" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.0065]}>
            <planeGeometry args={[SCREEN_WIDTH, SCREEN_WIDTH * 0.75]} />
            <meshBasicMaterial color="#0b6f6f" toneMapped={false} />
          </mesh>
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
              projects={desk.projects}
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
              onShutDown={desk.back}
            />
          </DeskHtml>}
        </group>
        <Part position={[SLOT_OFFSET.x, SLOT_OFFSET.y, 0.241]} geometry={<boxGeometry args={[0.13, 0.012, 0.006]} />} color="#1e1b18" />
        <Part position={[-0.16, 0.14, 0.241]} geometry={<boxGeometry args={[0.03, 0.03, 0.004]} />} color="#008080" />
        {[-0.1, -0.06, -0.02, 0.02, 0.06, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.598, -0.05]}><boxGeometry args={[0.012, 0.004, 0.18]} /><meshStandardMaterial color="#bfb398" /></mesh>
        ))}
      </group>
    </Prop>
  )
}

export function Keyboard() {
  const desk = useDesk()
  const keys = useMemo(() => {
    const list = []
    for (let row = 0; row < 4; row += 1) for (let col = 0; col < 14; col += 1) list.push([-0.245 + col * 0.0377 + (row % 2) * 0.01, -0.055 + row * 0.037])
    return list
  }, [])
  const keysRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame(() => {
    if (!keysRef.current || keysRef.current.userData.ready) return
    keys.forEach(([x, z], index) => {
      dummy.position.set(x, 0.03, z)
      dummy.updateMatrix()
      keysRef.current.setMatrixAt(index, dummy.matrix)
    })
    keysRef.current.instanceMatrix.needsUpdate = true
    keysRef.current.userData.ready = true
  })
  return (
    <Prop id="keyboard" name="Keyboard · opens the Mac" position={[0, 0.0, 0.2]} rotation-x={0.04} onSelect={() => desk.focus('mac')} hit={[0.62, 0.06, 0.22]} hitAt={[0, 0.025, 0]} bubbleAt={[0, 0.1, 0]}>
      <RoundPart args={[0.62, 0.04, 0.22]} radius={0.012} position={[0, 0.02, 0]} color={BEIGE} />
      <instancedMesh ref={keysRef} args={[null, null, keys.length]} castShadow>
        <boxGeometry args={[0.031, 0.016, 0.031]} />
        <meshStandardMaterial color="#bdb196" roughness={0.6} />
      </instancedMesh>
      <mesh position={[0, 0.03, 0.093]} castShadow><boxGeometry args={[0.22, 0.016, 0.03]} /><meshStandardMaterial color="#bdb196" /></mesh>
    </Prop>
  )
}

export function Mouse() {
  const desk = useDesk()
  return (
    <Prop id="mouse" name="Mouse · opens the Mac" position={[0.42, 0, 0.24]} rotation-y={-0.15} onSelect={() => desk.focus('mac')} hit={[0.08, 0.04, 0.12]} hitAt={[0, 0.02, 0]} bubbleAt={[0, 0.08, 0]}>
      <RoundPart args={[0.07, 0.032, 0.11]} radius={0.012} position={[0, 0.016, 0]} color={BEIGE} />
      <mesh position={[0, 0.033, -0.03]}><boxGeometry args={[0.055, 0.002, 0.035]} /><meshStandardMaterial color="#b3a88c" /></mesh>
    </Prop>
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

  useFrame((_, delta) => {
    const group = ref.current
    if (!group) return
    if (isFlying) {
      const t = Math.min(1, (now() - desk.flying.start) / 1.1)
      group.visible = t < 1
      if (t < 0.72) {
        const k = t / 0.72
        const eased = k * k * (3 - 2 * k)
        group.position.lerpVectors(home, front, eased)
        group.position.y += Math.sin(Math.PI * eased) * 0.24
        group.rotation.set(0, -0.6 * eased, (Math.PI / 2) * eased)
      } else {
        group.position.lerpVectors(front, inside, (t - 0.72) / 0.28)
        group.rotation.set(0, 0, Math.PI / 2)
      }
      return
    }
    group.visible = !inserted
    const hovered = desk.hovered?.id === id
    group.position.x = THREE.MathUtils.damp(group.position.x, home.x, 10, delta)
    group.position.z = THREE.MathUtils.damp(group.position.z, home.z, 10, delta)
    group.position.y = THREE.MathUtils.damp(group.position.y, home.y + (hovered ? 0.12 : 0), 12, delta)
    group.rotation.x = 0
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0, 12, delta)
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, hovered ? 0.65 : 0, 12, delta)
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
