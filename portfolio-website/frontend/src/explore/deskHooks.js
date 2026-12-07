import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { computeCameraFraming, SPOTS } from './focus.js'
import { handheldSway } from './motion.js'

const SWAY = { x: 0, y: 0 }

export const DeskContext = createContext(null)
export const useDesk = () => useContext(DeskContext)
export const HoverContext = createContext(false)
export const useHovered = () => useContext(HoverContext)

export const PIXEL_FONT = '"Source Serif 4", Georgia, serif'
export const MONO_FONT = '"IBM Plex Mono", monospace'

export function createCanvasTexture(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const result = new THREE.CanvasTexture(canvas)
  result.colorSpace = THREE.SRGBColorSpace
  result.anisotropy = 4
  return result
}

export function drawTexture(texture, draw, width, height) {
  const ctx = texture?.image?.getContext?.('2d')
  if (!ctx) return
  draw(ctx, width, height)
  texture.needsUpdate = true
}

export function applyWrappedTexture(texture, x, y) {
  if (!texture) return
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(x, y)
  texture.needsUpdate = true
}

export function markTextureDirty(texture) {
  if (texture) texture.needsUpdate = true
}

export function stepCameraRig(camera, targetVec, goalPosition, goalTarget, spotId, mode, aspect, pointer, delta, elapsedTime = 0, calm = false, lowFx = false) {
  const spot = SPOTS[spotId] ?? SPOTS.desk
  const { fov: targetFov, pullBack } = computeCameraFraming(spotId, aspect)
  if (Math.abs(camera.fov - targetFov) > 0.1) {
    camera.fov = targetFov
    camera.updateProjectionMatrix()
  }
  goalTarget.fromArray(spot.target)
  goalPosition.fromArray(spot.position).sub(goalTarget).multiplyScalar(pullBack).add(goalTarget)
  const isDeskOverview = mode === 'explore' && spotId === 'desk' && !calm
  const isDesktopBreathing = isDeskOverview && aspect >= 0.9
  if (isDeskOverview) {
    goalPosition.x += pointer.x * 0.14
    goalPosition.y += pointer.y * 0.07
    goalTarget.x += pointer.x * 0.025
    goalTarget.y += pointer.y * 0.012
  }
  if (isDesktopBreathing) {
    goalPosition.x += Math.sin(elapsedTime * 0.45) * 0.014
    goalPosition.y += Math.sin(elapsedTime * 0.72 + 0.85) * 0.009
    goalTarget.y += Math.cos(elapsedTime * 0.54) * 0.004
  }
  const swaying = mode === 'explore' && !calm && !lowFx
  if (swaying) {
    handheldSway(elapsedTime, true, SWAY)
    goalPosition.x += SWAY.x
    goalPosition.y += SWAY.y
  }
  camera.position.set(
    THREE.MathUtils.damp(camera.position.x, goalPosition.x, 3.2, delta),
    THREE.MathUtils.damp(camera.position.y, goalPosition.y, 3.2, delta),
    THREE.MathUtils.damp(camera.position.z, goalPosition.z, 3.2, delta),
  )
  targetVec.set(
    THREE.MathUtils.damp(targetVec.x, goalTarget.x, 3.6, delta),
    THREE.MathUtils.damp(targetVec.y, goalTarget.y, 3.6, delta),
    THREE.MathUtils.damp(targetVec.z, goalTarget.z, 3.6, delta),
  )
  if (!isDesktopBreathing && camera.position.distanceTo(goalPosition) <= 0.0015 && targetVec.distanceTo(goalTarget) <= 0.0015) {
    camera.position.copy(goalPosition)
    targetVec.copy(goalTarget)
  }
  camera.lookAt(targetVec)
  return isDesktopBreathing || swaying || camera.position.distanceTo(goalPosition) > 0.001 || targetVec.distanceTo(goalTarget) > 0.001
}

export function useCanvasTexture(width, height, draw, deps = []) {
  const invalidate = useThree((state) => state.invalidate)
  const texture = useMemo(() => createCanvasTexture(width, height), [width, height])

  useEffect(() => {
    let alive = true
    const paint = () => {
      if (!alive) return
      drawTexture(texture, draw, width, height)
      invalidate()
    }
    paint()
    document.fonts?.ready.then(paint)
    return () => { alive = false }
    // `draw` is recreated every render; callers list its real inputs in `deps`.
  }, [texture, invalidate, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

// drei's <Html> picks its DOM target on first render. Mounting it before the canvas is attached makes
// the target change, which unmounts its React root mid-render and silently drops the content.
// Gate scene-level Html until the first frame has been drawn.
export function useCanvasReady() {
  const [ready, setReady] = useState(false)
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    setReady(true)
  })
  return ready
}
