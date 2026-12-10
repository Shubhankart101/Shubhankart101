import { useEffect, useId, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useDesk } from './deskHooks.js'
import { arrivalFactor, blinkScale, breathe, gaitPose, keystroke } from './locomotion.js'
import { getEnvironmentProfile, resolveTimePeriod } from './secrets.js'
import { detectQualityTier, useSkylineFx } from './scenePrefs.js'
import { OfficeDetails } from './OfficeDetails.jsx'
import { crowdLook } from './crowdLooks.js'
import { ArticulatedPerson } from './Person.jsx'
import { paperFeed, screenPage } from './motion.js'
import { generateSkylineLayout, selectSkylineFlickerWindows, skylineBeacons } from './skyline.js'
import {
  BODY_RADIUS,
  CHAT_A_PATH,
  CHAT_B_PATH,
  CHAT_C_PATH,
  CHAT_D_PATH,
  CHAT_E_PATH,
  CHAT_F_PATH,
  LATE_ELENA_PATH,
  LATE_ENGINEER_PATH,
  NEIGHBOR_DESKS,
  PRINTER_POSITION,
  WALKER_ALEX_PATH,
  WALKER_JEN_PATH,
  WALKER_MARCUS_PATH,
  WALKER_MAYA_PATH,
  WALKER_NINA_PATH,
  WALKER_PRIYA_PATH,
  armReachScale,
  armRoom,
  isBlocked,
} from './officePaths.js'

// Background coworkers & exterior sky effects never steal raycasts from desk props.
const noRaycast = () => null
const FLOOR_Y = -0.95

// Where everyone in the aisle is right now, so walkers can step around each other.
const crowdPositions = new Map()
const PERSONAL_SPACE = BODY_RADIUS * 2.6

