import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { COAT_RACK_POSITION } from './officePaths.js'
import { detectQualityTier } from './scenePrefs.js'

// Static set dressing that makes the floor read as a real office. Nothing here is interactive.
const noRaycast = () => null
const FLOOR_Y = -0.95

function Std({ color, ...rest }) {
  return <meshStandardMaterial color={color} roughness={0.7} {...rest} />
}

function drawWhiteboard(ctx, w, h) {
  ctx.fillStyle = '#f6f6f1'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#3a3a3a'
  ctx.lineWidth = 3
  ctx.font = 'bold 26px sans-serif'
  ctx.fillStyle = '#1f3a8a'
  ctx.fillText('SPRINT 42 - ON-CALL ROTA', 24, 40)
  ctx.font = '20px sans-serif'
  const rows = [
    ['Mon', 'Alex', '#c8402f'],
    ['Tue', 'Maya', '#0b6f6f'],
    ['Wed', 'Priya', '#1f3a8a'],
    ['Thu', 'You?', '#c8402f'],
    ['Fri', 'Deploy freeze', '#0b6f6f'],
  ]
  rows.forEach(([day, who, color], i) => {
    ctx.fillStyle = color
    ctx.fillText(`${day}  ${who}`, 28, 84 + i * 34)
  })
  ctx.strokeStyle = '#c8402f'
  ctx.beginPath()
  ctx.moveTo(300, 70)
  ctx.lineTo(380, 70)
  ctx.lineTo(380, 150)
  ctx.lineTo(460, 150)
  ctx.stroke()
  ctx.fillStyle = '#3a3a3a'
  ctx.fillText('plan > apply > verify', 300, 200)
}

function Whiteboard() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    drawWhiteboard(canvas.getContext('2d'), 512, 256)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <group position={[-1.38, 0.86, -0.815]} scale={0.46}>
      <mesh raycast={noRaycast}>
        <boxGeometry args={[1.5, 0.78, 0.04]} />
        <Std color="#b9b9b4" metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.025]} raycast={noRaycast}>
        <planeGeometry args={[1.42, 0.7]} />
        <meshStandardMaterial map={texture} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.42, 0.04]} raycast={noRaycast}>
        <boxGeometry args={[1.2, 0.04, 0.07]} />
        <Std color="#9a9a96" metalness={0.5} />
      </mesh>
      {[-0.3, 0, 0.28].map((x, i) => (
        <mesh key={x} position={[x, -0.395, 0.07]} rotation-z={Math.PI / 2} raycast={noRaycast}>
          <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
          <Std color={['#c8402f', '#1f3a8a', '#0b6f6f'][i]} />
        </mesh>
      ))}
    </group>
  )
}

function ExitSign() {
  const glow = useRef()
  useFrame(({ clock }) => {
    if (glow.current) glow.current.emissiveIntensity = 1.7 + Math.sin(clock.elapsedTime * 1.3) * 0.15
  })
  return (
    <group position={[3.3, 2.5, -3.2]}>
      <mesh position={[0, 0.17, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.012, 0.012, 0.34, 6]} />
        <Std color="#444" />
      </mesh>
      <mesh raycast={noRaycast}>
        <boxGeometry args={[0.46, 0.17, 0.06]} />
        <meshStandardMaterial ref={glow} color="#1c7a3a" emissive="#37e06a" emissiveIntensity={1.7} />
      </mesh>
    </group>
  )
}

function FireExtinguisher() {
  return (
    <group position={[1.45, FLOOR_Y, -2.85]}>
      <mesh position={[0, 0.26, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.07, 0.07, 0.46, 14]} />
        <Std color="#b3201b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.54, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.03, 0.07, 0.1, 12]} />
        <Std color="#b3201b" roughness={0.4} />
      </mesh>
      <mesh position={[0.05, 0.62, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.12, 0.025, 0.03]} />
        <Std color="#222" />
      </mesh>
      <mesh position={[0, 0.3, 0.07]} raycast={noRaycast}>
        <planeGeometry args={[0.08, 0.16]} />
        <Std color="#f1efe6" />
      </mesh>
    </group>
  )
}

function Bins() {
  return (
    <group position={[2.2, FLOOR_Y, 0.55]}>
      <mesh position={[0, 0.17, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.15, 0.12, 0.34, 16, 1, true]} />
        <Std color="#2f3a46" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.38, 0.17, 0.04]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.15, 0.12, 0.34, 16, 1, true]} />
        <Std color="#2e7d4f" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.38, 0.35, 0.04]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <torusGeometry args={[0.15, 0.01, 6, 20]} />
        <Std color="#1f5c38" />
      </mesh>
    </group>
  )
}

