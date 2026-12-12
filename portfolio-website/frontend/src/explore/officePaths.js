// Floor plan for the colleagues behind the cubicle: walker routes plus everything they must not walk through.
// Coordinates are floor-plane x/z in scene units (the same as the meshes in OfficeLife.jsx and Room.jsx).

import { arrivalFactor } from './locomotion.js'

// A colleague's footprint: torso and legs in a circle, plus each shoulder with its hanging arm
// either side of it. People are about 0.7 wide across the arms, so the shoulders matter.
export const BODY_RADIUS = 0.2
export const SHOULDER_OFFSET = 0.28
export const ARM_RADIUS = 0.07
// Passing someone in a tight aisle, people tuck their arms in.
const TUCKED_SHOULDER = 0.25
const TUCKED_ARM = 0.05

// Axis-aligned footprints [xMin, xMax, zMin, zMax]. `tall` ones reach arm height, so shoulders
// and arms must stay out of them too; the low decks only stop feet.
export const COAT_RACK_POSITION = [-2.3, -2.0]

export const OBSTACLE_RECTS = [
  { id: 'my-cubicle', rect: [-2.09, 1.89, -0.88, 3], tall: true },
  { id: 'low-partition-a', rect: [-2.915, -1.835, -2.4375, -2.3625], tall: true },
  { id: 'low-partition-b', rect: [3.68, 4.52, -2.0375, -1.9625], tall: true },
  // Raised neighbour decks (incl. the access step on the first one).
  { id: 'deck-west', rect: [-1.775, 0.09, -3.42, -2.1] },
  { id: 'deck-east', rect: [0.125, 1.775, -3.42, -2.1] },
  { id: 'printer', rect: [1.81, 2.55, -3.04, -2.46], tall: true },
  { id: 'water-cooler', rect: [2.61, 2.99, -2.99, -2.61], tall: true },
  { id: 'window-wall', rect: [-4.5, 4.5, -3.7, -3.5], tall: true },
  { id: 'coffee-station', rect: [3.14, 3.76, -3.26, -2.84], tall: true },
  { id: 'archive-boxes', rect: [-3.72, -3.18, -2.9, -2.5], tall: true },
]

export const OBSTACLE_CIRCLES = [
  { id: 'plant', x: -2.58, z: -3.22, r: 0.24, tall: true },
  { id: 'coat-rack', x: COAT_RACK_POSITION[0], z: COAT_RACK_POSITION[1], r: 0.25, tall: true },
  // The neighbours' stool backs and shoulders stick up above their decks.
  { id: 'neighbour-west', x: -0.95, z: -2.35, r: 0.2, tall: true },
  { id: 'neighbour-east', x: 0.95, z: -2.35, r: 0.2, tall: true },
]
// Moves shorter than this are a shuffle of the feet: people keep facing the way they look.
export const SHUFFLE = 0.2
export const PRINTER_POSITION = [2.18, -2.75]
export const NEIGHBOR_DESKS = [-0.95, 0.95]

export const WALKER_ALEX_PATH = [
  { x: -2.45, z: -1.34, pauseSec: 4.4, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 0.6, z: -1.34, pauseSec: 0.6, lookYaw: Math.PI - 0.2, action: 'clipboard' },
  { x: 0.95, z: -1.34, pauseSec: 0.3, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 2.4, z: -1.33, pauseSec: 4.4, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: -0.4, z: -1.33, pauseSec: 0.6, lookYaw: -Math.PI / 2, action: 'clipboard' },
]

export const WALKER_MAYA_PATH = [
  { x: 2.3, z: -1.33, pauseSec: 4.4, lookYaw: Math.PI - 0.6, action: 'coffee' },
  { x: 0.75, z: -1.32, pauseSec: 0.6, lookYaw: -Math.PI / 2, action: 'coffee' },
  { x: -1.5, z: -1.32, pauseSec: 0.6, lookYaw: Math.PI, action: 'coffee' },
  { x: -2.25, z: -1.33, pauseSec: 4.3, lookYaw: -Math.PI / 2, action: 'coffee' },
  { x: 0.2, z: -1.33, pauseSec: 0.6, lookYaw: Math.PI / 2, action: 'coffee' },
]