function wrapAngle(angle) {
  let a = angle
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

const CLOUD_CLUSTERS = [
  { x: -3.2, y: 1.96, z: -3.6, scale: 1.05, speedMult: 0.9, puffs: [[0, 0, 0.42, 0.16], [-0.28, -0.04, 0.28, 0.12], [0.28, -0.03, 0.3, 0.13]] },
  { x: -1.1, y: 1.76, z: -3.595, scale: 0.88, speedMult: 1.15, puffs: [[0, 0, 0.38, 0.14], [-0.24, -0.03, 0.24, 0.1], [0.24, -0.02, 0.25, 0.11]] },
  { x: 0.85, y: 2.02, z: -3.602, scale: 1.16, speedMult: 0.78, puffs: [[0, 0, 0.48, 0.17], [-0.32, -0.04, 0.32, 0.13], [0.34, -0.03, 0.34, 0.12]] },
  { x: 2.65, y: 1.70, z: -3.596, scale: 0.9, speedMult: 1.08, puffs: [[0, 0, 0.36, 0.14], [-0.22, -0.02, 0.24, 0.1], [0.22, -0.03, 0.24, 0.1]] },
  { x: 4.1, y: 1.94, z: -3.6, scale: 0.95, speedMult: 0.95, puffs: [[0, 0, 0.4, 0.15], [-0.25, -0.03, 0.26, 0.11], [0.25, -0.02, 0.28, 0.11]] },
  { x: -4.4, y: 1.62, z: -3.594, scale: 0.82, speedMult: 1.24, puffs: [[0, 0, 0.34, 0.13], [-0.2, -0.03, 0.22, 0.09], [0.22, -0.02, 0.23, 0.1]] },
]

// Red aviation beacons on the WTC, Empire State and Chrysler antennas (New York only).
const BEACONS = skylineBeacons(generateSkylineLayout())

const MAX_RAIN = 420
const MAX_SNOW = 260
const MAX_MOTES = 95
const TRAFFIC_COUNT = 36

function seededRand(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function createSkySimData() {
  const cloudX = CLOUD_CLUSTERS.map((c) => c.x)

  const randTraffic = seededRand(1992)
  const trafficData = {
    x: new Float32Array(TRAFFIC_COUNT),
    y: new Float32Array(TRAFFIC_COUNT),
    speed: new Float32Array(TRAFFIC_COUNT),
    dir: new Float32Array(TRAFFIC_COUNT),
    colors: [],
  }
  for (let i = 0; i < TRAFFIC_COUNT; i += 1) {
    const eastbound = i % 2 === 0
    trafficData.x[i] = (randTraffic() - 0.5) * 8.6
    trafficData.y[i] = eastbound ? 0.69 + randTraffic() * 0.04 : 0.75 + randTraffic() * 0.04
    trafficData.speed[i] = 0.55 + randTraffic() * 0.95
    trafficData.dir[i] = eastbound ? 1 : -1
    trafficData.colors.push(new THREE.Color(eastbound ? (randTraffic() > 0.35 ? '#fff1cc' : '#ffcf7a') : '#ff3d33'))
  }

  const randRain = seededRand(777)
  const rainData = {
    x: new Float32Array(MAX_RAIN),
    y: new Float32Array(MAX_RAIN),
    z: new Float32Array(MAX_RAIN),
    vy: new Float32Array(MAX_RAIN),
    len: new Float32Array(MAX_RAIN),
  }
  for (let i = 0; i < MAX_RAIN; i += 1) {
    rainData.x[i] = (randRain() - 0.5) * 8.2
    rainData.y[i] = 0.85 + randRain() * 1.85
    rainData.z[i] = i % 3 === 0 ? -2.85 + randRain() * 0.45 : -3.52 + randRain() * 0.12
    rainData.vy[i] = 3.8 + randRain() * 2.2
    rainData.len[i] = 0.09 + randRain() * 0.11
  }

  const randSnow = seededRand(333)
  const snowData = {
    x: new Float32Array(MAX_SNOW),
    y: new Float32Array(MAX_SNOW),
    z: new Float32Array(MAX_SNOW),
    vy: new Float32Array(MAX_SNOW),
    phase: new Float32Array(MAX_SNOW),
    size: new Float32Array(MAX_SNOW),
  }
  for (let i = 0; i < MAX_SNOW; i += 1) {
    snowData.x[i] = (randSnow() - 0.5) * 8.2
    snowData.y[i] = 0.85 + randSnow() * 1.85
    snowData.z[i] = i % 3 === 0 ? -2.85 + randSnow() * 0.45 : -3.52 + randSnow() * 0.12
    snowData.vy[i] = 0.30 + randSnow() * 0.38
    snowData.phase[i] = randSnow() * Math.PI * 2
    snowData.size[i] = 0.015 + randSnow() * 0.017
  }

  const randMotes = seededRand(515)
  const motesData = {
    x: new Float32Array(MAX_MOTES),
    y: new Float32Array(MAX_MOTES),
    z: new Float32Array(MAX_MOTES),
    phase: new Float32Array(MAX_MOTES),
    speed: new Float32Array(MAX_MOTES),
  }
  for (let i = 0; i < MAX_MOTES; i += 1) {
    motesData.x[i] = (randMotes() - 0.5) * 6.2
    motesData.y[i] = 0.1 + randMotes() * 2.2
    motesData.z[i] = -3.35 + randMotes() * 2.1
    motesData.phase[i] = randMotes() * Math.PI * 2
    motesData.speed[i] = 0.04 + randMotes() * 0.06
  }

  return { cloudX, trafficData, rainData, snowData, motesData, dummy: new THREE.Object3D() }
}

function AnimatedSkyWindow({ env, weather, lowFx: tierLow, moscow = false }) {
  const skylineFx = useSkylineFx()
  const lowFx = tierLow || !skylineFx
  const cloudRefs = useRef([])
  const beaconRefs = useRef([])
  const trafficRef = useRef()
  const flickerRef = useRef()
  const rainRef = useRef()
  const snowRef = useRef()
  const motesRef = useRef()
  const wetGlassRef = useRef()
  const lightningRef = useRef()
  const celestGlowRef = useRef()
  const simRef = useRef(null)

  const starPositions = useMemo(() => {
    const rand = seededRand(404)
    const arr = new Float32Array(72 * 3)
    for (let i = 0; i < 72; i += 1) {
      arr[i * 3] = (rand() - 0.5) * 8.4
      arr[i * 3 + 1] = 1.45 + rand() * 1.2
      arr[i * 3 + 2] = -3.618
    }
    return arr
  }, [])

  const stormState = useRef({ nextFlash: 5.5, timer: 0, flash: 0 })
  const flickerWindows = useMemo(() => selectSkylineFlickerWindows(generateSkylineLayout(), 12), [])
  const flickerColor = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock }, rawDelta) => {
    if (!simRef.current) simRef.current = createSkySimData()
    const { cloudX, trafficData, rainData, snowData, motesData, dummy } = simRef.current
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime

    // Drift parallax clouds
    for (let i = 0; i < CLOUD_CLUSTERS.length; i += 1) {
      const cluster = CLOUD_CLUSTERS[i]
      const node = cloudRefs.current[i]
      if (!node) continue
      cloudX[i] += env.clouds.speed * cluster.speedMult * delta
      if (cloudX[i] > 5.3) cloudX[i] = -5.3
      node.position.x = cloudX[i]
      node.position.y = cluster.y + Math.sin(t * 0.3 + i) * 0.015
    }

    // Pulse celestial halo subtly
    if (celestGlowRef.current) {
      celestGlowRef.current.scale.setScalar(1 + Math.sin(t * 0.9) * 0.05)
    }

    // Aircraft warning beacons on skyscrapers
    for (let i = 0; i < BEACONS.length; i += 1) {
      const mat = beaconRefs.current[i]
      if (!mat) continue
      const pulse = Math.pow(Math.max(0, Math.sin(t * 2.2 + BEACONS[i][3])), 4)
      mat.opacity = env.skyline.beaconIntensity * (0.2 + 0.8 * pulse)
    }

    // A few occupied windows softly flicker after dark; their positions share the seeded facade layout.
    if (flickerRef.current) {
      const flickerOn = !lowFx && !moscow && env.skyline.windowGlowRatio > 0.5
      flickerRef.current.visible = flickerOn
      flickerRef.current.count = flickerWindows.length
      if (!flickerRef.current.userData.positioned) {
        for (let i = 0; i < flickerWindows.length; i += 1) {
          const light = flickerWindows[i]
          const z = [-3.685, -3.66, -3.635][light.layer] + 0.003
          dummy.position.set((light.x - 0.5) * 9, 3.02 - light.y * 2.6, z)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(0.026, 0.021, 1)
          dummy.updateMatrix()
          flickerRef.current.setMatrixAt(i, dummy.matrix)
        }
        flickerRef.current.instanceMatrix.needsUpdate = true
        flickerRef.current.userData.positioned = true
      }
      if (flickerOn) {
        for (let i = 0; i < flickerWindows.length; i += 1) {
          const pulse = 0.38 + Math.pow(Math.max(0, Math.sin(t * (2.1 + (i % 4) * 0.37) + i * 8.3)), 5) * 0.62
          const tint = flickerWindows[i].cool ? '#c9e6ff' : '#ffe0a6'
          flickerColor.set(tint).multiplyScalar(pulse)
          flickerRef.current.setColorAt(i, flickerColor)
        }
        if (flickerRef.current.instanceColor) flickerRef.current.instanceColor.needsUpdate = true
      }
    }

    // Streaming avenue headlights & taillights
    if (trafficRef.current) {
      const activeTraffic = env.skyline.trafficOpacity > 0.05
      const trafficCount = lowFx ? 12 : TRAFFIC_COUNT
      trafficRef.current.count = trafficCount
      trafficRef.current.visible = activeTraffic
      if (activeTraffic) {
        if (!trafficRef.current.userData.colored) {
          for (let i = 0; i < trafficCount; i += 1) {
            trafficRef.current.setColorAt(i, trafficData.colors[i])
          }
          if (trafficRef.current.instanceColor) trafficRef.current.instanceColor.needsUpdate = true
          trafficRef.current.userData.colored = true
        }
        for (let i = 0; i < trafficCount; i += 1) {
          trafficData.x[i] += trafficData.dir[i] * trafficData.speed[i] * delta
          if (trafficData.x[i] > 4.45) trafficData.x[i] = -4.45
          if (trafficData.x[i] < -4.45) trafficData.x[i] = 4.45
          dummy.position.set(trafficData.x[i], trafficData.y[i], -3.592)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(1.6, 0.65, 1)
          dummy.updateMatrix()
          trafficRef.current.setMatrixAt(i, dummy.matrix)
        }
        trafficRef.current.instanceMatrix.needsUpdate = true
      }
    }

    // 3D falling slanted rain streaks
    if (rainRef.current) {
      const rainCount = lowFx ? Math.floor(env.weatherFx.rainCount * 0.35) : env.weatherFx.rainCount
      rainRef.current.visible = rainCount > 0
      if (rainCount > 0) {
        rainRef.current.count = rainCount
        const tilt = env.weatherFx.windTilt
        for (let i = 0; i < rainCount; i += 1) {
          rainData.y[i] -= rainData.vy[i] * delta
          rainData.x[i] -= rainData.vy[i] * tilt * delta
          if (rainData.y[i] < 0.64) {
            rainData.y[i] = 2.74
            rainData.x[i] = ((rainData.x[i] + 4.4 + 8.8) % 8.8) - 4.4
          }
          dummy.position.set(rainData.x[i], rainData.y[i], rainData.z[i])
          dummy.rotation.set(0, 0, -tilt)
          dummy.scale.set(1, rainData.len[i] * 12, 1)
          dummy.updateMatrix()
          rainRef.current.setMatrixAt(i, dummy.matrix)
        }
        rainRef.current.instanceMatrix.needsUpdate = true
      }
    }

    // Wet window glass sheen pulse
    if (wetGlassRef.current) {
      const baseWet = env.weatherFx.wetSheenOpacity
      wetGlassRef.current.opacity = baseWet > 0 ? baseWet + Math.sin(t * 2.3) * 0.025 : 0
    }

    // Distant storm sheet lightning flash
    if (lightningRef.current) {
      const s = stormState.current
      if (weather === 'storm') {
        s.timer += delta
        if (s.timer >= s.nextFlash) {
          s.timer = 0
          s.nextFlash = 6.5 + ((Math.sin(t * 13.7) * 0.5 + 0.5) * 7)
          s.flash = 1
        }
        s.flash = Math.max(0, s.flash - delta * 2.8)
        const doubleStrike = s.flash > 0.45 && s.flash < 0.68 ? 0.85 : s.flash
        lightningRef.current.opacity = doubleStrike * 0.42
      } else {
        s.flash = 0
        lightningRef.current.opacity = 0
      }
    }

    // 3D drifting snow flakes
    if (snowRef.current) {
      const snowCount = lowFx ? Math.floor(env.weatherFx.snowCount * 0.4) : env.weatherFx.snowCount
      snowRef.current.visible = snowCount > 0
      if (snowCount > 0) {
        snowRef.current.count = snowCount
        for (let i = 0; i < snowCount; i += 1) {
          snowData.y[i] -= snowData.vy[i] * delta
          snowData.x[i] += (Math.sin(t * 1.4 + snowData.phase[i]) * 0.16 + env.weatherFx.windTilt * 0.4) * delta
          if (snowData.y[i] < 0.64) snowData.y[i] = 2.74
          if (snowData.x[i] > 4.4) snowData.x[i] = -4.4
          if (snowData.x[i] < -4.4) snowData.x[i] = 4.4
          dummy.position.set(snowData.x[i], snowData.y[i], snowData.z[i])
          dummy.rotation.set(0, 0, t * 0.8 + snowData.phase[i])
          dummy.scale.setScalar(snowData.size[i] * 70)
          dummy.updateMatrix()
          snowRef.current.setMatrixAt(i, dummy.matrix)
        }
        snowRef.current.instanceMatrix.needsUpdate = true
      }
    }

    // Floating warm dust motes in daylight / clear shifts
    if (motesRef.current) {
      const motesCount = lowFx ? 0 : env.weatherFx.motesCount
      motesRef.current.visible = motesCount > 0
      if (motesCount > 0) {
        motesRef.current.count = motesCount
        for (let i = 0; i < motesCount; i += 1) {
          motesData.y[i] += motesData.speed[i] * 0.35 * delta
          if (motesData.y[i] > 2.25) motesData.y[i] = 0.12
          const px = motesData.x[i] + Math.sin(t * 0.45 + motesData.phase[i]) * 0.08
          const pz = motesData.z[i] + Math.cos(t * 0.38 + motesData.phase[i]) * 0.06
          dummy.position.set(px, motesData.y[i], pz)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.setScalar(0.65 + 0.35 * Math.sin(t * 1.7 + motesData.phase[i]))
          dummy.updateMatrix()
          motesRef.current.setMatrixAt(i, dummy.matrix)
        }
        motesRef.current.instanceMatrix.needsUpdate = true
      }
    }
  })

  return (
    <group>
      {/* Distant lightning flash sheet */}
      <mesh position={[0, 1.72, -3.622]} raycast={noRaycast}>
        <planeGeometry args={[9, 2.6]} />
        <meshBasicMaterial ref={lightningRef} color="#dcebff" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Stars (clear dusk / night) */}
      {env.sky.starsOpacity > 0 && (
        <points raycast={noRaycast}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#eef5ff" size={0.028} transparent opacity={env.sky.starsOpacity} sizeAttenuation depthWrite={false} />
        </points>
      )}

      {/* Sun / Moon + halo */}
      <group position={env.sky.celestPos}>
        <mesh ref={celestGlowRef} raycast={noRaycast}>
          <circleGeometry args={[env.sky.celestSize * 2.1, 24]} />
          <meshBasicMaterial color={env.sky.sunOrMoonColor} transparent opacity={0.18 * env.sky.celestOpacity} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.001]} raycast={noRaycast}>
          <circleGeometry args={[env.sky.celestSize, 24]} />
          <meshBasicMaterial color={env.sky.sunOrMoonColor} transparent opacity={0.9 * env.sky.celestOpacity} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* 3D parallax drifting clouds */}
      {CLOUD_CLUSTERS.map((cluster, idx) => (
        <group
          key={idx}
          ref={(node) => { cloudRefs.current[idx] = node }}
          position={[cluster.x, cluster.y, cluster.z]}
          scale={cluster.scale}
        >
          {cluster.puffs.map(([px, py, rw, rh], puffIdx) => (
            <mesh key={puffIdx} position={[px, py, puffIdx * 0.0004]} scale={[rw, rh, 1]} raycast={noRaycast}>
              <circleGeometry args={[1, 16]} />
              <meshBasicMaterial color={env.clouds.tint} transparent opacity={env.clouds.opacity * (puffIdx === 0 ? 0.92 : 0.72)} depthWrite={false} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Skyscraper aircraft warning beacons */}
      {!moscow && BEACONS.map(([bx, by, bz], idx) => (
        <mesh key={idx} position={[bx, by, bz]} raycast={noRaycast}>
          <circleGeometry args={[0.022, 10]} />
          <meshBasicMaterial
            ref={(mat) => { beaconRefs.current[idx] = mat }}
            color="#ff3828"
            transparent
            opacity={env.skyline.beaconIntensity}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}

      <instancedMesh ref={flickerRef} args={[null, null, 12]} raycast={noRaycast} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* Streaming city avenue headlights / taillights */}
      <instancedMesh ref={trafficRef} args={[null, null, TRAFFIC_COUNT]} raycast={noRaycast} frustumCulled={false}>
        <planeGeometry args={[0.028, 0.014]} />
        <meshBasicMaterial transparent opacity={env.skyline.trafficOpacity} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* 3D slanted falling rain streaks */}
      <instancedMesh ref={rainRef} args={[null, null, MAX_RAIN]} raycast={noRaycast} frustumCulled={false}>
        <planeGeometry args={[0.011, 0.022]} />
        <meshBasicMaterial color="#cde7ff" transparent opacity={weather === 'storm' ? 0.72 : 0.58} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* 3D drifting snow flakes */}
      <instancedMesh ref={snowRef} args={[null, null, MAX_SNOW]} raycast={noRaycast} frustumCulled={false}>
        <planeGeometry args={[0.01, 0.01]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.94} depthWrite={false} toneMapped={false} />
      </instancedMesh>

      {/* Wet window glass sheen */}
      <mesh position={[0, 1.72, -3.582]} raycast={noRaycast}>
        <planeGeometry args={[9, 2.6]} />
        <meshBasicMaterial ref={wetGlassRef} color="#a4c2e6" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Interior floating warm dust motes */}
      <instancedMesh ref={motesRef} args={[null, null, MAX_MOTES]} raycast={noRaycast} frustumCulled={false}>
        <sphereGeometry args={[0.006, 6, 6]} />
        <meshBasicMaterial color="#fff3d6" transparent opacity={0.34} depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

const NEIGHBOR_PAGES = ['#3dd1d6', '#7fd66b', '#e0b252', '#8ea2ff'].map((hex) => new THREE.Color(hex))

function NeighborWorkstation({ active, x = -0.95, mirror = false, pageShift = 0 }) {
  const screenMatRef = useRef()
  useFrame(({ clock }) => {
    if (!screenMatRef.current) return
    const t = clock.elapsedTime
    const pulse = active ? 0.88 + Math.sin(t * 7.5 + pageShift) * 0.12 : 0.25
    const page = NEIGHBOR_PAGES[screenPage(t + pageShift * 3, NEIGHBOR_PAGES.length)]
    screenMatRef.current.color.setRGB(pulse * page.r, pulse * page.g, pulse * page.b)
  })
  return (
    <group position={[x, FLOOR_Y, -2.98]}>
      {/* Raised operations mezzanine deck + step */}
      <mesh position={[0, 0.21, 0.22]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.65, 0.42, 1.32]} />
        <meshStandardMaterial color="#373c47" roughness={0.92} />
      </mesh>
      {!mirror && (
        <mesh position={[0.92, 0.105, 0.25]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[0.24, 0.21, 0.72]} />
          <meshStandardMaterial color="#454c59" roughness={0.88} />
        </mesh>
      )}
      <group position={[0, 0.42, 0]}>
        {/* Desk tabletop & frame */}
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow raycast={noRaycast}>
          <boxGeometry args={[1.38, 0.07, 0.72]} />
          <meshStandardMaterial color="#b8ac94" roughness={0.65} />
        </mesh>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.06, 1.1, 0.66]} />
            <meshStandardMaterial color="#3c4048" roughness={0.6} />
          </mesh>
        ))}
        {/* Elevated monitor riser + glowing CRT */}
        <mesh position={[0, 1.28, -0.18]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.56, 0.3, 0.36]} />
          <meshStandardMaterial color="#cfc4ac" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.61, -0.18]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.48, 0.38, 0.34]} />
          <meshStandardMaterial color="#d8ceb7" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.62, 0.0]} raycast={noRaycast}>
          <planeGeometry args={[0.38, 0.27]} />
          <meshBasicMaterial ref={screenMatRef} color="#3dd1d6" toneMapped={false} />
        </mesh>
        {/* Tall drafting stool */}
        <mesh position={[0, 0.44, 0.56]} raycast={noRaycast}>
          <cylinderGeometry args={[0.04, 0.05, 0.88, 12]} />
          <meshStandardMaterial color="#2a2d33" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.9, 0.56]} raycast={noRaycast}>
          <cylinderGeometry args={[0.24, 0.24, 0.07, 16]} />
          <meshStandardMaterial color="#252930" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.3, 0.78]} raycast={noRaycast}>
          <boxGeometry args={[0.4, 0.34, 0.06]} />
          <meshStandardMaterial color="#252930" roughness={0.8} />
        </mesh>
      </group>
    </group>
  )
}

