// Floor plan for the colleagues behind the cubicle: walker routes plus everything they must not walk through.
// Coordinates are floor-plane x/z in scene units (the same as the meshes in OfficeLife.jsx and Room.jsx).

export const BODY_RADIUS = 0.18

// Axis-aligned footprints [xMin, xMax, zMin, zMax].
export const OBSTACLE_RECTS = [
  // Colleagues are about 0.6 wide at the shoulders, so keep their arms off my cubicle's back wall.
  { id: 'my-cubicle', rect: [-2.09, 1.89, -0.88, 3], pad: 0.24 },
  { id: 'low-partition-a', rect: [-2.915, 0.515, -2.4375, -2.3625] },
  { id: 'low-partition-b', rect: [1.085, 3.715, -2.0375, -1.9625] },
  // Raised neighbour decks (incl. the access step on the first one).
  { id: 'deck-west', rect: [-1.775, 0.09, -3.42, -2.1] },
  { id: 'deck-east', rect: [0.125, 1.775, -3.42, -2.1] },
  { id: 'printer', rect: [1.81, 2.55, -3.04, -2.46] },
  { id: 'water-cooler', rect: [2.61, 2.99, -2.99, -2.61] },
  { id: 'window-wall', rect: [-4.5, 4.5, -3.7, -3.5] },
]

export const OBSTACLE_CIRCLES = [{ id: 'plant', x: -2.58, z: -3.22, r: 0.24 }]

export const PRINTER_POSITION = [2.18, -2.75]
export const NEIGHBOR_DESKS = [-0.95, 0.95]

export const WALKER_ALEX_PATH = [
  { x: -2.45, z: -1.34, pauseSec: 1.6, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 0.6, z: -1.34, pauseSec: 2.2, lookYaw: Math.PI - 0.2, action: 'clipboard' },
  { x: 0.95, z: -1.34, pauseSec: 0.3, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 2.4, z: -1.33, pauseSec: 2.4, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: -0.4, z: -1.33, pauseSec: 1.4, lookYaw: -Math.PI / 2, action: 'clipboard' },
]

export const WALKER_MAYA_PATH = [
  { x: 2.3, z: -1.33, pauseSec: 2.6, lookYaw: Math.PI - 0.6, action: 'coffee' },
  { x: 0.75, z: -1.32, pauseSec: 1.2, lookYaw: -Math.PI / 2, action: 'coffee' },
  { x: -1.5, z: -1.32, pauseSec: 2.4, lookYaw: Math.PI, action: 'coffee' },
  { x: -2.25, z: -1.33, pauseSec: 2.0, lookYaw: -Math.PI / 2, action: 'coffee' },
  { x: 0.2, z: -1.33, pauseSec: 1.4, lookYaw: Math.PI / 2, action: 'coffee' },
]

export const WALKER_PRIYA_PATH = [
  { x: -2.7, z: -1.33, pauseSec: 2.1, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: -0.1, z: -1.33, pauseSec: 1.8, lookYaw: Math.PI, action: 'clipboard' },
  { x: 0.3, z: -1.55, pauseSec: 0.6, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 0.85, z: -1.33, pauseSec: 0.4, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 1.6, z: -1.33, pauseSec: 2.5, lookYaw: Math.PI / 2, action: 'clipboard' },
]

export const LATE_ENGINEER_PATH = [
  { x: -2.1, z: -2.75, pauseSec: 3.0, lookYaw: Math.PI, action: 'window' },
  { x: -3.3, z: -2.7, pauseSec: 0.2, lookYaw: -Math.PI / 2, action: 'phone' },
  { x: -3.1, z: -1.33, pauseSec: 0.4, lookYaw: Math.PI / 2, action: 'phone' },
  { x: 0.7, z: -1.32, pauseSec: 2.4, lookYaw: -Math.PI + 0.3, action: 'phone' },
  { x: -3.15, z: -1.34, pauseSec: 0.3, lookYaw: -Math.PI / 2, action: 'phone' },
  { x: -3.35, z: -2.75, pauseSec: 0.2, lookYaw: Math.PI / 2, action: 'phone' },
]

export const LATE_ELENA_PATH = [
  { x: 0.72, z: -1.33, pauseSec: 2.2, lookYaw: Math.PI - 0.2, action: 'clipboard' },
  { x: 1.0, z: -1.34, pauseSec: 0.2, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 2.4, z: -1.33, pauseSec: 0.3, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 4.0, z: -1.75, pauseSec: 0.3, lookYaw: Math.PI, action: 'clipboard' },
  { x: 4.0, z: -2.25, pauseSec: 0.2, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: 2.18, z: -2.25, pauseSec: 2.6, lookYaw: Math.PI, action: 'printer' },
  { x: 4.05, z: -2.28, pauseSec: 0.2, lookYaw: Math.PI / 2, action: 'clipboard' },
  { x: 4.05, z: -1.7, pauseSec: 0.3, lookYaw: 0, action: 'clipboard' },
  { x: 2.4, z: -1.34, pauseSec: 0.2, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: 0.9, z: -1.34, pauseSec: 0.2, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: -1.45, z: -1.33, pauseSec: 2.0, lookYaw: -Math.PI / 2, action: 'coffee' },
]

