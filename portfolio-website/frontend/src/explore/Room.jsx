import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { staticPortfolioUrl } from './content.js'
import { Glow, MONO_FONT, Part, PIXEL_FONT, Prop, useCanvasTexture, useDesk } from './kit.jsx'
import { sound } from './sound.js'

const WOOD = '#a8763f'
const now = () => performance.now() / 1000

function drawMat(ctx, w, h) {
  ctx.fillStyle = '#1d7a62'
  ctx.fillRect(0, 0, w, h)
  for (let x = 0; x <= w; x += 16) {
    ctx.strokeStyle = x % 80 === 0 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.12)'
    ctx.lineWidth = x % 80 === 0 ? 2 : 1
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke()
  }
  for (let y = 0; y <= h; y += 16) {
    ctx.strokeStyle = y % 80 === 0 ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.12)'
    ctx.lineWidth = y % 80 === 0 ? 2 : 1
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(255,255,255,.22)'
  ctx.lineWidth = 1.5
  for (const [x0, y0, x1, y1] of [[0, 0, h, h], [w, 0, w - h, h], [w / 2 - h / 2, 0, w / 2 + h / 2, h]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
  }
  ctx.fillStyle = 'rgba(255,255,255,.7)'
  ctx.font = `600 13px ${MONO_FONT}`
  for (let x = 80, n = 1; x < w; x += 80, n += 1) ctx.fillText(String(n), x + 3, 14)
  for (let y = 80, n = 1; y < h; y += 80, n += 1) ctx.fillText(String(n), 4, y - 3)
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

function Poster({ id, name, x, draw, app, tilt = 0 }) {
  const desk = useDesk()
  const texture = useCanvasTexture(380, 520, draw)
  return (
    <Prop id={id} name={name} position={[x, 1.12, -0.805]} rotation-z={tilt} hit={[0.44, 0.58, 0.04]} bubbleAt={[0, 0.36, 0.05]} onSelect={() => desk.openApp(app)}>
      <Part geometry={<boxGeometry args={[0.44, 0.58, 0.025]} />} color="#161210" roughness={0.5} />
      <mesh position={[0, 0, 0.014]}>
        <planeGeometry args={[0.38, 0.52]} />
        <meshStandardMaterial map={texture} roughness={0.85} />
      </mesh>
    </Prop>
  )
}

export function Room() {
  const mat = useCanvasTexture(1024, 538, drawMat)
  return (
    <group>
      <mesh position={[0.05, -0.045, -0.02]} receiveShadow castShadow>
        <boxGeometry args={[3.5, 0.09, 1.62]} />
        <meshStandardMaterial color="#5e3b22" roughness={0.72} />
      </mesh>
      <mesh position={[0, 1, -0.82]} receiveShadow>
        <planeGeometry args={[7, 4]} />
        <meshStandardMaterial color="#b58b69" roughness={0.95} />
      </mesh>
      <mesh position={[1.86, 1, 0.6]} rotation-y={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[3.4, 4]} />
        <meshStandardMaterial color="#9c7354" roughness={0.95} />
      </mesh>
      <mesh position={[-2.05, 1, 0.6]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[3.4, 4]} />
        <meshStandardMaterial color="#9c7354" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.95, 0.6]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color="#1b110b" />
      </mesh>
      <mesh position={[0.02, 0.002, 0.2]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[2.0, 1.05]} />
        <meshStandardMaterial map={mat} roughness={0.9} />
      </mesh>
      <Poster id="poster-loop" name="The DevOps loop · my approach" x={-0.68} draw={drawLoopPoster} app="approach" tilt={0.01} />
      <Poster id="poster-beck" name="First, make it work. · about me" x={0.02} draw={drawBeckPoster} app="about" />
      <Poster id="poster-ship" name="Ship it. · everything I've shipped" x={0.72} draw={drawShipPoster} app="projects" tilt={-0.012} />
    </group>
  )
}

export function Lights() {
  const { lampOn } = useDesk()
  return (
    <>
      <ambientLight intensity={lampOn ? 0.32 : 0.07} color={lampOn ? '#ffe2c4' : '#7d8fb8'} />
      <hemisphereLight args={['#ffd9b0', '#2a1a10', lampOn ? 0.45 : 0.06]} />
      <directionalLight
        position={[2.4, 2.4, 1.6]}
        intensity={lampOn ? 0.75 : 0.55}
        color={lampOn ? '#ffd8b0' : '#8fb2ff'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0006}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-1}
      />
      <pointLight position={[0, 0.38, 0.15]} intensity={0.35} distance={1.4} color="#5fd0d0" />
    </>
  )
}