function PrinterStation() {
  const ledRef = useRef()
  const paperRef = useRef()
  useFrame(({ clock }) => {
    if (paperRef.current) {
      const feed = paperFeed(clock.elapsedTime)
      paperRef.current.position.y = 1.43 + feed * 0.1
      paperRef.current.scale.y = 0.2 + feed * 0.8
      paperRef.current.visible = feed > 0.001
    }
    if (!ledRef.current) return
    ledRef.current.emissiveIntensity = Math.sin(clock.elapsedTime * 3.4) > 0.2 ? 2.4 : 0.3
  })
  return (
    <group position={[PRINTER_POSITION[0], FLOOR_Y, PRINTER_POSITION[1]]}>
      {/* Printer cabinet & laser copier */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[0.74, 1.04, 0.58]} />
        <meshStandardMaterial color="#8b877d" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.22, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.66, 0.36, 0.5]} />
        <meshStandardMaterial color="#dcd3be" roughness={0.5} />
      </mesh>
      <mesh position={[-0.08, 1.41, 0.14]} raycast={noRaycast}>
        <boxGeometry args={[0.28, 0.02, 0.22]} />
        <meshStandardMaterial color="#f5f3ec" roughness={0.8} />
      </mesh>
      <mesh ref={paperRef} position={[-0.08, 1.43, 0.14]} raycast={noRaycast} visible={false}>
        <boxGeometry args={[0.24, 0.1, 0.004]} />
        <meshStandardMaterial color="#fbfaf4" roughness={0.9} />
      </mesh>
      <mesh position={[0.24, 1.32, 0.255]} raycast={noRaycast}>
        <boxGeometry args={[0.03, 0.02, 0.01]} />
        <meshStandardMaterial ref={ledRef} color="#4fe36b" emissive="#4fe36b" emissiveIntensity={2} />
      </mesh>

      {/* Retro office watercooler */}
      <group position={[0.62, 0, -0.05]}>
        <mesh position={[0, 0.54, 0]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.38, 1.08, 0.38]} />
          <meshStandardMaterial color="#e5dfd0" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.32, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.15, 0.16, 0.48, 16]} />
          <meshStandardMaterial color="#70b8e8" transparent opacity={0.78} roughness={0.2} />
        </mesh>
      </group>
    </group>
  )
}

