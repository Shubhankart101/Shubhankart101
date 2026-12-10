// Camera spots for the desk. Navigation is a focus stack: each spot knows its parent,
// so Back/Esc always steps up exactly one level (CRT → Console → Desk → Page).
export const SPOTS = {
  desk: { label: 'The desk', parent: null, position: [0, 1.52, 2.55], target: [0.05, 0.7, -0.3] },
  mac: { label: 'My Macintosh', parent: 'desk', position: [0, 0.435, 0.59], target: [0, 0.385, 0.085] },
  rack: { label: 'Project disks', parent: 'desk', position: [0.42, 0.5, 0.52], target: [0.6, 0.12, -0.16] },
  games: { label: 'Games', parent: 'desk', position: [-0.6, 0.62, 0.95], target: [-0.98, 0.14, -0.05] },
  crt: { label: 'The CRT', parent: 'games', position: [-0.98, 0.235, 0.13], target: [-0.98, 0.21, -0.22] },
  rolodex: { label: 'Rolodex', parent: 'desk', position: [0.79, 0.31, 0.6], target: [0.98, 0.15, 0.16] },
  radio: { label: 'Radio', parent: 'desk', position: [-0.98, 0.5, 0.04], target: [-0.98, 0.455, -0.39] },
  shelf: { label: 'The shelf', parent: 'desk', position: [1.0, 0.9, 0.72], target: [1.4, 0.72, -0.44] },
  mainframe: { label: 'The Mainframe', parent: 'desk', position: [-1.02, 0.5, 0.36], target: [-1.66, 0.31, -0.34] },
  calendar: { label: 'Desk Watch & Calendar', parent: 'desk', position: [-0.36, 0.24, 0.62], target: [-0.485, 0.078, 0.19] },
  wallclock: { label: 'Wall Watch & Calendar', parent: 'desk', position: [-0.348, 1.055, -0.12], target: [-0.348, 1.045, -0.804] },
}

// Site mode: the camera follows the section being read.
export const BEAT_SPOT = {
  home: 'desk',
  work: 'rack',
  approach: 'desk',
  github: 'mac',
  experience: 'mac',
  credentials: 'shelf',
  spotify: 'games',
  contact: 'rolodex',
}

export function pathTo(id) {
  const path = []
  for (let current = SPOTS[id] ? id : 'desk'; current; current = SPOTS[current].parent) path.unshift(current)
  return path
}

export function computeCameraFraming(spotId, aspect) {
  const safeAspect = Math.max(0.25, Number(aspect) || 1)
  const fov = safeAspect < 0.95 ? Math.min(56, 40 + (0.95 - safeAspect) * 32) : 40
  const maxPull = spotId === 'mac' ? 1.75 : spotId === 'desk' ? 1.55 : 1.7
  const ratio = spotId === 'mac' ? 0.82 : spotId === 'desk' ? 0.98 : (spotId === 'wallclock' || spotId === 'calendar') ? 0.88 : 1.02
  const pullBack = Math.min(maxPull, Math.max(1, ratio / safeAspect))
  return { fov, pullBack }
}

export const PROP_HIT_SCALE = 1.25
export const CONTAINER_SPOTS = ['mac', 'rack', 'games', 'crt', 'shelf', 'radio', 'rolodex', 'mainframe', 'calendar', 'wallclock']

export function isPropInteractive(mode, top, { enabled = true, child = false } = {}) {
  return mode === 'explore' && Boolean(enabled) && (Boolean(child) || !CONTAINER_SPOTS.includes(top))
}

export function isMacScreenVisible(mode, top) {
  return mode === 'explore' && top === 'mac'
}

export const LAMP_HITBOX = {
  position: [-0.62, 0, -0.5],
  hit: [0.24, 0.62, 0.2],
  hitAt: [0.1, 0.36, 0.04],
  bubbleAt: [0.22, 0.86, 0.1],
}

const stopPropagation = (event) => event.stopPropagation()

export const htmlScreenEventHandlers = {
  onClick: stopPropagation,
  onContextMenu: stopPropagation,
  onDoubleClick: stopPropagation,
  onPointerCancel: stopPropagation,
  onPointerDown: stopPropagation,
  onPointerUp: stopPropagation,
  onPointerMove: stopPropagation,
}

export function focusReducer(stack, action) {
  switch (action.type) {
    case 'focus': {
      if (stack.at(-1) === action.id) return stack
      return pathTo(action.id)
    }
    case 'back':
      return stack.length > 1 ? stack.slice(0, -1) : stack
    case 'reset':
      return ['desk']
    default:
      return stack
  }
}

// Your hands rest on the keyboard and mouse whenever you're sitting at the 3D desk.
export function shouldShowHands(mode) {
  return mode === 'explore'
}