export const WALKER_PRIYA_PATH = [
  { x: -2.6, z: -1.33, pauseSec: 4.5, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: -0.1, z: -1.33, pauseSec: 0.6, lookYaw: Math.PI, action: 'clipboard' },
  { x: 0.3, z: -1.55, pauseSec: 0.6, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 0.85, z: -1.33, pauseSec: 0.4, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 1.6, z: -1.33, pauseSec: 4.1, lookYaw: Math.PI / 2, action: 'clipboard' },
]

export const LATE_ENGINEER_PATH = [
  { x: -2.35, z: -1.32, pauseSec: 4.4, lookYaw: -Math.PI / 2, action: 'phone' },
  { x: 0.7, z: -1.32, pauseSec: 0.6, lookYaw: -Math.PI + 0.3, action: 'phone' },
  { x: 1.7, z: -1.34, pauseSec: 4.1, lookYaw: Math.PI / 2, action: 'phone' },
  { x: -1.0, z: -1.33, pauseSec: 0.6, lookYaw: -Math.PI / 2, action: 'phone' },
]

export const LATE_ELENA_PATH = [
  { x: 0.72, z: -1.33, pauseSec: 0.6, lookYaw: Math.PI - 0.2, action: 'clipboard' },
  { x: 2.3, z: -1.4, pauseSec: 4.4, lookYaw: Math.PI, action: 'clipboard' },
  { x: 2.2, z: -2.08, pauseSec: 4.3, lookYaw: Math.PI, action: 'printer' },
  { x: 2.3, z: -1.45, pauseSec: 4.4, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: -1.45, z: -1.33, pauseSec: 0.6, lookYaw: -Math.PI / 2, action: 'coffee' },
]
export const WALKER_MARCUS_PATH = [
  { x: 1.95, z: -1.34, pauseSec: 4.2, lookYaw: Math.PI - 0.3, action: 'clipboard' },
  { x: 0.3, z: -1.33, pauseSec: 0.6, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: -1.6, z: -1.35, pauseSec: 4.1, lookYaw: Math.PI, action: 'coffee' },
  { x: 0.65, z: -1.34, pauseSec: 0.6, lookYaw: Math.PI / 2, action: 'clipboard' },
]

// Far side: coffee machine, then past the water cooler to the printer.
export const WALKER_JEN_PATH = [
  { x: 3.45, z: -2.45, pauseSec: 2.4, lookYaw: Math.PI, action: 'coffee' },
  { x: 3.2, z: -2.15, pauseSec: 0.2, lookYaw: -Math.PI / 2, action: 'coffee' },
  { x: 2.2, z: -2.08, pauseSec: 2.2, lookYaw: Math.PI, action: 'printer' },
  { x: 3.2, z: -2.15, pauseSec: 0.2, lookYaw: Math.PI / 2, action: 'clipboard' },
]