function OfficePlant() {
  return (
    <group position={[-2.58, FLOOR_Y, -3.22]}>
      <mesh position={[0, 0.26, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.24, 0.18, 0.52, 16]} />
        <meshStandardMaterial color="#a65236" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.92, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.04, 0.05, 0.92, 10]} />
        <meshStandardMaterial color="#5c422c" roughness={0.9} />
      </mesh>
      {[
        [0, 1.48, 0, 0.34],
        [-0.2, 1.28, 0.12, 0.25],
        [0.22, 1.32, -0.1, 0.24],
        [0.08, 1.66, 0.08, 0.22],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow raycast={noRaycast}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#3a6e42' : '#4a8552'} flatShading roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}

function CorridorWalker({
  waypoints,
  speed = 0.85,
  startOffset = 0,
  look: baseLook,
  incidentActive = false,
  chat = false,
  chatPhase = 0,
}) {
  // Colleagues in conversation keep their hands free to gesture.
  const look = useMemo(() => (chat ? { ...baseLook, propType: null } : baseLook), [baseLook, chat])
  const propType = { coffee: 'mug', tea: 'mug', folder: 'clipboard', newspaper: 'clipboard' }[look.propType] ?? look.propType ?? null
  const rootRef = useRef()
  const torsoRef = useRef()
  const headRef = useRef()
  const leftArmRef = useRef()
  const rightArmRef = useRef()
  const leftForearmRef = useRef()
  const rightForearmRef = useRef()
  const leftLegRef = useRef()
  const rightLegRef = useRef()
  const leftShinRef = useRef()
  const rightShinRef = useRef()
  const eyesRef = useRef()
  const crowdId = useId()

  const nav = useRef({
    index: startOffset % waypoints.length,
    x: waypoints[startOffset % waypoints.length].x,
    z: waypoints[startOffset % waypoints.length].z,
    yaw: waypoints[startOffset % waypoints.length].lookYaw ?? 0,
    pauseLeft: 0.8,
    stridePhase: 0,
    speedNow: 0,
    blend: 0,
    yawRate: 0,
  })

  useEffect(() => {
    crowdPositions.set(crowdId, nav.current)
    return () => crowdPositions.delete(crowdId)
  }, [crowdId])

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime
    const s = nav.current
    const root = rootRef.current
    if (!root) return

    const currentWp = waypoints[s.index]
    const nextIdx = (s.index + 1) % waypoints.length
    const targetWp = waypoints[nextIdx]
    const prevYaw = s.yaw

    let walking = false
    let targetSpeed = 0
    if (s.pauseLeft > 0) {
      s.pauseLeft -= delta
      const lookYaw = currentWp.lookYaw ?? s.yaw
      s.yaw += wrapAngle(lookYaw - s.yaw) * Math.min(1, delta * 3.5)
    } else {
      const dx = targetWp.x - s.x
      const dz = targetWp.z - s.z
      const dist = Math.hypot(dx, dz)
      const cruise = speed * (incidentActive ? 1.28 : 1)
      const targetYaw = Math.atan2(dx, dz)
      // Walk slower while still turning toward the next waypoint, and brake on arrival.
      const turnLeft = Math.abs(wrapAngle(targetYaw - s.yaw))
      targetSpeed = cruise * arrivalFactor(dist) * (turnLeft > 0.9 ? 0.45 : 1)
      s.speedNow = THREE.MathUtils.damp(s.speedNow, targetSpeed, 4.5, delta)
      const step = Math.max(0.05, s.speedNow) * delta
      if (dist <= step + 0.02) {
        s.x = targetWp.x
        s.z = targetWp.z
        s.index = nextIdx
        s.pauseLeft = targetWp.pauseSec ?? 2.2
        s.speedNow = 0
      } else {
        walking = true
        const hx = dx / dist
        const hz = dz / dist
        let mx = hx * step
        let mz = hz * step
        // Step around anyone standing or walking in the way instead of passing through them.
        let sideX = 0
        let sideZ = 0
        let brake = 1
        crowdPositions.forEach((other, key) => {
          if (key === crowdId) return
          const rx = other.x - s.x
          const rz = other.z - s.z
          const d = Math.hypot(rx, rz)
          if (d >= PERSONAL_SPACE || d < 1e-4) return
          const ahead = (rx * hx + rz * hz) / d
          if (ahead < -0.2) return
          const push = (PERSONAL_SPACE - d) / PERSONAL_SPACE
          const lateral = rx * hz - rz * hx
          const away = lateral > 0 ? -1 : 1
          sideX += hz * away * push - (rx / d) * push * 0.5
          sideZ += -hx * away * push - (rz / d) * push * 0.5
          if (ahead > 0.75 && d < BODY_RADIUS * 2.2) brake = Math.min(brake, 0.35)
        })
        if (sideX || sideZ) {
          const sx = s.x + mx * brake + sideX * step * 1.8
          const sz = s.z + mz * brake + sideZ * step * 1.8
          if (!isBlocked(sx, sz, BODY_RADIUS * 0.85)) {
            mx = sx - s.x
            mz = sz - s.z
          }
        }
        s.x += mx
        s.z += mz
        s.yaw += wrapAngle(Math.atan2(mx, mz) - s.yaw) * Math.min(1, delta * 5)
        s.stridePhase += delta * (Math.max(0.2, s.speedNow) * 6.4)
      }
    }
    if (!walking) s.speedNow = 0
    s.blend = THREE.MathUtils.damp(s.blend, walking ? 1 : 0, 7, delta)
    s.yawRate = THREE.MathUtils.damp(s.yawRate, wrapAngle(s.yaw - prevYaw) / Math.max(delta, 0.001), 6, delta)

    const gait = gaitPose(s.stridePhase, s.blend)
    root.position.set(s.x, FLOOR_Y + gait.bob + (1 - s.blend) * breathe(t, startOffset) * 0.003, s.z)
    root.rotation.y = s.yaw + gait.sway
    const damp = THREE.MathUtils.damp
    const set = (ref, axis, goal, k = 14) => {
      if (ref.current) ref.current.rotation[axis] = damp(ref.current.rotation[axis], goal, k, delta)
    }

    set(leftLegRef, 'x', gait.hipL)
    set(rightLegRef, 'x', gait.hipR)
    set(leftShinRef, 'x', gait.kneeL)
    set(rightShinRef, 'x', gait.kneeR)
    set(torsoRef, 'x', 0.05 * s.blend, 8)
    set(torsoRef, 'y', gait.twist, 10)
    // Lean into corners like a real person.
    set(torsoRef, 'z', gait.roll - THREE.MathUtils.clamp(s.yawRate, -2, 2) * 0.05 * s.blend, 8)
    // Conversation: whoever is speaking gestures with both hands, the listener nods now and then.
    const talking = !walking && chat && currentWp.action === 'chat'
    const speaking = talking && Math.sin(t * 0.42 + chatPhase) > -0.15
    let lArmGoal = gait.armL

    // Right arm carries prop gesture during pauses or swings during stride
    let rArmGoal = gait.armR
    let rForearmGoal = gait.elbowR
    let lForearmGoal = gait.elbowL - 0.06 * (1 - s.blend)
    if (talking) {
      if (speaking) {
        rArmGoal = -0.55 + Math.sin(t * 3.1 + chatPhase) * 0.28
        rForearmGoal = -1.0 + Math.sin(t * 4.3 + 1.2) * 0.32
        lArmGoal = -0.4 + Math.sin(t * 2.6 + 0.7) * 0.22
        lForearmGoal = -0.85 + Math.sin(t * 3.7) * 0.26
      } else {
        rArmGoal = 0.05
        rForearmGoal = -0.2
        lArmGoal = 0.02
        lForearmGoal = -0.18
      }
    } else if (!walking && propType === 'mug') {
      const sip = Math.max(0, Math.sin(t * 1.4)) > 0.35
      rArmGoal = sip ? -0.68 : -0.35
      rForearmGoal = sip ? -1.15 : -0.82
    } else if (!walking && propType === 'clipboard') {
      rArmGoal = -0.42
      rForearmGoal = -0.95
    } else if (!walking && currentWp.action === 'printer') {
      rArmGoal = -0.55
      rForearmGoal = -0.55
    } else if (propType === 'phone') {
      rArmGoal = -0.92
      rForearmGoal = -1.42
    }
    // Never let a raised hand, gesture or prop reach through a cubicle board in front of this person.
    const bodyYaw = root.rotation.y
    const roomL = armRoom(s.x, s.z, bodyYaw, -1)
    const roomR = armRoom(s.x, s.z, bodyYaw, 1)
    const kL = armReachScale(roomL, lArmGoal, lForearmGoal)
    const kR = armReachScale(roomR, rArmGoal, rForearmGoal)
    set(leftArmRef, 'x', lArmGoal * kL, 12)
    set(leftForearmRef, 'x', lForearmGoal * kL, 10)
    set(rightArmRef, 'x', rArmGoal * kR, 8)
    set(rightForearmRef, 'x', rForearmGoal * kR, 8)
    // Damping lags behind turns, so clamp the pose actually on screen too.
    ;[[leftArmRef, leftForearmRef, roomL], [rightArmRef, rightForearmRef, roomR]].forEach(([armRef, foreRef, room]) => {
      if (!armRef.current || !foreRef.current) return
      const k = armReachScale(room, armRef.current.rotation.x, foreRef.current.rotation.x)
      if (k < 1) {
        armRef.current.rotation.x *= k
        foreRef.current.rotation.x *= k
      }
    })

    if (headRef.current) {
      // Look where you are going while walking; glance around when standing.
      const lookAhead = THREE.MathUtils.clamp(-s.yawRate * 0.18, -0.35, 0.35)
      const glance = walking ? lookAhead + Math.sin(t * 1.3) * 0.05 : talking ? Math.sin(t * 0.7 + chatPhase) * 0.1 : Math.sin(t * 0.95 + startOffset) * 0.26
      const nod = talking
        ? (speaking ? Math.sin(t * 2.4) * 0.05 : 0.04 + Math.max(0, Math.sin(t * 1.6)) * 0.14)
        : !walking && propType === 'clipboard' ? 0.22 : !walking && propType === 'phone' ? Math.sin(t * 2.2) * 0.08 : -gait.bob * 0.6
      set(headRef, 'y', glance, 6)
      set(headRef, 'x', nod, 6)
      set(headRef, 'z', -gait.roll * 0.5, 6)
    }
    if (eyesRef.current) eyesRef.current.scale.y = blinkScale(t, startOffset + 1)
  })
  return (
    <ArticulatedPerson
      rootRef={rootRef}
      torsoRef={torsoRef}
      headRef={headRef}
      leftArmRef={leftArmRef}
      rightArmRef={rightArmRef}
      leftForearmRef={leftForearmRef}
      rightForearmRef={rightForearmRef}
      leftLegRef={leftLegRef}
      leftShinRef={leftShinRef}
      rightShinRef={rightShinRef}
      eyesRef={eyesRef}
      rightLegRef={rightLegRef}
      {...look}
      initialPosition={[waypoints[startOffset % waypoints.length].x, FLOOR_Y, waypoints[startOffset % waypoints.length].z]}
    />
  )
}