export function Lamp() {
  const { lampOn, toggleLamp } = useDesk()
  const target = useMemo(() => new THREE.Object3D(), [])
  return (
    <Prop id="lamp" name={lampOn ? 'Lamp · click to switch off' : 'Lamp · click to switch on'} onSelect={toggleLamp} position={[-0.62, 0, -0.5]} hit={[0.56, 0.84, 0.3]} hitAt={[0.18, 0.42, 0.05]} bubbleAt={[0.25, 0.92, 0.1]}>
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

function Rocket(props) {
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
      <Prop id="rocket" name="Rocket · it wiggles" hit={[0.12, 0.34, 0.12]} hitAt={[0, 0.16, 0]} bubbleAt={[0, 0.38, 0]} onSelect={() => { start.current = now(); sound.blip(520) }}>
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

function Planet(props) {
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
      <Prop id="planet" name="Planet · it jumps" hit={[0.17, 0.17, 0.17]} bubbleAt={[0, 0.16, 0]} onSelect={() => { start.current = now(); sound.blip(330) }}>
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

function Robot(props) {
  const head = useRef()
  const start = useRef(-10)
  const face = useCanvasTexture(160, 120, drawRobotFace)
  useFrame(() => {
    if (!head.current) return
    const t = now() - start.current
    head.current.rotation.z = 0.14 + (t < 1.2 ? Math.sin(t * 12) * 0.18 * (1.2 - t) : 0)
  })
  const orange = '#e2632b'
  return (
    <group {...props}>
      <Prop
        id="robot"
        name="Robot · doorway to my previous portfolio ↗"
        hit={[0.2, 0.28, 0.2]}
        hitAt={[0, 0.13, 0.03]}
        bubbleAt={[0, 0.34, 0]}
        onSelect={() => { start.current = now(); window.open(staticPortfolioUrl, '_blank', 'noopener') }}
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
      <Rocket position={[-0.13, 0.912, 0]} />
      <Planet position={[0.13, 0.993, 0]} />
      <Robot position={[0.15, 0.452, 0.02]} rotation-y={-0.25} />
      <Binders position={[-0.12, 0.452, 0.0]} />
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
function Binders(props) {
  const desk = useDesk()
  const label = useCanvasTexture(128, 40, drawBinderLabel)
  return (
    <group {...props}>
      <Prop id="binders" name={`Certifications · ${BINDER_COLORS.length} on file`} onSelect={() => desk.openApp('credentials')} hit={[0.3, 0.2, 0.22]} hitAt={[0, 0.1, 0]} bubbleAt={[0, 0.25, 0]}>
        {BINDER_COLORS.map((color, index) => (
          <Part key={index} position={[-0.135 + index * 0.03, 0.09, 0]} rotation-z={index === 9 ? -0.2 : 0} geometry={<boxGeometry args={[0.026, 0.18, 0.2]} />} color={color} roughness={0.6} />
        ))}
        <mesh position={[0, 0.12, 0.101]}><planeGeometry args={[0.16, 0.05]} /><meshStandardMaterial map={label} /></mesh>
      </Prop>
    </group>
  )
}

export function Mug() {
  return (
    <Prop id="mug" name="/dev/coffee · still in use" position={[-0.52, 0, 0.32]} hit={[0.12, 0.12, 0.1]} hitAt={[0.01, 0.05, 0]} bubbleAt={[0, 0.16, 0]} onSelect={() => sound.blip(260)}>
      <Part position={[0, 0.05, 0]} geometry={<cylinderGeometry args={[0.042, 0.038, 0.1, 28]} />} color="#efe8d8" roughness={0.35} />
      <Part position={[0.046, 0.052, 0]} geometry={<torusGeometry args={[0.025, 0.007, 10, 20]} />} color="#efe8d8" roughness={0.35} />
      <mesh position={[0, 0.094, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.037, 24]} /><meshStandardMaterial color="#3b2416" roughness={0.2} /></mesh>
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

export function Headphones() {
  const { muted, openApp } = useDesk()
  return (
    <Prop id="headphones" name="Headphones · what I'm listening to" position={[0.64, 0, 0.5]} rotation-y={0.5} onSelect={() => openApp('music')} hit={[0.24, 0.07, 0.16]} hitAt={[0, 0.03, 0.03]} bubbleAt={[0, 0.12, 0]}>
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