// Pairs of colleagues chatting out of the way of the aisle, shifting their weight between two nearby spots.
export const CHAT_A_PATH = [
  { x: -3.55, z: -1.95, pauseSec: 7.5, lookYaw: Math.PI / 2, action: 'chat' },
  { x: -3.5, z: -1.92, pauseSec: 6.0, lookYaw: Math.PI / 2 + 0.2, action: 'chat' },
]
export const CHAT_B_PATH = [
  { x: -2.95, z: -1.95, pauseSec: 6.8, lookYaw: -Math.PI / 2, action: 'chat' },
  { x: -3.0, z: -1.92, pauseSec: 8.2, lookYaw: -Math.PI / 2 - 0.2, action: 'chat' },
]
export const CHAT_C_PATH = [
  { x: 3.15, z: -1.38, pauseSec: 8.0, lookYaw: Math.PI / 2, action: 'chat' },
  { x: 3.2, z: -1.35, pauseSec: 6.5, lookYaw: Math.PI / 2 - 0.2, action: 'chat' },
]
export const CHAT_D_PATH = [
  { x: 3.75, z: -1.38, pauseSec: 7.2, lookYaw: -Math.PI / 2, action: 'chat' },
  { x: 3.7, z: -1.35, pauseSec: 7.6, lookYaw: -Math.PI / 2 + 0.2, action: 'chat' },
]
export const CHAT_E_PATH = [
  { x: -3.95, z: -1.12, pauseSec: 6.4, lookYaw: Math.PI / 2, action: 'chat' },
  { x: -3.9, z: -1.1, pauseSec: 7.8, lookYaw: Math.PI / 2 + 0.15, action: 'chat' },
]
export const CHAT_F_PATH = [
  { x: -3.35, z: -1.12, pauseSec: 7.0, lookYaw: -Math.PI / 2, action: 'chat' },
  { x: -3.4, z: -1.1, pauseSec: 6.0, lookYaw: -Math.PI / 2 - 0.15, action: 'chat' },
]
// Someone doing the rounds of the aisle with papers.
export const WALKER_NINA_PATH = [
  { x: 2.4, z: -1.33, pauseSec: 4.4, lookYaw: Math.PI, action: 'clipboard' },
  { x: 0.2, z: -1.32, pauseSec: 0.6, lookYaw: Math.PI, action: 'clipboard' },
  { x: -2.5, z: -1.34, pauseSec: 4.4, lookYaw: Math.PI, action: 'clipboard' },
  { x: 0.4, z: -1.33, pauseSec: 0.6, lookYaw: Math.PI, action: 'clipboard' },
]

export const CHAT_PATHS = [CHAT_A_PATH, CHAT_B_PATH, CHAT_C_PATH, CHAT_D_PATH, CHAT_E_PATH, CHAT_F_PATH]

// Who is on the floor, busiest first: `min` is the crowd level they appear at, `extra` drops them on low-end devices,
// `start` is the stop they begin at (spread out so nobody appears inside someone else).
export const OFFICE_ROSTER = [
  { id: 'alex', path: WALKER_ALEX_PATH, speed: 0.86, start: 2, min: 3 },
  { id: 'maya', path: WALKER_MAYA_PATH, speed: 0.78, start: 2, min: 3 },
  { id: 'priya', path: WALKER_PRIYA_PATH, speed: 0.82, start: 4, min: 4 },
  { id: 'marcus', path: WALKER_MARCUS_PATH, speed: 0.9, start: 1, min: 3, extra: true },
  { id: 'jen', path: WALKER_JEN_PATH, speed: 0.76, start: 0, min: 4, extra: true },
  { id: 'diego', start: 0, path: CHAT_A_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: 0 },
  { id: 'kenji', start: 0, path: CHAT_B_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: Math.PI },
  { id: 'sofia', start: 0, path: CHAT_C_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: 1.1 },
  { id: 'omar', start: 0, path: CHAT_D_PATH, speed: 0.3, min: 3, extra: true, chat: true, phase: 1.1 + Math.PI },
  { id: 'lena', start: 0, path: CHAT_E_PATH, speed: 0.3, min: 4, extra: true, chat: true, phase: 2.3 },
  { id: 'ravi', start: 0, path: CHAT_F_PATH, speed: 0.3, min: 4, extra: true, chat: true, phase: 2.3 + Math.PI },
  { id: 'nina', path: WALKER_NINA_PATH, speed: 0.8, start: 0, min: 4, extra: true },
]

// Stay late at dusk and night, on top of whoever else is still in.
export const LATE_ROSTER = [
  { id: 'lateEngineer', path: LATE_ENGINEER_PATH, speed: 0.68, nightSpeed: 0.54, start: 0 },
  { id: 'lateElena', path: LATE_ELENA_PATH, speed: 0.64, nightSpeed: 0.52, start: 2 },
]