function FilingCabinet() {
  return (
    <group position={[-2.45, FLOOR_Y, 0.3]}>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.42, 0.68, 0.5]} />
        <Std color="#7d8590" metalness={0.45} roughness={0.5} />
      </mesh>
      {[0.12, 0.34, 0.56].map((y) => (
        <group key={y} position={[0.215, y, 0]}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.17, 0.44]} />
            <Std color="#6b727c" metalness={0.45} />
          </mesh>
          <mesh position={[0.012, 0.03, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.012, 0.015, 0.12]} />
            <Std color="#c9ced6" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.7, 0.05]} raycast={noRaycast}>
        <boxGeometry args={[0.18, 0.04, 0.14]} />
        <Std color="#e5dfd0" />
      </mesh>
    </group>
  )
}

function CoatRack() {
  return (
    <group position={[COAT_RACK_POSITION[0], FLOOR_Y, COAT_RACK_POSITION[1]]}>
      <mesh position={[0, 0.9, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.025, 0.03, 1.8, 8]} />
        <Std color="#4a3523" />
      </mesh>
      <mesh position={[0, 0.03, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.2, 0.22, 0.06, 16]} />
        <Std color="#4a3523" />
      </mesh>
      <mesh position={[0.07, 1.4, 0]} rotation-z={-0.2} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.34, 0.62, 0.12]} />
        <Std color="#3c4a5c" roughness={0.95} />
      </mesh>
      <mesh position={[-0.1, 1.72, 0.04]} raycast={noRaycast}>
        <sphereGeometry args={[0.13, 12, 8]} />
        <Std color="#7a2e2e" roughness={0.95} />
      </mesh>
    </group>
  )
}

function CeilingFixtures() {
  const vents = [[-3, -0.2], [0.2, 1.8], [3, -1.4], [-2.2, -2.9]]
  const sprinklers = [[-0.6, 0.4], [2.1, -1.8], [-2.6, -1.4], [0.8, -2.9]]
  return (
    <group>
      {vents.map(([x, z]) => (
        <group key={`v${x}${z}`} position={[x, 2.69, z]}>
          <mesh rotation-x={Math.PI / 2} raycast={noRaycast}>
            <planeGeometry args={[0.5, 0.5]} />
            <Std color="#d9d6cb" />
          </mesh>
          {[-0.15, -0.05, 0.05, 0.15].map((o) => (
            <mesh key={o} position={[0, -0.004, o]} raycast={noRaycast}>
              <boxGeometry args={[0.44, 0.006, 0.014]} />
              <Std color="#8a877d" />
            </mesh>
          ))}
        </group>
      ))}
      {sprinklers.map(([x, z]) => (
        <mesh key={`s${x}${z}`} position={[x, 2.67, z]} raycast={noRaycast}>
          <cylinderGeometry args={[0.025, 0.012, 0.05, 8]} />
          <Std color="#c9ced6" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

function Baseboards() {
  return (
    <mesh position={[0, FLOOR_Y + 0.07, -3.54]} raycast={noRaycast}>
      <boxGeometry args={[9, 0.14, 0.06]} />
      <Std color="#4b4b50" />
    </mesh>
  )
}

function CoffeeStation() {
  return (
    <group position={[3.45, FLOOR_Y, -3.05]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.62, 0.05, 0.42]} />
        <Std color="#a8763f" />
      </mesh>
      {[[-0.27, -0.17], [0.27, -0.17], [-0.27, 0.17], [0.27, 0.17]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.2, z]} raycast={noRaycast}>
          <boxGeometry args={[0.04, 0.4, 0.04]} />
          <Std color="#5b4a3a" />
        </mesh>
      ))}
      <mesh position={[-0.12, 0.62, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.26, 0.34, 0.24]} />
        <Std color="#2b2b2f" roughness={0.45} />
      </mesh>
      <mesh position={[-0.12, 0.56, 0.125]} raycast={noRaycast}>
        <planeGeometry args={[0.18, 0.1]} />
        <Std color="#101012" />
      </mesh>
      <mesh position={[-0.12, 0.52, 0.04]} raycast={noRaycast}>
        <cylinderGeometry args={[0.05, 0.04, 0.1, 12]} />
        <meshStandardMaterial color="#cfe7ee" transparent opacity={0.6} roughness={0.15} />
      </mesh>
      {[0.14, 0.22].map((x, i) => (
        <mesh key={x} position={[x, 0.485, 0.02 + i * 0.08]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.032, 0.026, 0.065, 12]} />
          <Std color={i ? '#c8402f' : '#f1efe6'} />
        </mesh>
      ))}
    </group>
  )
}