function DeskNeighbor({ look, x = -0.95, phase = 0 }) {
  const rootRef = useRef()
  const torsoRef = useRef()
  const headRef = useRef()
  const leftArmRef = useRef()
  const rightArmRef = useRef()
  const leftForearmRef = useRef()
  const rightForearmRef = useRef()
  const leftLegRef = useRef()
  const rightLegRef = useRef()
  const leftShinRef = useRef()
  const rightShinRef = useRef()
  const eyesRef = useRef()

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const t = clock.elapsedTime + phase
    const cycle = t % 9.0
    const isTyping = cycle < 4.8
    const isSipping = cycle >= 6.8 && cycle < 8.4
    const breath = breathe(t, 2)

    if (torsoRef.current) {
      // Lean into the keyboard while typing, ease back and breathe while idle.
      torsoRef.current.rotation.x = THREE.MathUtils.damp(torsoRef.current.rotation.x, (isTyping ? 0.1 : -0.04) + breath * 0.012, 5, delta)
      torsoRef.current.position.y = 1.18 + breath * 0.004
      torsoRef.current.rotation.z = Math.sin(t * 0.37) * 0.02
    }
    if (headRef.current) {
      const yaw = isTyping ? Math.sin(t * 1.9) * 0.1 : Math.sin(t * 0.85) * 0.34
      const pitch = isTyping ? 0.14 + Math.sin(t * 6.5) * 0.03 : isSipping ? -0.12 : 0.02
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, yaw, 6, delta)
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, pitch, 6, delta)
    }
    if (leftArmRef.current && leftForearmRef.current) {
      const tapL = isTyping ? keystroke(t, 21, 0.4) * 0.14 : 0
      leftArmRef.current.rotation.x = THREE.MathUtils.damp(leftArmRef.current.rotation.x, -0.52 + tapL * 0.5, 16, delta)
      leftForearmRef.current.rotation.x = THREE.MathUtils.damp(leftForearmRef.current.rotation.x, -0.82 + tapL, 16, delta)
    }
    if (rightArmRef.current && rightForearmRef.current) {
      const tapR = isTyping ? keystroke(t, 23, 1.9) * 0.14 : 0
      const goalArm = isSipping ? -0.85 : -0.52 + tapR * 0.5
      const goalFore = isSipping ? -1.35 : -0.82 + tapR
      rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, goalArm, 12, delta)
      rightForearmRef.current.rotation.x = THREE.MathUtils.damp(rightForearmRef.current.rotation.x, goalFore, 12, delta)
    }
    if (rootRef.current) {
      // Slow chair swivel plus a small weight shift.
      rootRef.current.rotation.y = Math.PI + 0.22 + Math.sin(t * 0.5) * 0.05 + Math.sin(t * 0.17) * 0.04
    }
    if (eyesRef.current) eyesRef.current.scale.y = blinkScale(t, 5)
  })
  return (
    <ArticulatedPerson
      rootRef={rootRef}
      torsoRef={torsoRef}
      headRef={headRef}
      leftArmRef={leftArmRef}
      rightArmRef={rightArmRef}
      leftForearmRef={leftForearmRef}
      rightForearmRef={rightForearmRef}
      leftLegRef={leftLegRef}
      leftShinRef={leftShinRef}
      rightShinRef={rightShinRef}
      eyesRef={eyesRef}
      rightLegRef={rightLegRef}
      {...look}
      seated
      initialPosition={[x, -0.81, -2.42]}
    />
  )
}

