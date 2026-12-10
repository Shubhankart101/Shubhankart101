import { describe, expect, it } from 'vitest'
import { ARM_REACH, BODY_RADIUS, CHAT_PATHS, OBSTACLE_RECTS, WALKING_PATHS, isBlocked, routeClearance, segmentCollisions } from './officePaths.js'

describe('office walker routes', () => {
  it('never walk through partitions, desks, the printer, the plant or the windows', () => {
    for (const [id, path] of Object.entries(WALKING_PATHS)) {
      path.forEach((a, i) => {
        const b = path[(i + 1) % path.length]
        expect(segmentCollisions(a, b), `${id} leg ${i}`).toBeNull()
      })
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

  it('never reach through my cubicle wall while pausing with a clipboard, mug or phone', () => {
    const [xMin, xMax, zMin] = OBSTACLE_RECTS.find((o) => o.id === 'my-cubicle').rect
    for (const [id, path] of Object.entries(WALKING_PATHS)) {
      for (const wp of path) {
        if (!wp.pauseSec || wp.lookYaw === undefined) continue
        const reachX = wp.x + Math.sin(wp.lookYaw) * ARM_REACH
        const reachZ = wp.z + Math.cos(wp.lookYaw) * ARM_REACH
        const inside = reachX > xMin && reachX < xMax && reachZ > zMin - 0.02
        expect(inside, `${id} pause at (${wp.x}, ${wp.z})`).toBe(false)
      }
    }
  })
})
