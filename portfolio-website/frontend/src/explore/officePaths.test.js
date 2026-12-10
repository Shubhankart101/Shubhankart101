import { describe, expect, it } from 'vitest'
import { BODY_RADIUS, CHAT_PATHS, armReachScale, armRoom, forwardReach, WALKING_PATHS, isBlocked, routeClearance, segmentCollisions } from './officePaths.js'

describe('office walker routes', () => {
  it('never walk through partitions, desks, the printer, the plant or the windows', () => {
    for (const [id, path] of Object.entries(WALKING_PATHS)) {
      path.forEach((a, i) => {
        const b = path[(i + 1) % path.length]
        expect(segmentCollisions(a, b), `${id} leg ${i}`).toBeNull()
      })
    }
  })

  it('keep colleagues far enough from my cubicle wall that their shoulders and arms stay behind it', () => {
    expect(isBlocked(0, -1.15)).toBe(true)
    for (const [id, path] of Object.entries(WALKING_PATHS)) {
      path.filter((p) => p.x > -2.4 && p.x < 2.2).forEach((p) => expect(p.z, id).toBeLessThanOrEqual(-1.3))
    }
  })

  it('give chatting colleagues room instead of walking through them', () => {
    const spots = CHAT_PATHS.flat()
    for (const [id, path] of Object.entries(WALKING_PATHS)) {
      for (const spot of spots) {
        expect(routeClearance(path, spot), `${id} near (${spot.x}, ${spot.z})`).toBeGreaterThanOrEqual(BODY_RADIUS * 2)
      }
    }
    spots.forEach((spot) => expect(isBlocked(spot.x, spot.z)).toBe(false))
  })

  it('keep raised hands, gestures and props from reaching through cubicle boards', () => {
    const poses = { clipboard: [-0.42, -0.95], phone: [-0.92, -1.42], talking: [-0.83, -1.32] }
    const spots = [...Object.values(WALKING_PATHS).flat(), { x: 0.6, z: -1.1, lookYaw: 0 }, { x: 0.6, z: -2.2, lookYaw: Math.PI }]
    for (const wp of spots) {
      for (const side of [-1, 1]) {
        const room = armRoom(wp.x, wp.z, wp.lookYaw ?? 0, side)
        for (const [name, [arm, fore]] of Object.entries(poses)) {
          const k = armReachScale(room, arm, fore)
          expect(forwardReach(arm * k, fore * k), `${name} at (${wp.x}, ${wp.z})`).toBeLessThanOrEqual(room)
        }
      }
    }
  })

  it('only lower an arm when a board is actually in the way', () => {
    const [arm, fore] = [-0.42, -0.95]
    expect(armReachScale(armRoom(0.6, -1.1, 0, 1), arm, fore)).toBeLessThan(0.5)
    expect(armReachScale(armRoom(0.6, -1.1, Math.PI, 1), arm, fore)).toBe(1)
    expect(armReachScale(armRoom(0.6, -1.1, Math.PI / 2, 1), arm, fore)).toBe(1)
  })
})