function ArchiveBoxes() {
  return (
    <group position={[-3.45, FLOOR_Y, -2.7]}>
      {[[0, 0, 0, 0.5, 0.32, 0.38, '#b99565', 0.05], [0.04, 0.32, 0, 0.46, 0.3, 0.36, '#c7a574', -0.08], [-0.02, 0.62, 0.01, 0.4, 0.28, 0.34, '#b99565', 0.12]].map(([x, y, z, w, h, d, c, r], i) => (
        <group key={i} position={[x, y + h / 2, z]} rotation-y={r}>
          <mesh castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[w, h, d]} />
            <Std color={c} roughness={0.9} />
          </mesh>
          <mesh position={[0, h * 0.1, d / 2 + 0.002]} raycast={noRaycast}>
            <planeGeometry args={[w * 0.4, h * 0.3]} />
            <Std color="#efe8d8" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function MiniPlant() {
  return (
    <group position={[1.62, FLOOR_Y, 0.95]}>
      <mesh position={[0, 0.14, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.13, 0.1, 0.28, 14]} />
        <Std color="#e5dfd0" />
      </mesh>
      {[[0, 0.4, 0, 0.17], [-0.09, 0.32, 0.05, 0.12], [0.1, 0.34, -0.04, 0.12]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow raycast={noRaycast}>
          <icosahedronGeometry args={[r, 1]} />
          <Std color={i % 2 ? '#4a8552' : '#3a6e42'} flatShading roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}

function Thermostat() {
  return (
    <group position={[-0.98, 0.58, -0.82]}>
      <mesh raycast={noRaycast}>
        <boxGeometry args={[0.14, 0.14, 0.03]} />
        <Std color="#ece8dc" />
      </mesh>
      <mesh position={[0, 0.02, 0.017]} raycast={noRaycast}>
        <planeGeometry args={[0.08, 0.04]} />
        <meshStandardMaterial color="#9fd6a8" emissive="#6fbf7c" emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

function BadgeHook() {
  return (
    <group position={[-1.75, 1.02, -0.82]}>
      <mesh raycast={noRaycast}>
        <cylinderGeometry args={[0.012, 0.012, 0.03, 8]} />
        <Std color="#8a8a8a" metalness={0.6} />
      </mesh>
      <mesh position={[0, -0.12, 0.004]} raycast={noRaycast}>
        <boxGeometry args={[0.004, 0.22, 0.004]} />
        <Std color="#0b6f6f" />
      </mesh>
      <mesh position={[0, -0.27, 0.006]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.085, 0.12, 0.006]} />
        <Std color="#f4f1e8" />
      </mesh>
      <mesh position={[0, -0.245, 0.01]} raycast={noRaycast}>
        <planeGeometry args={[0.05, 0.05]} />
        <Std color="#8ea2ff" />
      </mesh>
      <mesh position={[0, -0.3, 0.01]} raycast={noRaycast}>
        <planeGeometry args={[0.06, 0.012]} />
        <Std color="#3a3a3a" />
      </mesh>
    </group>
  )
}

function Corkboard() {
  return (
    <group position={[1.0, 1.1, -0.82]}>
      <mesh raycast={noRaycast}>
        <boxGeometry args={[0.36, 0.26, 0.02]} />
        <Std color="#8a5a35" />
      </mesh>
      <mesh position={[0, 0, 0.012]} raycast={noRaycast}>
        <planeGeometry args={[0.33, 0.23]} />
        <Std color="#c89a62" roughness={1} />
      </mesh>
      {[[-0.09, 0.04, '#f4f1e8', 0.05], [0.07, 0.05, '#ffd9e2', -0.08], [0.0, -0.05, '#e3f4f6', 0.03]].map(([x, y, c, r], i) => (
        <group key={i} position={[x, y, 0.016]} rotation-z={r}>
          <mesh raycast={noRaycast}>
            <planeGeometry args={[0.1, 0.075]} />
            <Std color={c} />
          </mesh>
          <mesh position={[0, 0.03, 0.003]} raycast={noRaycast}>
            <sphereGeometry args={[0.009, 8, 6]} />
            <Std color="#c8402f" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function OfficeDetails({ moscow = false }) {
  const low = detectQualityTier() === 'low'
  return (
    <group>
      {!moscow && <Whiteboard />}
      <ExitSign />
      <FireExtinguisher />
      <Bins />
      <FilingCabinet />
      <CoatRack />
      <Baseboards />
      <CoffeeStation />
      <ArchiveBoxes />
      <MiniPlant />
      <Thermostat />
      {!moscow && <BadgeHook />}
      <Corkboard />
      {!low && <CeilingFixtures />}
    </group>
  )
}
