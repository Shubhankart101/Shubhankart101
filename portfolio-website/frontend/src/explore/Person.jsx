import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const noRaycast = () => null
const FLOOR_Y = -0.95

const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)))

// f < 1 darkens toward black, f > 1 lightens toward white.
function shadeHex(hex, f) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (f <= 1 ? v * f : v + (255 - v) * (f - 1)))
  return `rgb(${clamp255(ch[0])},${clamp255(ch[1])},${clamp255(ch[2])})`
}

function alpha(hex, a) {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

const boxGeometries = new Map()
function roundedGeometry(w, h, d, r) {
  const key = `${w}|${h}|${d}|${r}`
  let geo = boxGeometries.get(key)
  if (!geo) {
    geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
    boxGeometries.set(key, geo)
  }
  return geo
}

function RBox({ size, radius = 0.02, color, roughness = 0.75, metalness = 0, cast = false, ...rest }) {
  return (
    <mesh geometry={roundedGeometry(size[0], size[1], size[2], radius)} castShadow={cast} raycast={noRaycast} {...rest}>
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  )
}

const faceTextures = new Map()
// A painted face (brows, cheeks, nose, mouth, moustache or beard) laid over the head's front.
function faceTexture(skin, hair, feminine, facialHair) {
  const key = `${skin}|${hair}|${feminine}|${facialHair}`
  const cached = faceTextures.get(key)
  if (cached) return cached
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const sx = size / 0.26
  const sy = size / 0.3
  const px = (x) => (x / 0.26 + 0.5) * size
  const py = (y) => (0.5 - y / 0.3) * size

  ctx.clearRect(0, 0, size, size)
  for (const side of [-1, 1]) {
    const cx = px(side * 0.083)
    const cy = py(-0.045)
    const blush = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30)
    blush.addColorStop(0, feminine ? 'rgba(206,104,104,0.3)' : 'rgba(196,96,86,0.2)')
    blush.addColorStop(1, 'rgba(196,96,86,0)')
    ctx.fillStyle = blush
    ctx.fillRect(cx - 32, cy - 32, 64, 64)
    ctx.fillStyle = alpha('#3a2218', 0.16)
    ctx.beginPath()
    ctx.ellipse(px(side * 0.065), py(0.02), 0.043 * sx, 0.027 * sy, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.lineCap = 'round'
  ctx.strokeStyle = shadeHex(hair, 0.85)
  ctx.lineWidth = feminine ? 4 : 7
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(px(side * 0.036), py(0.067))
    ctx.quadraticCurveTo(px(side * 0.068), py(0.083), px(side * 0.096), py(0.064))
    ctx.stroke()
  }

  ctx.strokeStyle = alpha(shadeHex(skin, 0.62), 0.45)
  ctx.lineWidth = 3
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(px(side * 0.014), py(0.035))
    ctx.quadraticCurveTo(px(side * 0.024), py(-0.01), px(side * 0.027), py(-0.046))
    ctx.stroke()
  }
  ctx.fillStyle = alpha(shadeHex(skin, 0.4), 0.6)
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(px(side * 0.012), py(-0.056), 0.007 * sx, 0.005 * sy, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  if (facialHair === 'beard') {
    ctx.fillStyle = alpha(hair, 0.94)
    ctx.beginPath()
    ctx.moveTo(px(-0.13), py(-0.03))
    ctx.quadraticCurveTo(px(-0.14), py(-0.17), px(0), py(-0.172))
    ctx.quadraticCurveTo(px(0.14), py(-0.17), px(0.13), py(-0.03))
    ctx.lineTo(px(0.09), py(-0.062))
    ctx.quadraticCurveTo(px(0), py(-0.045), px(-0.09), py(-0.062))
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = alpha(shadeHex(hair, 1.5), 0.25)
    for (let i = 0; i < 90; i += 1) {
      ctx.fillRect(px(-0.12 + ((i * 37) % 100) * 0.0024), py(-0.15 + ((i * 53) % 100) * 0.001), 1.6, 1.6)
    }
  }
  if (facialHair) {
    ctx.fillStyle = alpha(shadeHex(hair, 0.92), 0.95)
    ctx.beginPath()
    ctx.moveTo(px(-0.058), py(-0.07))
    ctx.quadraticCurveTo(px(0), py(-0.058), px(0.058), py(-0.07))
    ctx.quadraticCurveTo(px(0.07), py(-0.09), px(0.045), py(-0.092))
    ctx.quadraticCurveTo(px(0), py(-0.082), px(-0.045), py(-0.092))
    ctx.quadraticCurveTo(px(-0.07), py(-0.09), px(-0.058), py(-0.07))
    ctx.fill()
  }

  const mouthY = facialHair === 'beard' ? -0.108 : -0.1
  if (feminine) {
    ctx.fillStyle = 'rgba(176,72,84,0.88)'
    ctx.beginPath()
    ctx.moveTo(px(-0.037), py(mouthY))
    ctx.quadraticCurveTo(px(-0.012), py(mouthY + 0.014), px(0), py(mouthY + 0.008))
    ctx.quadraticCurveTo(px(0.012), py(mouthY + 0.014), px(0.037), py(mouthY))
    ctx.quadraticCurveTo(px(0), py(mouthY - 0.022), px(-0.037), py(mouthY))
    ctx.fill()
  } else {
    ctx.strokeStyle = facialHair ? 'rgba(70,28,26,0.9)' : alpha(shadeHex(skin, 0.48), 0.95)
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(px(-0.036), py(mouthY))
    ctx.quadraticCurveTo(px(0), py(mouthY - 0.008), px(0.036), py(mouthY))
    ctx.stroke()
    ctx.fillStyle = alpha(facialHair ? '#5a2a26' : shadeHex(skin, 0.8), facialHair ? 0.55 : 0.35)
    ctx.beginPath()
    ctx.ellipse(px(0), py(mouthY - 0.013), 0.026 * sx, 0.006 * sy, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  faceTextures.set(key, texture)
  return texture
}

function Hat({ hat, hatColor }) {
  if (hat === 'cap') {
    return (
      <group>
        <mesh position={[0, 0.115, 0]} scale={[1, 0.82, 1.03]} raycast={noRaycast}>
          <sphereGeometry args={[0.172, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color={hatColor} roughness={0.85} />
        </mesh>
        <RBox size={[0.25, 0.014, 0.15]} radius={0.007} position={[0, 0.1, 0.2]} rotation-x={0.12} color={shadeHex(hatColor, 0.85)} roughness={0.7} />
        <mesh position={[0, 0.262, 0]} raycast={noRaycast}>
          <sphereGeometry args={[0.014, 8, 6]} />
          <meshStandardMaterial color={shadeHex(hatColor, 0.8)} roughness={0.7} />
        </mesh>
      </group>
    )
  }
  if (hat === 'beanie') {
    return (
      <group>
        <mesh position={[0, 0.1, 0]} scale={[1, 0.95, 1.02]} raycast={noRaycast}>
          <sphereGeometry args={[0.178, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color={hatColor} roughness={1} />
        </mesh>
        <mesh position={[0, 0.1, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.184, 0.184, 0.06, 16]} />
          <meshStandardMaterial color={shadeHex(hatColor, 0.88)} roughness={1} />
        </mesh>
        <mesh position={[0, 0.275, 0]} raycast={noRaycast}>
          <sphereGeometry args={[0.032, 8, 6]} />
          <meshStandardMaterial color={shadeHex(hatColor, 1.2)} roughness={1} />
        </mesh>
      </group>
    )
  }
  if (hat === 'ushanka') {
    return (
      <group>
        <mesh position={[0, 0.17, 0]} scale={[1, 0.78, 1.02]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.205, 16, 12]} />
          <meshStandardMaterial color={hatColor} roughness={1} />
        </mesh>
        {[-1, 1].map((side) => (
          <RBox key={side} size={[0.06, 0.24, 0.26]} radius={0.028} position={[side * 0.178, 0.04, 0]} rotation-z={side * 0.12} color={shadeHex(hatColor, 0.9)} roughness={1} />
        ))}
        <RBox size={[0.3, 0.045, 0.05]} radius={0.02} position={[0, 0.115, 0.17]} color={shadeHex(hatColor, 1.12)} roughness={1} />
        <mesh position={[0, 0.2, 0.2]} raycast={noRaycast}>
          <cylinderGeometry args={[0.022, 0.022, 0.008, 5]} />
          <meshStandardMaterial color="#d8b24a" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
    )
  }
  if (hat === 'fedora') {
    return (
      <group>
        <mesh position={[0, 0.125, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.245, 0.245, 0.012, 22]} />
          <meshStandardMaterial color={hatColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.2, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.12, 0.158, 0.15, 16]} />
          <meshStandardMaterial color={hatColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.147, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.16, 0.16, 0.034, 16]} />
          <meshStandardMaterial color={shadeHex(hatColor, 0.55)} roughness={0.55} />
        </mesh>
      </group>
    )
  }
  return null
}

function Hair({ hairStyle, hairColor, hat }) {
  const mat = <meshStandardMaterial color={hairColor} roughness={0.78} />
  return (
    <group>
      {!hat && <RBox size={[0.31, 0.12, 0.31]} radius={0.05} position={[0, 0.145, -0.02]} color={hairColor} roughness={0.78} />}
      <RBox size={[0.3, 0.2, 0.085]} radius={0.04} position={[0, hat ? 0.02 : 0.06, -0.125]} color={hairColor} roughness={0.78} />
      {!hat && <RBox size={[0.29, 0.04, 0.05]} radius={0.018} position={[0.01, 0.112, 0.145]} rotation-z={-0.04} color={shadeHex(hairColor, 1.12)} roughness={0.7} />}
      {!hat && [-1, 1].map((side) => (
        <RBox key={side} size={[0.026, 0.1, 0.1]} radius={0.012} position={[side * 0.153, 0.065, 0.015]} color={hairColor} roughness={0.8} />
      ))}
      {hairStyle === 'ponytail' && (
        <group>
          {[-1, 1].map((side) => (
            <RBox key={side} size={[0.04, 0.24, 0.18]} radius={0.018} position={[side * 0.145, -0.02, -0.05]} color={hairColor} roughness={0.8} />
          ))}
          <mesh position={[0, 0.06, -0.185]} raycast={noRaycast}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshStandardMaterial color="#c8402f" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.12, -0.2]} rotation-x={0.22} scale={[1, 1, 0.75]} castShadow raycast={noRaycast}>
            <capsuleGeometry args={[0.052, 0.3, 4, 10]} />
            {mat}
          </mesh>
        </group>
      )}
      {hairStyle === 'bob' && (
        <group>
          {[-1, 1].map((side) => (
            <RBox key={side} size={[0.048, 0.32, 0.25]} radius={0.022} position={[side * 0.15, -0.05, -0.02]} color={hairColor} roughness={0.8} />
          ))}
          <RBox size={[0.33, 0.3, 0.085]} radius={0.04} position={[0, -0.08, -0.14]} color={hairColor} roughness={0.8} />
        </group>
      )}
      {hairStyle === 'bun' && (
        <group>
          {[-1, 1].map((side) => (
            <RBox key={side} size={[0.04, 0.18, 0.18]} radius={0.018} position={[side * 0.14, 0.01, -0.04]} color={hairColor} roughness={0.8} />
          ))}
          <mesh position={[0, 0.17, -0.19]} castShadow raycast={noRaycast}>
            <sphereGeometry args={[0.096, 14, 12]} />
            {mat}
          </mesh>
        </group>
      )}
    </group>
  )
}

export function ArticulatedPerson({
  rootRef,
  torsoRef,
  headRef,
  leftArmRef,
  rightArmRef,
  leftForearmRef,
  rightForearmRef,
  leftLegRef,
  rightLegRef,
  leftShinRef,
  rightShinRef,
  eyesRef,
  shirtColor,
  pantsColor,
  skinColor = '#d9a47e',
  hairColor = '#2b211a',
  hairStyle = 'short', // 'short' | 'ponytail' | 'bob' | 'bun'
  silhouette = 'standard', // 'standard' | 'feminine'
  skirt = false,
  glasses = false,
  headset = false,
  propType = null, // 'mug' | 'coffee' | 'tea' | 'clipboard' | 'folder' | 'newspaper' | 'phone'
  jacketColor = null,
  tieColor = null,
  hood = false,
  hat = null, // 'cap' | 'beanie' | 'ushanka' | 'fedora'
  hatColor = '#333',
  facialHair = null, // 'mustache' | 'beard'
  shoeColor = '#1f1e1c',
  badgeColor = null,
  initialPosition = [0, FLOOR_Y, -2],
  seated = false,
}) {
  const isFem = silhouette === 'feminine'
  const topR = isFem ? 0.195 : 0.228
  const botR = topR * 0.84
  const depthScale = (isFem ? 0.22 : 0.25) / (topR * 2)
  const torsoDepth = isFem ? 0.22 : 0.25
  const shoulderX = isFem ? 0.262 : 0.298
  const outer = jacketColor || shirtColor
  const longSleeve = Boolean(jacketColor || hood)
  const armR = isFem ? 0.052 : 0.062
  const legColor = skirt ? skinColor : pantsColor
  const face = useMemo(() => faceTexture(skinColor, hairColor, isFem, facialHair), [skinColor, hairColor, isFem, facialHair])
  const lightHair = hairColor.replace('#', '').length === 6 && parseInt(hairColor.slice(1, 3), 16) > 150
  const eyeColor = lightHair ? '#4f7396' : '#2b1a10'
  // The torso is a tapered ellipse, so details sit on its front at the matching height.
  const frontZ = (y) => ((botR + (topR - botR) * (y / 0.92)) * depthScale) + 0.003

  return (
    <group ref={rootRef} name="person" position={initialPosition}>
      {[
        ['left', -0.115, leftLegRef, leftShinRef],
        ['right', 0.115, rightLegRef, rightShinRef],
      ].map(([side, x, legRef, shinRef]) => (
        <group key={side} ref={legRef} position={[x, 1.18, 0]}>
          {seated ? (
            <>
              {/* Thigh along the seat from the hip, shin down from the knee: nothing behind the chair. */}
              <mesh position={[0, -0.02, 0.21]} rotation-x={Math.PI / 2} castShadow raycast={noRaycast}>
                <capsuleGeometry args={[isFem ? 0.07 : 0.08, 0.3, 4, 10]} />
                <meshStandardMaterial color={legColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, -0.3, 0.44]} rotation-x={0.12} castShadow raycast={noRaycast}>
                <capsuleGeometry args={[isFem ? 0.055 : 0.064, 0.42, 4, 10]} />
                <meshStandardMaterial color={legColor} roughness={0.85} />
              </mesh>
              <RBox size={[0.135, 0.085, 0.25]} radius={0.04} position={[0, -0.56, 0.5]} color={shoeColor} roughness={0.55} />
            </>
          ) : (
            <>
              <mesh position={[0, -0.26, 0]} castShadow raycast={noRaycast}>
                <capsuleGeometry args={[isFem ? 0.07 : 0.08, 0.38, 4, 10]} />
                <meshStandardMaterial color={legColor} roughness={0.85} />
              </mesh>
              <group ref={shinRef} position={[0, -0.5, 0]}>
                <mesh castShadow raycast={noRaycast}>
                  <sphereGeometry args={[isFem ? 0.062 : 0.07, 10, 8]} />
                  <meshStandardMaterial color={legColor} roughness={0.85} />
                </mesh>
                <mesh position={[0, -0.26, 0]} castShadow raycast={noRaycast}>
                  <capsuleGeometry args={[isFem ? 0.055 : 0.064, 0.4, 4, 10]} />
                  <meshStandardMaterial color={legColor} roughness={0.85} />
                </mesh>
                <group position={[0, -0.57, 0.045]}>
                  <RBox size={[0.135, 0.085, 0.25]} radius={0.04} position={[0, 0.005, 0]} color={shoeColor} roughness={0.55} cast />
                  <RBox size={[0.14, 0.022, 0.26]} radius={0.01} position={[0, -0.04, 0.002]} color={shadeHex(shoeColor, shoeColor === '#ecebe6' ? 0.7 : 0.5)} roughness={0.9} />
                </group>
              </group>
            </>
          )}
        </group>
      ))}

      <group ref={torsoRef} position={[0, 1.18, 0]}>
        <mesh position={[0, 0.46, 0]} scale={[1, 1, depthScale]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[topR, botR, 0.92, 22]} />
          <meshStandardMaterial color={outer} roughness={jacketColor ? 0.88 : 0.74} />
        </mesh>
        {!skirt && (
          <RBox size={[botR * 2 - 0.02, 0.15, torsoDepth * 0.78]} radius={0.06} position={[0, 0, 0]} color={pantsColor} roughness={0.85} />
        )}
        {!skirt && !jacketColor && (
          <>
            <mesh position={[0, 0.045, 0]} scale={[1, 1, depthScale]} raycast={noRaycast}>
              <cylinderGeometry args={[botR + 0.004, botR + 0.004, 0.034, 20]} />
              <meshStandardMaterial color="#1a1512" roughness={0.5} />
            </mesh>
            <RBox size={[0.04, 0.03, 0.01]} radius={0.005} position={[0, 0.045, frontZ(0.045) + 0.002]} color="#c9b78a" metalness={0.8} roughness={0.3} />
          </>
        )}
        {jacketColor && (
          <>
            <RBox size={[0.115, 0.5, 0.01]} radius={0.004} position={[0, 0.63, frontZ(0.63) + 0.001]} color={shirtColor} roughness={0.6} />
            {[-1, 1].map((side) => (
              <RBox key={side} size={[0.06, 0.36, 0.014]} radius={0.006} position={[side * 0.06, 0.64, frontZ(0.64) + 0.003]} rotation-z={side * 0.22} color={shadeHex(jacketColor, 0.82)} roughness={0.9} />
            ))}
            {[0.46, 0.3, 0.16].map((y) => (
              <mesh key={y} position={[0.0, y, frontZ(y) + 0.004]} raycast={noRaycast}>
                <sphereGeometry args={[0.014, 8, 6]} />
                <meshStandardMaterial color={shadeHex(jacketColor, 0.45)} roughness={0.35} metalness={0.3} />
              </mesh>
            ))}
            <RBox size={[0.07, 0.012, 0.012]} radius={0.004} position={[-0.115, 0.38, frontZ(0.38) + 0.004]} color={shadeHex(jacketColor, 0.8)} roughness={0.9} />
            <RBox size={[0.07, 0.012, 0.012]} radius={0.004} position={[0.115, 0.38, frontZ(0.38) + 0.004]} color={shadeHex(jacketColor, 0.8)} roughness={0.9} />
          </>
        )}
        {tieColor && (
          <>
            <RBox size={[0.048, 0.04, 0.016]} radius={0.01} position={[0, 0.82, frontZ(0.82) + 0.012]} color={tieColor} roughness={0.55} />
            <RBox size={[0.06, 0.4, 0.01]} radius={0.004} position={[0, 0.61, frontZ(0.61) + 0.012]} color={tieColor} roughness={0.55} />
            <RBox size={[0.062, 0.014, 0.012]} radius={0.004} position={[0, 0.5, frontZ(0.5) + 0.014]} color={shadeHex(tieColor, 1.4)} roughness={0.5} />
          </>
        )}
        {hood && (
          <>
            <mesh position={[0, 0.905, -0.005]} rotation-x={Math.PI / 2} scale={[1, 1.05, 1]} castShadow raycast={noRaycast}>
              <torusGeometry args={[0.115, 0.048, 8, 18]} />
              <meshStandardMaterial color={shirtColor} roughness={0.9} />
            </mesh>
            <RBox size={[0.27, 0.13, 0.02]} radius={0.03} position={[0, 0.17, frontZ(0.17) + 0.006]} color={shadeHex(shirtColor, 0.92)} roughness={0.9} />
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.04, 0.72, frontZ(0.72) + 0.008]} raycast={noRaycast}>
                <cylinderGeometry args={[0.006, 0.006, 0.22, 6]} />
                <meshStandardMaterial color="#e9e4d6" roughness={0.7} />
              </mesh>
            ))}
          </>
        )}
        {skirt && !seated && (
          <mesh position={[0, -0.18, 0]} castShadow raycast={noRaycast}>
            <cylinderGeometry args={[0.2, 0.26, 0.56, 18]} />
            <meshStandardMaterial color={pantsColor} roughness={0.82} />
          </mesh>
        )}
        {isFem && !jacketColor && (
          <RBox size={[0.13, 0.09, 0.012]} radius={0.01} position={[0, 0.84, frontZ(0.84) + 0.004]} color="#f5efe6" roughness={0.6} />
        )}
        {!jacketColor && !hood && !isFem && (
          <>
            {[-1, 1].map((side) => (
              <RBox key={side} size={[0.07, 0.035, 0.03]} radius={0.01} position={[side * 0.05, 0.9, frontZ(0.9) - 0.01]} rotation-z={side * -0.5} color={shadeHex(shirtColor, 1.12)} roughness={0.7} />
            ))}
          </>
        )}
        {jacketColor && (
          <>
            {[-1, 1].map((side) => (
              <RBox key={side} size={[0.055, 0.035, 0.035]} radius={0.01} position={[side * 0.045, 0.9, frontZ(0.9) - 0.012]} rotation-z={side * -0.55} color={shadeHex(shirtColor, 1.1)} roughness={0.65} />
            ))}
          </>
        )}
        <RBox size={badgeColor ? [0.035, 0.035, 0.008] : [0.07, 0.1, 0.008]} radius={0.004} position={[0.1, 0.62, frontZ(0.62) + 0.008]} color={badgeColor || '#f2ede0'} roughness={0.5} metalness={badgeColor ? 0.4 : 0} />
        {!badgeColor && (
          <RBox size={[0.012, 0.3, 0.004]} radius={0.002} position={[0.1, 0.78, frontZ(0.78) + 0.004]} color="#2d5d8a" roughness={0.6} />
        )}

        {[
          ['left', -1, leftArmRef, leftForearmRef],
          ['right', 1, rightArmRef, rightForearmRef],
        ].map(([side, dir, armRef, foreRef]) => (
          <group key={side} ref={armRef} position={[dir * shoulderX, 0.84, 0]}>
            <mesh castShadow raycast={noRaycast}>
              <sphereGeometry args={[armR + 0.012, 12, 10]} />
              <meshStandardMaterial color={outer} roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.22, 0]} castShadow raycast={noRaycast}>
              <capsuleGeometry args={[armR, 0.3, 4, 10]} />
              <meshStandardMaterial color={outer} roughness={0.74} />
            </mesh>
            <group ref={foreRef} position={[0, -0.44, 0]}>
              <mesh castShadow raycast={noRaycast}>
                <sphereGeometry args={[armR * 0.92, 10, 8]} />
                <meshStandardMaterial color={longSleeve ? outer : skinColor} roughness={0.7} />
              </mesh>
              <mesh position={[0, -0.2, 0]} castShadow raycast={noRaycast}>
                <capsuleGeometry args={[armR * 0.76, 0.26, 4, 10]} />
                <meshStandardMaterial color={skinColor} roughness={0.62} />
              </mesh>
              {longSleeve && (
                <>
                  <mesh position={[0, -0.12, 0]} castShadow raycast={noRaycast}>
                    <capsuleGeometry args={[armR * 0.9, 0.18, 4, 10]} />
                    <meshStandardMaterial color={outer} roughness={0.82} />
                  </mesh>
                  {jacketColor && (
                    <mesh position={[0, -0.255, 0]} rotation-x={Math.PI / 2} raycast={noRaycast}>
                      <torusGeometry args={[armR * 0.78, 0.011, 6, 14]} />
                      <meshStandardMaterial color={shirtColor} roughness={0.55} />
                    </mesh>
                  )}
                </>
              )}
              <group position={[0, -0.395, 0.008]}>
                <mesh scale={[1.05, 1.25, 0.72]} castShadow raycast={noRaycast}>
                  <sphereGeometry args={[0.046, 10, 8]} />
                  <meshStandardMaterial color={skinColor} roughness={0.6} />
                </mesh>
                <mesh position={[dir * -0.04, 0.012, 0.025]} rotation-z={dir * 0.5} scale={[0.75, 1.4, 0.8]} raycast={noRaycast}>
                  <sphereGeometry args={[0.017, 8, 6]} />
                  <meshStandardMaterial color={skinColor} roughness={0.6} />
                </mesh>
              </group>
              {side === 'right' && (propType === 'mug' || propType === 'coffee' || propType === 'tea') && (
                <group position={[0, -0.4, 0.07]}>
                  <mesh raycast={noRaycast}>
                    <cylinderGeometry args={propType === 'coffee' ? [0.05, 0.038, 0.13, 14] : propType === 'tea' ? [0.036, 0.036, 0.11, 14] : [0.048, 0.044, 0.1, 14]} />
                    {propType === 'tea'
                      ? <meshStandardMaterial color="#9a4a12" transparent opacity={0.75} roughness={0.1} />
                      : <meshStandardMaterial color={propType === 'coffee' ? '#f4f1ea' : '#f5efe2'} roughness={0.4} />}
                  </mesh>
                  {propType === 'coffee' && (
                    <>
                      <mesh raycast={noRaycast}>
                        <cylinderGeometry args={[0.0505, 0.0405, 0.05, 14]} />
                        <meshStandardMaterial color="#8a5a32" roughness={0.9} />
                      </mesh>
                      <mesh position={[0, 0.07, 0]} raycast={noRaycast}>
                        <cylinderGeometry args={[0.054, 0.052, 0.014, 14]} />
                        <meshStandardMaterial color="#222" roughness={0.5} />
                      </mesh>
                    </>
                  )}
                  {propType === 'mug' && (
                    <mesh position={[0.052, 0, 0]} rotation-y={Math.PI / 2} raycast={noRaycast}>
                      <torusGeometry args={[0.025, 0.007, 6, 12, Math.PI]} />
                      <meshStandardMaterial color="#f5efe2" roughness={0.4} />
                    </mesh>
                  )}
                  {propType === 'tea' && (
                    <>
                      <mesh position={[0, -0.03, 0]} raycast={noRaycast}>
                        <cylinderGeometry args={[0.042, 0.037, 0.06, 14]} />
                        <meshStandardMaterial color="#b9a46a" metalness={0.8} roughness={0.3} />
                      </mesh>
                      <mesh position={[0.045, -0.01, 0]} rotation-y={Math.PI / 2} raycast={noRaycast}>
                        <torusGeometry args={[0.028, 0.005, 6, 12, Math.PI]} />
                        <meshStandardMaterial color="#b9a46a" metalness={0.8} roughness={0.3} />
                      </mesh>
                    </>
                  )}
                </group>
              )}
              {side === 'right' && (propType === 'clipboard' || propType === 'folder' || propType === 'newspaper') && (
                <group position={[-0.04, -0.38, 0.14]} rotation-x={-0.6}>
                  <RBox size={propType === 'newspaper' ? [0.26, 0.34, 0.012] : [0.2, 0.26, propType === 'folder' ? 0.03 : 0.018]} radius={0.004} color={propType === 'newspaper' ? '#d8d4c6' : propType === 'folder' ? '#b48a52' : '#8f6338'} roughness={0.85} />
                  {propType === 'clipboard' && (
                    <>
                      <RBox size={[0.17, 0.22, 0.004]} radius={0.002} position={[0, -0.005, 0.011]} color="#f4f1e8" roughness={0.9} />
                      <RBox size={[0.07, 0.025, 0.012]} radius={0.004} position={[0, 0.125, 0.014]} color="#9aa0a6" metalness={0.7} roughness={0.35} />
                    </>
                  )}
                  {propType === 'newspaper' && [-0.07, 0.07].map((nx) => (
                    <RBox key={nx} size={[0.11, 0.12, 0.003]} radius={0.001} position={[nx, 0.02, 0.008]} color="#b9b5a6" roughness={0.9} />
                  ))}
                  {propType === 'folder' && (
                    <RBox size={[0.07, 0.014, 0.004]} radius={0.002} position={[0, 0.03, 0.02]} color="#f1e8cf" roughness={0.8} />
                  )}
                </group>
              )}
              {side === 'right' && propType === 'phone' && (
                <group position={[-0.03, -0.39, 0.06]}>
                  <RBox size={[0.058, 0.12, 0.012]} radius={0.008} color="#1b1d21" roughness={0.3} metalness={0.4} />
                  <mesh position={[0, 0, 0.0072]} raycast={noRaycast}>
                    <planeGeometry args={[0.05, 0.108]} />
                    <meshStandardMaterial color="#5ec3ff" emissive="#3aa6e8" emissiveIntensity={1.4} roughness={0.2} />
                  </mesh>
                </group>
              )}
            </group>
          </group>
        ))}

        <mesh position={[0, 0.96, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.062, 0.075, 0.12, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.62} />
        </mesh>
        <group ref={headRef} position={[0, 1.18, 0]}>
          <RBox size={[0.29, 0.33, 0.29]} radius={0.07} color={skinColor} roughness={0.6} cast />
          <mesh position={[0, 0, 0.1465]} raycast={noRaycast}>
            <planeGeometry args={[0.26, 0.3]} />
            <meshStandardMaterial map={face} transparent roughness={0.6} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
          </mesh>
          <mesh position={[0, -0.03, 0.156]} scale={[0.9, 1.3, 0.8]} raycast={noRaycast}>
            <sphereGeometry args={[0.027, 10, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.149, -0.012, -0.005]} scale={[0.45, 1, 0.75]} raycast={noRaycast}>
              <sphereGeometry args={[0.036, 10, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.6} />
            </mesh>
          ))}
          <Hair hairStyle={hairStyle} hairColor={hairColor} hat={hat} />
          <group ref={eyesRef} position={[0, 0.02, 0]}>
            {[-0.065, 0.065].map((ex) => (
              <group key={ex} position={[ex, 0, 0.148]}>
                <RBox size={[0.046, 0.026, 0.008]} radius={0.01} color="#f1ece4" roughness={0.3} />
                <mesh position={[0, 0, 0.0046]} raycast={noRaycast}>
                  <circleGeometry args={[0.0125, 12]} />
                  <meshStandardMaterial color={eyeColor} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0, 0.0052]} raycast={noRaycast}>
                  <circleGeometry args={[0.0058, 10]} />
                  <meshStandardMaterial color="#050505" roughness={0.2} />
                </mesh>
              </group>
            ))}
          </group>
          {facialHair === 'beard' && (
            <RBox size={[0.298, 0.1, 0.2]} radius={0.04} position={[0, -0.108, -0.03]} color={hairColor} roughness={0.92} />
          )}
          <Hat hat={hat} hatColor={hatColor} />
          {glasses && (
            <group position={[0, 0.02, 0.156]}>
              {[-0.065, 0.065].map((gx) => (
                <group key={gx} position={[gx, 0, 0]}>
                  <mesh raycast={noRaycast}>
                    <torusGeometry args={[0.036, 0.0045, 6, 16]} />
                    <meshStandardMaterial color="#1d1f23" metalness={0.5} roughness={0.3} />
                  </mesh>
                  <mesh position={[0, 0, -0.002]} raycast={noRaycast}>
                    <circleGeometry args={[0.035, 14]} />
                    <meshStandardMaterial color="#cfe3f0" transparent opacity={0.16} roughness={0.05} />
                  </mesh>
                </group>
              ))}
              <RBox size={[0.03, 0.006, 0.006]} radius={0.002} position={[0, 0.008, 0]} color="#1d1f23" metalness={0.5} roughness={0.3} />
              {[-1, 1].map((side) => (
                <RBox key={side} size={[0.006, 0.006, 0.15]} radius={0.002} position={[side * 0.1, 0.005, -0.075]} color="#1d1f23" metalness={0.5} roughness={0.3} />
              ))}
            </group>
          )}
          {headset && (
            <group>
              <mesh position={[0, 0.05, 0]} rotation-z={Math.PI / 2} raycast={noRaycast}>
                <torusGeometry args={[0.17, 0.014, 8, 18, Math.PI]} />
                <meshStandardMaterial color="#24262b" roughness={0.4} />
              </mesh>
              {[-1, 1].map((side) => (
                <RBox key={side} size={[0.045, 0.11, 0.095]} radius={0.02} position={[side * 0.165, -0.012, 0]} color="#24262b" roughness={0.4} />
              ))}
              <RBox size={[0.012, 0.012, 0.13]} radius={0.005} position={[-0.165, -0.08, 0.07]} rotation-x={0.25} color="#24262b" roughness={0.4} />
              <mesh position={[-0.165, -0.095, 0.14]} raycast={noRaycast}>
                <sphereGeometry args={[0.014, 8, 6]} />
                <meshStandardMaterial color="#111" roughness={0.5} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  )
}