export const WALKING_PATHS = {
  alex: WALKER_ALEX_PATH,
  maya: WALKER_MAYA_PATH,
  priya: WALKER_PRIYA_PATH,
  marcus: WALKER_MARCUS_PATH,
  jen: WALKER_JEN_PATH,
  nina: WALKER_NINA_PATH,
  lateEngineer: LATE_ENGINEER_PATH,
  lateElena: LATE_ELENA_PATH,
}

function hits(x, z, radius, tallOnly) {
  for (const { rect: [x0, x1, z0, z1], tall } of OBSTACLE_RECTS) {
    if (tallOnly && !tall) continue
    if (x > x0 - radius && x < x1 + radius && z > z0 - radius && z < z1 + radius) return true
  }
  return OBSTACLE_CIRCLES.some((c) => (!tallOnly || c.tall) && Math.hypot(x - c.x, z - c.z) < c.r + radius)
}

/** True if a body of `radius` standing at (x, z) overlaps furniture, partitions or walls. */
export function isBlocked(x, z, radius = BODY_RADIUS) {
  return hits(x, z, radius, false)
}

/** Torso circle plus both shoulders of someone at (x, z) facing `yaw` (front is +z at yaw 0). */
export function footprint(x, z, yaw, tucked = false) {
  const offset = tucked ? TUCKED_SHOULDER : SHOULDER_OFFSET
  const arm = tucked ? TUCKED_ARM : ARM_RADIUS
  const sx = Math.cos(yaw) * offset
  const sz = -Math.sin(yaw) * offset
  return [
    [x, z, BODY_RADIUS],
    [x + sx, z + sz, arm],
    [x - sx, z - sz, arm],
  ]
}

/** True if someone at (x, z) facing `yaw` would put their body, a shoulder or an arm through anything. */
export function poseBlocked(x, z, yaw) {
  const [body, ...shoulders] = footprint(x, z, yaw)
  return isBlocked(body[0], body[1]) || shoulders.some(([px, pz, r]) => hits(px, pz, r, true))
}

/** Smallest gap between two people's footprints, arms tucked in (negative when they overlap). */
export function personGap(a, b) {
  let gap = Infinity
  for (const [ax, az, ar] of footprint(a.x, a.z, a.yaw, true)) {
    for (const [bx, bz, br] of footprint(b.x, b.z, b.yaw, true)) gap = Math.min(gap, Math.hypot(ax - bx, az - bz) - ar - br)
  }
  return gap
}
/**
 * Every pose someone following `path` takes: walking each leg facing along it, and turning on the
 * spot at each stop from the way they arrived to the way they look, then to the way they leave.
 */
export function routePoses(path) {
  const poses = []
  const legYaw = (a, b) => (Math.hypot(b.x - a.x, b.z - a.z) < SHUFFLE ? (b.lookYaw ?? a.lookYaw ?? 0) : Math.atan2(b.x - a.x, b.z - a.z))
  const turn = (x, z, from, to) => {
    const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
    for (let i = 0; i <= 8; i += 1) poses.push({ x, z, yaw: from + (d * i) / 8 })
  }
  path.forEach((a, i) => {
    const prev = path[(i + path.length - 1) % path.length]
    const b = path[(i + 1) % path.length]
    const inYaw = legYaw(prev, a)
    const outYaw = legYaw(a, b)
    const look = a.lookYaw ?? outYaw
    turn(a.x, a.z, inYaw, look)
    turn(a.x, a.z, look, outYaw)
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.02))
    for (let k = 0; k <= steps; k += 1) poses.push({ x: a.x + ((b.x - a.x) * k) / steps, z: a.z + ((b.z - a.z) * k) / steps, yaw: outYaw })
  })
  return poses
}