export const WALKER_MARCUS_PATH = [
  { x: 1.95, z: -1.34, pauseSec: 1.8, lookYaw: Math.PI - 0.3, action: 'clipboard' },
  { x: 0.3, z: -1.33, pauseSec: 1.2, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: -1.6, z: -1.35, pauseSec: 2.4, lookYaw: Math.PI, action: 'coffee' },
  { x: 0.65, z: -1.34, pauseSec: 1.6, lookYaw: Math.PI / 2, action: 'clipboard' },
]

// Far side: window, then round the end of partition B to the printer.
export const WALKER_JEN_PATH = [
  { x: 3.2, z: -3.2, pauseSec: 2.0, lookYaw: Math.PI, action: 'window' },
  { x: 3.3, z: -2.26, pauseSec: 0.3, lookYaw: -Math.PI / 2, action: 'clipboard' },
  { x: 2.18, z: -2.25, pauseSec: 2.2, lookYaw: Math.PI, action: 'printer' },
  { x: 3.35, z: -2.3, pauseSec: 0.3, lookYaw: Math.PI / 2, action: 'clipboard' },
]

// Pairs of colleagues chatting in the aisle, shifting their weight between two nearby spots.
export const CHAT_A_PATH = [
  { x: -2.55, z: -1.95, pauseSec: 7.5, lookYaw: Math.PI / 2, action: 'chat' },
  { x: -2.5, z: -1.88, pauseSec: 6.0, lookYaw: Math.PI / 2 + 0.2, action: 'chat' },
]
export const CHAT_B_PATH = [
  { x: -2.0, z: -1.98, pauseSec: 6.8, lookYaw: -Math.PI / 2, action: 'chat' },
  { x: -2.05, z: -1.9, pauseSec: 8.2, lookYaw: -Math.PI / 2 - 0.2, action: 'chat' },
]
export const CHAT_C_PATH = [
  { x: 1.25, z: -1.74, pauseSec: 8.0, lookYaw: Math.PI / 2, action: 'chat' },
  { x: 1.2, z: -1.72, pauseSec: 6.5, lookYaw: Math.PI / 2 - 0.2, action: 'chat' },
]
export const CHAT_D_PATH = [
  { x: 1.85, z: -1.74, pauseSec: 7.2, lookYaw: -Math.PI / 2, action: 'chat' },
  { x: 1.9, z: -1.72, pauseSec: 7.6, lookYaw: -Math.PI / 2 + 0.2, action: 'chat' },
]
export const CHAT_E_PATH = [
  { x: -1.15, z: -1.79, pauseSec: 6.4, lookYaw: Math.PI / 2, action: 'chat' },
  { x: -1.2, z: -1.76, pauseSec: 7.8, lookYaw: Math.PI / 2 + 0.15, action: 'chat' },
]
export const CHAT_F_PATH = [
  { x: -0.55, z: -1.79, pauseSec: 7.0, lookYaw: -Math.PI / 2, action: 'chat' },
  { x: -0.5, z: -1.76, pauseSec: 6.0, lookYaw: -Math.PI / 2 - 0.15, action: 'chat' },
]

// Someone doing the rounds of the aisle with papers.
export const WALKER_NINA_PATH = [
  { x: 2.4, z: -1.33, pauseSec: 1.6, lookYaw: Math.PI, action: 'clipboard' },
  { x: 0.2, z: -1.32, pauseSec: 2.0, lookYaw: Math.PI, action: 'clipboard' },
  { x: -2.5, z: -1.34, pauseSec: 1.8, lookYaw: Math.PI, action: 'clipboard' },
  { x: 0.4, z: -1.33, pauseSec: 1.4, lookYaw: Math.PI, action: 'clipboard' },
]

export const CHAT_PATHS = [CHAT_A_PATH, CHAT_B_PATH, CHAT_C_PATH, CHAT_D_PATH, CHAT_E_PATH, CHAT_F_PATH]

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

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax
  const dz = bz - az
  const len2 = dx * dx + dz * dz
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

/** True if a body of `radius` standing at (x, z) overlaps furniture, partitions or walls. */
export function isBlocked(x, z, radius = BODY_RADIUS) {
  for (const { rect: [x0, x1, z0, z1], pad = 0 } of OBSTACLE_RECTS) {
    const r = radius + pad
    if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return true
  }
  return OBSTACLE_CIRCLES.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + radius)
}

/** Obstacles a straight walk from a to b would clip (sampled every 2 cm). */
export function segmentCollisions(a, b, radius = BODY_RADIUS) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.02))
  for (let i = 0; i <= steps; i += 1) {
    const x = a.x + ((b.x - a.x) * i) / steps
    const z = a.z + ((b.z - a.z) * i) / steps
    if (isBlocked(x, z, radius)) return { x, z }
  }
  return null
}

// Cubicle boards an arm (or the clipboard, mug or phone in its hand) must never poke through.
const ARM_BLOCKERS = OBSTACLE_RECTS.filter((o) => o.id === 'my-cubicle' || o.id.startsWith('low-partition'))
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

/** Closest a route comes to a standing spot (e.g. someone chatting). */
export function routeClearance(path, spot) {
  let best = Infinity
  path.forEach((a, i) => {
    const b = path[(i + 1) % path.length]
    best = Math.min(best, distToSegment(spot.x, spot.z, a.x, a.z, b.x, b.z))
  })
  return best
}