export function OfficeLife({ timePeriod: propTimePeriod, weather: propWeather, lampOn: propLampOn }) {
  const desk = useDesk()
  const timePeriod = resolveTimePeriod(propTimePeriod ?? desk?.timePeriod ?? 'auto')
  const weather = propWeather ?? desk?.weather ?? 'clear'
  const lampOn = propLampOn ?? desk?.lampOn ?? true
  const incidentActive = Boolean(desk?.incident?.active)
  const city = desk?.city === 'moscow' ? 'moscow' : 'nyc'
  const look = (id) => crowdLook(city, id)

  const env = useMemo(() => getEnvironmentProfile(timePeriod, weather), [timePeriod, weather])
  const lowFx = detectQualityTier() === 'low'
  const occupancy = env.crowd.occupancy

  const showNeighbor = occupancy >= 2
  const showLateEngineer = timePeriod === 'dusk' || timePeriod === 'night'
  // Day shift, busiest first. Low-end devices keep the original three walkers.
  const walkers = [
    { id: 'alex', path: WALKER_ALEX_PATH, speed: 0.86, min: 3 },
    { id: 'maya', path: WALKER_MAYA_PATH, speed: 0.78, min: 3 },
    { id: 'priya', path: WALKER_PRIYA_PATH, speed: 0.82, min: 4 },
    { id: 'marcus', path: WALKER_MARCUS_PATH, speed: 0.9, min: 3, extra: true },
    { id: 'jen', path: WALKER_JEN_PATH, speed: 0.76, min: 4, extra: true },
    { id: 'diego', path: CHAT_A_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: 0 },
    { id: 'kenji', path: CHAT_B_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: Math.PI },
    { id: 'sofia', path: CHAT_C_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: 1.1 },
    { id: 'omar', path: CHAT_D_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: 1.1 + Math.PI },
    { id: 'lena', path: CHAT_E_PATH, speed: 0.3, min: 4, extra: true, chat: true, phase: 2.3 },
    { id: 'ravi', path: CHAT_F_PATH, speed: 0.3, min: 4, extra: true, chat: true, phase: 2.3 + Math.PI },
    { id: 'nina', path: WALKER_NINA_PATH, speed: 0.8, min: 4, extra: true },
  ].filter((w) => occupancy >= w.min && !(lowFx && w.extra))

  return (
    <group>
      <AnimatedSkyWindow env={env} weather={weather} lowFx={lowFx} moscow={city === 'moscow'} />
      <NeighborWorkstation active={showNeighbor || !lampOn} x={NEIGHBOR_DESKS[0]} />
      {!lowFx && <NeighborWorkstation active={occupancy >= 3 || !lampOn} x={NEIGHBOR_DESKS[1]} mirror pageShift={1.7} />}
      <PrinterStation />
      <OfficePlant />
      <OfficeDetails moscow={city === 'moscow'} />
      {showNeighbor && <DeskNeighbor key={`neighbor-${city}`} look={look('neighbor')} x={NEIGHBOR_DESKS[0]} />}
      {occupancy >= 3 && !lowFx && <DeskNeighbor key={`neighbor2-${city}`} look={look('neighbor2')} x={NEIGHBOR_DESKS[1]} phase={4.2} />}

      {walkers.map((w, index) => (
        <CorridorWalker
          key={`${w.id}-${city}`}
          waypoints={w.path}
          speed={w.speed}
          startOffset={index % w.path.length}
          look={look(w.id)}
          incidentActive={incidentActive}
          chat={w.chat}
          chatPhase={w.phase}
        />
      ))}

      {showLateEngineer && (
        <>
          <CorridorWalker
            key={`late-engineer-${city}`}
            waypoints={LATE_ENGINEER_PATH}
            speed={timePeriod === 'night' ? 0.54 : 0.68}
            startOffset={0}
            look={look('lateEngineer')}
            incidentActive={incidentActive}
          />
          <CorridorWalker
            key={`late-elena-${city}`}
            waypoints={LATE_ELENA_PATH}
            speed={timePeriod === 'night' ? 0.52 : 0.64}
            startOffset={1}
            look={look('lateElena')}
            incidentActive={incidentActive}
          />
        </>
      )}
    </group>
  )
}
