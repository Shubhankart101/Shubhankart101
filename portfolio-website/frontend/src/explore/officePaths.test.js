import { describe, expect, it } from 'vitest'
import {
  CHAT_PATHS,
  LATE_ROSTER,
  OFFICE_ROSTER,
  PERSONAL_GAP,
  armReachScale,
  armRoom,
  forwardReach,
  personGap,
  poseBlocked,
  routePoses,
  stepWalker,
} from './officePaths.js'

const everyone = [...OFFICE_ROSTER, ...LATE_ROSTER]

describe('office walker routes', () => {
  it('never put a body, shoulder or arm through partitions, desks, props or the windows', () => {
    for (const { id, path } of everyone) {
      const blocked = routePoses(path).find((p) => poseBlocked(p.x, p.z, p.yaw))
      expect(blocked, `${id} at ${JSON.stringify(blocked)}`).toBeUndefined()
    }
  })

  it('counts the shoulders: walking alongside my cubicle wall too closely puts an arm through it', () => {
    expect(poseBlocked(0, -1.15, Math.PI / 2)).toBe(true)
    expect(poseBlocked(0, -1.32, Math.PI / 2)).toBe(false)
  })

  it('keep the aisle routes clear of colleagues chatting off to the side', () => {
    const chatters = CHAT_PATHS.flatMap((path) => routePoses(path))
    for (const { id, path, chat } of everyone) {
      if (chat) continue
      let worst = { gap: Infinity }
      for (const p of routePoses(path)) {
        for (const c of chatters) {
          const gap = personGap(p, c)
          if (gap < worst.gap) worst = { gap, p }
        }
      }
      expect(worst.gap, `${id} at (${worst.p.x}, ${worst.p.z})`).toBeGreaterThanOrEqual(PERSONAL_GAP)
    }
  })
  it('keep raised hands, gestures and props from reaching through cubicle boards', () => {
    const poses = { clipboard: [-0.42, -0.95], phone: [-0.92, -1.42], talking: [-0.83, -1.32] }
    const spots = [...everyone.flatMap((w) => w.path), { x: 0.6, z: -1.1, lookYaw: 0 }, { x: 0.6, z: -2.2, lookYaw: Math.PI }]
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

  // Everyone on the floor at once (busiest crowd plus the late shift), stepped like OfficeLife does.
  function simulate(seconds, dt = 1 / 30) {
    const walkers = everyone.map((w, i) => {
      const index = (w.start ?? i) % w.path.length
      const wp = w.path[index]
      return { w, s: { index, x: wp.x, z: wp.z, yaw: wp.lookYaw ?? 0, pauseLeft: 0.8, speedNow: 0, waited: 0, walking: false }, arrivals: 0, worstGap: Infinity, walls: 0, stall: 0, worstStall: 0 }
    })
    for (let t = 0; t < seconds; t += dt) {
      for (const me of walkers) {
        const before = me.s.index
        const [x, z] = [me.s.x, me.s.z]
        stepWalker(me.s, me.w.path, { speed: me.w.speed, delta: dt, others: walkers.filter((o) => o !== me).map((o) => o.s) })
        if (me.s.index !== before) me.arrivals += 1
        // Standing still when not stopped at a spot (or politely waiting for the aisle to clear) counts as stuck.
        const still = Math.hypot(me.s.x - x, me.s.z - z) < 5e-4 && me.s.pauseLeft <= 0 && !me.s.holding
        me.stall = still ? me.stall + dt : 0
        me.worstStall = Math.max(me.worstStall, me.stall)
        if (poseBlocked(me.s.x, me.s.z, me.s.yaw)) me.walls += 1
      }
      for (let a = 0; a < walkers.length; a += 1) {
        for (let b = a + 1; b < walkers.length; b += 1) {
          const gap = personGap(walkers[a].s, walkers[b].s)
          walkers[a].worstGap = Math.min(walkers[a].worstGap, gap)
          walkers[b].worstGap = Math.min(walkers[b].worstGap, gap)
        }
      }
    }
    return walkers
  }

  it('lets the whole crowd walk for minutes without anyone overlapping, entering a board or getting stuck', () => {
    for (const { w, arrivals, worstGap, walls, worstStall } of simulate(180)) {
      expect(walls, `${w.id} put a shoulder or arm through something`).toBe(0)
      // People may brush shoulders squeezing past, but never walk into each other.
      expect(worstGap, `${w.id} bumped into someone`).toBeGreaterThan(-0.005)
      expect(worstStall, `${w.id} stood frozen in the way`).toBeLessThan(6)
      // Even the slow chatters shift between their two spots several times in three minutes.
      expect(arrivals, `${w.id} got stuck`).toBeGreaterThanOrEqual(w.chat ? 6 : 12)
    }
  })
})
