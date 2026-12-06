import { useCallback, useContext, useLayoutEffect, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, Outlines, RoundedBox } from '@react-three/drei'
import { isPropInteractive, PROP_HIT_SCALE } from './focus.js'
import { HoverContext, useDesk } from './deskHooks.js'
import { sound } from './sound.js'

const GLOW = '#ffe66b'

// One hover language for every prop: outline glow, a retro speech bubble with its name, and an
// invisible, oversized hit box so props are easy to grab. `child` marks items inside a container spot.
export function Prop({ id, name, enabled = true, child = false, onSelect, hit, hitAt = [0, 0, 0], bubbleAt, children, ...groupProps }) {
  const desk = useDesk()
  const active = isPropInteractive(desk.mode, desk.top, { enabled, child })
  const hovered = active && desk.hovered?.id === id

  return (
    <group
      {...groupProps}
      onPointerOver={active ? (event) => { event.stopPropagation(); desk.setHovered({ id, name }) } : undefined}
      onPointerOut={active ? () => desk.clearHovered(id) : undefined}
      onClick={active ? (event) => { event.stopPropagation(); sound.click(); onSelect?.(event) } : undefined}
    >
      <HoverContext.Provider value={hovered}>{children}</HoverContext.Provider>
      {hit && active && (
        <mesh position={hitAt}>
          <boxGeometry args={hit.map((size) => size * PROP_HIT_SCALE)} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {hovered && bubbleAt && (
        <Html position={bubbleAt} center zIndexRange={[90, 80]} style={{ pointerEvents: 'none' }}>
          <div className="prop-bubble">{name}</div>
        </Html>
      )}
    </group>
  )
}

export function Glow() {
  // World-space thickness: screen-space outlines streak on flat, camera-facing faces.
  return useContext(HoverContext) ? <Outlines thickness={0.0045} color={GLOW} /> : null
}

export function Part({ geometry, color = '#ccc', material, children, roughness = 0.65, metalness = 0, emissive, emissiveIntensity, castShadow = true, ...meshProps }) {
  return (
    <mesh castShadow={castShadow} receiveShadow {...meshProps}>
      {geometry}
      {material ?? <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />}
      {children}
      <Glow />
    </mesh>
  )
}

export function RoundPart({ args, radius = 0.01, color = '#ccc', roughness = 0.6, children, ...props }) {
  return (
    <RoundedBox args={args} radius={radius} smoothness={3} castShadow receiveShadow {...props}>
      <meshStandardMaterial color={color} roughness={roughness} />
      {children}
      <Glow />
    </RoundedBox>
  )
}

function PortalCommitBridge({ invalidate, onCommit, children }) {
  useLayoutEffect(() => {
    invalidate()
    onCommit()
  }, [invalidate, onCommit])
  return children
}

function AfterFrame({ onFrame }) {
  const invalidate = useThree((state) => state.invalidate)
  useLayoutEffect(() => { invalidate() }, [invalidate])
  useFrame((state) => {
    if (state.size.width > 0 && state.size.height > 0) onFrame()
  })
  return null
}

// In frameloop="demand", drei's <Html transform> mounts its portal asynchronously via createRoot,
// so its transform refs can still be null during the initial frame. Keep the overlay hidden until
// after the portal commits and one R3F frame computes its CSS 3D matrix.
export function DeskHtml({ visible = true, children, wrapperStyle, wrapperProps, ...props }) {
  const invalidate = useThree((state) => state.invalidate)
  const [portalMounted, setPortalMounted] = useState(false)
  const [transformed, setTransformed] = useState(false)
  const handleCommit = useCallback(() => setPortalMounted(true), [])
  const handleFrame = useCallback(() => setTransformed(true), [])

  return (
    <>
      <Html {...props}>
        <PortalCommitBridge invalidate={invalidate} onCommit={handleCommit}>
          <div {...wrapperProps} style={{ ...wrapperStyle, visibility: visible && transformed ? 'visible' : 'hidden' }}>
            {children}
          </div>
        </PortalCommitBridge>
      </Html>
      {portalMounted && !transformed && <AfterFrame onFrame={handleFrame} />}
    </>
  )
}