/** Obstacles a straight walk from a to b would clip (sampled every 2 cm). */
export function segmentCollisions(a, b) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.02))
  const yaw = Math.atan2(b.x - a.x, b.z - a.z)
  for (let i = 0; i <= steps; i += 1) {
    const x = a.x + ((b.x - a.x) * i) / steps
    const z = a.z + ((b.z - a.z) * i) / steps
    if (poseBlocked(x, z, yaw)) return { x, z }
  }
  return null
}

// Cubicle boards an arm (or the clipboard, mug or phone in its hand) must never poke through.
const ARM_BLOCKERS = OBSTACLE_RECTS.filter((o) => o.tall)
const SHOULDER_X = 0.3
const UPPER_ARM = 0.44
const FOREARM_AND_PROP = 0.5

/** How far a hand can travel straight ahead from one shoulder (side -1 left, +1 right) before hitting a board. */
export function armRoom(x, z, yaw, side, margin = 0.05) {
  const fx = Math.sin(yaw)
  const fz = Math.cos(yaw)
  const ox = x + Math.cos(yaw) * side * SHOULDER_X
  const oz = z - Math.sin(yaw) * side * SHOULDER_X
  for (let d = 0; d <= 1; d += 0.01) {
    const px = ox + fx * d
    const pz = oz + fz * d
    if (ARM_BLOCKERS.some(({ rect: [x0, x1, z0, z1] }) => px > x0 - margin && px < x1 + margin && pz > z0 - margin && pz < z1 + margin)) return d
  }
  return Infinity
}

/** Forward reach of a hand for shoulder/elbow pitches (negative = raised in front). */
export function forwardReach(arm, fore) {
  return UPPER_ARM * Math.max(0, Math.sin(-arm)) + FOREARM_AND_PROP * Math.max(0, Math.sin(-(arm + fore)))
}

/** Factor (0-1) to scale an arm pose by so its hand stays within `room`. */
export function armReachScale(room, arm, fore) {
  if (forwardReach(arm, fore) <= room) return 1
  for (let k = 0.9; k > 0.05; k -= 0.1) if (forwardReach(arm * k, fore * k) <= room) return k
  return 0
}

// Shoulder to shoulder: two people closer than this (centre to centre) would bump arms side by side.
export const PERSON_WIDTH = 2 * (TUCKED_SHOULDER + TUCKED_ARM)
// Smallest gap kept between two people's footprints.
export const PERSONAL_GAP = 0.03
// How long someone waits for a busy spot or a blocked aisle before giving up and moving on.
const MAX_WAIT = 3.5
const GIVE_UP = 5
// The narrow stretch between my cubicle and the neighbours' desks, and how many people may walk it at once.
const inAisle = (p) => p.x > -2.1 && p.x < 1.9 && p.z > -2.1
const AISLE_LIMIT = 3
const MAX_HOLD = 8
const LANE_EAST = -1.78
const LANE_WEST = -1.27
const AISLE_MID = (LANE_EAST + LANE_WEST) / 2

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const damp = (from, to, lambda, dt) => from + (to - from) * (1 - Math.exp(-lambda * dt))

// True if taking pose `me` would push into someone (backing off from a person you are already too close to is fine).
function bumps(me, s, others) {
  // After waiting a while people will brush shoulders to squeeze past.
  const room = s.waited > 2 ? 0 : PERSONAL_GAP
  return others.some((o) => {
    const gap = personGap(me, o)
    return gap < room && gap < personGap(s, o) - 1e-6
  })
}

// Turn on the spot towards `yaw`, unless that would swing a shoulder into something or someone.
function turnTowards(s, yaw, rate, others) {
  const next = s.yaw + wrap(yaw - s.yaw) * Math.min(1, rate)
  if (poseBlocked(s.x, s.z, next) && !poseBlocked(s.x, s.z, s.yaw)) return
  if (!bumps({ x: s.x, z: s.z, yaw: next }, s, others)) s.yaw = next
}

function waitInPlace(s, delta, giveUp) {
  s.walking = false
  s.speedNow = 0
  s.waited += delta
  if (s.waited > MAX_WAIT) {
    s.waited = 0
    giveUp()
  }
  return s
}

/**
 * Moves one colleague along a looping route for `delta` seconds, stepping around `others` ({x, z, yaw}).
 * Everyone sidesteps to their own right first, so two people meeting head-on always pass each other.
 * State: { index, x, z, yaw, pauseLeft, speedNow, waited, walking }.
 */
export function stepWalker(s, waypoints, { speed = 0.85, delta, others = [] }) {
  s.walking = false
  const current = waypoints[s.index]
  const nextIdx = (s.index + 1) % waypoints.length
  const target = waypoints[nextIdx]
  s.holding = false
  // Lingering a little longer at the end of the aisle while it is busy stops people gridlocking in the middle.
  if (s.pauseLeft <= 0 && !inAisle(s) && inAisle(target) && (s.held ?? 0) < MAX_HOLD) {
    const busy = others.filter(inAisle).length
    if (busy >= AISLE_LIMIT) {
      s.held = (s.held ?? 0) + delta
      s.holding = true
      s.pauseLeft = delta
    }
  }
  if (s.pauseLeft > 0) {
    s.pauseLeft -= delta
    s.speedNow = 0
    turnTowards(s, current.lookYaw ?? s.yaw, delta * 3.5, others)
    return s
  }
  const arrive = () => {
    s.index = nextIdx
    s.pauseLeft = target.pauseSec ?? 2.2
    s.speedNow = 0
    s.waited = 0
    s.held = 0
  }
  const dx = target.x - s.x
  const dz = target.z - s.z
  const dist = Math.hypot(dx, dz)
  if (dist < 1e-4) {
    arrive()
    return s
  }
  // Watchdog: someone who has not got any closer for a while gives up on this stop.
  if (s.goal !== nextIdx || dist < (s.best ?? Infinity) - 0.05) {
    s.goal = nextIdx
    s.best = dist
    s.since = 0
  } else if ((s.since += delta) > GIVE_UP) {
    s.index = nextIdx
    s.since = 0
    s.waited = 0
    return s
  }
  // Head for a point a little way along the planned leg, so after stepping aside people drift back onto it.
  const lx = target.x - current.x
  const lz = target.z - current.z
  const len = Math.hypot(lx, lz)
  let ax = dx
  let az = dz
  if (len > 1e-6) {
    const along = Math.min(1, ((s.x - current.x) * lx + (s.z - current.z) * lz) / (len * len) + 0.6 / len)
    ax = current.x + lx * along - s.x
    az = current.z + lz * along - s.z
    // Down the main aisle people keep to their right-hand side, so two people never meet head-on.
    if (Math.abs(lx) > 2 * Math.abs(lz) && inAisle(s)) {
      const laneZ = lx > 0 ? LANE_EAST : LANE_WEST
      const k = Math.min(1, Math.max(0, (Math.abs(target.x - s.x) - 0.4) / 0.8))
      az += (laneZ - (s.z + az)) * k
    }
  }
  const aim = Math.hypot(ax, az) || 1
  const hx = ax / aim
  const hz = az / aim
  const shuffle = Math.hypot(target.x - current.x, target.z - current.z) < SHUFFLE
  const headingYaw = shuffle ? (target.lookYaw ?? s.yaw) : Math.atan2(hx, hz)
  // Somebody is standing on that spot: skip a passing stop, or wait your turn beside them for a proper one.
  if (dist < PERSON_WIDTH + 0.25 && others.some((o) => !o.walking && Math.hypot(o.x - target.x, o.z - target.z) < PERSON_WIDTH)) {
    s.index = nextIdx
    s.waited = 0
    s.held = 0
    s.speedNow = 0
    if ((target.pauseSec ?? 2.2) > 1 && !inAisle(s)) s.pauseLeft = target.pauseSec ?? 2.2
    return s
  }

  const turnLeft = Math.abs(wrap(headingYaw - s.yaw))
  s.speedNow = damp(s.speedNow, speed * arrivalFactor(dist) * (turnLeft > 0.9 ? 0.45 : 1), 4.5, delta)
  const step = Math.max(0.05, s.speedNow) * delta

  const rx = hz
  const rz = -hx
  const someoneAhead = others.some((o) => {
    const ox = o.x - s.x
    const oz = o.z - s.z
    const along = ox * hx + oz * hz
    return along > 0 && along < PERSON_WIDTH + 0.3 && Math.abs(ox * rx + oz * rz) < PERSON_WIDTH
  })
  const forward = [hx, hz, 1]
  const veerRight = [hx * 0.6 + rx * 0.8, hz * 0.6 + rz * 0.8, 0.9]
  const stepRight = [rx, rz, 0.6]
  const options = someoneAhead ? [veerRight, forward, stepRight] : [forward, veerRight, stepRight]
  // Left is the fallback (walls, or after a moment of waiting), so two people never mirror each other.
  options.push([hx * 0.6 - rx * 0.8, hz * 0.6 - rz * 0.8, 0.9], [-rx, -rz, 0.6])
  // Still stuck: back off a little to give the other person room.
  if (s.waited > 1.6) options.push([-hx, -hz, 0.5], [-hx * 0.6 + rx * 0.8, -hz * 0.6 + rz * 0.8, 0.5])
  // Pinned against the desks or my cubicle: step back towards the middle of the aisle.
  if (s.waited > 1 && inAisle(s) && Math.abs(s.z - AISLE_MID) > 0.15) options.push([0, Math.sign(AISLE_MID - s.z), 0.5])
  const stuckInWall = poseBlocked(s.x, s.z, s.yaw)
  const tryMove = (mx, mz, k, sideOn) => {
    const arriving = mx === hx && dist <= step * k + 0.02 && Math.abs(hx * dx + hz * dz - dist) < 0.02
    const nx = arriving ? target.x : s.x + mx * step * k
    const nz = arriving ? target.z : s.z + mz * step * k
    // Face the way you are going; a sidestep keeps facing the destination.
    const faceYaw = sideOn ?? (!shuffle && mx * hx + mz * hz > 0.3 ? Math.atan2(mx, mz) : headingYaw)
    const yaw = s.yaw + wrap(faceYaw - s.yaw) * Math.min(1, delta * 5)
    if (poseBlocked(nx, nz, yaw) && !(stuckInWall && mx === hx)) return false
    if (bumps({ x: nx, z: nz, yaw }, s, others)) return false
    s.x = nx
    s.z = nz
    s.yaw = yaw
    if (arriving) {
      arrive()
      return true
    }
    s.walking = true
    // Backing off still counts as waiting, so someone stuck eventually gives up on the spot.
    s.waited = mx * hx + mz * hz < 0 ? s.waited + delta : Math.max(0, s.waited - delta * 0.5)
    return true
  }
  for (const [mx, mz, k] of options) if (tryMove(mx, mz, k)) return s
  // Turning would swing an arm into something, or a wall is in the way: slide along it without turning yet.
  const slides = [...options.slice(0, 3), [Math.sign(hx), 0, Math.abs(hx)], [0, Math.sign(hz), Math.abs(hz)]]
  for (const [mx, mz, k] of slides) if (k > 0.1 && tryMove(mx, mz, k, s.yaw)) return s
  // Face to face in a tight spot: turn side-on and squeeze past.
  if (someoneAhead && !shuffle) {
    const sideOn = Math.atan2(rx, rz)
    for (const [mx, mz, k] of options.slice(0, 3)) if (tryMove(mx, mz, k, sideOn)) return s
    turnTowards(s, sideOn, delta * 5, others)
  }
  return waitInPlace(s, delta, () => { s.index = nextIdx })
}