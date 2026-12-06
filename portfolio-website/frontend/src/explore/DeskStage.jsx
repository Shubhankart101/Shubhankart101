import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BEAT_SPOT, computeCameraFraming, focusReducer, SPOTS } from './focus.js'
import { CARTS, GameCorner } from './GameCorner.jsx'
import { DeskContext } from './kit.jsx'
import { FloppyRack, Keyboard, Macintosh, Mouse, RACK_SIZE } from './Macintosh.jsx'
import { Rolodex } from './Rolodex.jsx'
import { Radio } from './Radio.jsx'
import { useSpotifyRadio } from './useSpotifyRadio.js'
import { Cube, Headphones, Lamp, Lights, Mug, Phone, Room, Shelf } from './Room.jsx'
import { sound } from './sound.js'
import { about } from './content.js'
import { isFeatured } from './featured.js'
import './explore.css'

// Everything on the old page has a home on the desk; the index makes each one discoverable.
const INDEX = [
  { label: 'About me', hint: 'Nameplate', app: 'about' },
  { label: 'Projects', hint: 'Floppy rack', spot: 'rack' },
  { label: 'All projects', hint: 'Mac', app: 'projects' },
  { label: 'Approach', hint: 'DevOps poster', app: 'approach' },
  { label: 'GitHub stats', hint: 'Mac', app: 'github' },
  { label: 'Career', hint: 'Mac', app: 'career' },
  { label: 'Credentials', hint: 'Shelf binders', app: 'credentials' },
  { label: 'Music', hint: 'Radio on the TV', spot: 'radio' },
  { label: 'Contact', hint: 'Rolodex', spot: 'rolodex' },
  { label: 'Write to me', hint: 'Desk phone', app: 'mail' },
  { label: 'Games', hint: 'Console', spot: 'games' },
  { label: 'Terminal', hint: 'Mac', app: 'terminal' },
]

const CAPTIONS = {
  desk: 'Click anything on the desk',
  mac: 'Focused on the Mac',
  rack: 'Pick a disk: it flies into the Mac',
  games: 'Put a cartridge in the console',
  crt: 'Playing on the CRT',
  rolodex: 'Flip through the Rolodex',
  shelf: 'Desk toys: poke them',
  radio: 'Tuned in to my Spotify rotation',
}

const HINTS = {
  desk: 'Hover to see what things are · click to fly in · Esc steps back',
  mac: 'Click an icon to select, again to open · drag title bars · double-click a title bar to roll it up',
  rack: 'Hover a disk to lift it · click to load it into the Mac',
  games: 'Click a cartridge to put it in · click the CRT to play',
  crt: 'Arrows / WASD to move · Space to start · Esc pauses, Esc again leaves',
  rolodex: 'Click the tabs to flip cards',
  shelf: 'The rocket wiggles, the planet jumps, the robot is a doorway',
  radio: 'Press ▶ on the radio to listen · ◀◀ ▶▶ change station · it keeps playing while you explore',
}

function CameraRig({ spotId, mode }) {
  const { camera, size, invalidate, pointer } = useThree()
  const goalPosition = useMemo(() => new THREE.Vector3(), [])
  const goalTarget = useMemo(() => new THREE.Vector3(), [])
  const target = useRef(new THREE.Vector3(...SPOTS.desk.target))
  const stableAspect = useRef(null)

  useEffect(() => { invalidate() }, [spotId, size.width, size.height, invalidate])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const spot = SPOTS[spotId] ?? SPOTS.desk
    const rawAspect = size.width / Math.max(1, size.height)
    const typingInDesk = size.width <= 768 && typeof document !== 'undefined' && document.activeElement?.matches?.('input, textarea, select')
    if (!typingInDesk || stableAspect.current === null) stableAspect.current = rawAspect
    const aspect = stableAspect.current
    const { fov: targetFov, pullBack } = computeCameraFraming(spotId, aspect)
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = targetFov
      camera.updateProjectionMatrix()
    }
    goalTarget.fromArray(spot.target)
    goalPosition.fromArray(spot.position).sub(goalTarget).multiplyScalar(pullBack).add(goalTarget)
    if (mode === 'explore' && spotId === 'desk') {
      goalPosition.x += pointer.x * 0.12
      goalPosition.y += pointer.y * 0.06
    }
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPosition.x, 3.2, delta)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPosition.y, 3.2, delta)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPosition.z, 3.2, delta)
    target.current.x = THREE.MathUtils.damp(target.current.x, goalTarget.x, 3.6, delta)
    target.current.y = THREE.MathUtils.damp(target.current.y, goalTarget.y, 3.6, delta)
    target.current.z = THREE.MathUtils.damp(target.current.z, goalTarget.z, 3.6, delta)
    camera.lookAt(target.current)
    if (camera.position.distanceTo(goalPosition) > 0.001 || target.current.distanceTo(goalTarget) > 0.001) invalidate()
  })
  return null
}

function Scene({ spotId, mode }) {
  return (
    <>
      <color attach="background" args={['#0f0e0d']} />
      <CameraRig spotId={spotId} mode={mode} />
      <Lights />
      <Room />
      <Lamp />
      <Shelf />
      <Mug />
      <Phone />
      <Cube />
      <Headphones />
      <Macintosh />
      <Keyboard />
      <Mouse />
      <FloppyRack />
      <GameCorner />
      <Rolodex />
      <Radio />
    </>
  )
}

export function TouchHud({
  top,
  cart,
  projects,
  browserSlug,
  radio,
  onInsertCart,
  onFocusCrt,
  onInsertDisk,
  onOpenApp,
  crtControlRef,
}) {
  return (
    <>
      {top === 'games' && (
        <div className="hud-touch-bar hud-touch-only" role="group" aria-label="Cartridge controls">
          {CARTS.map((item) => (
            <button key={item.id} type="button" className={`hud-btn${cart === item.id ? ' is-active' : ''}`} onClick={() => onInsertCart(item.id)}>
              {item.title}
            </button>
          ))}
          <button type="button" className="hud-btn" onClick={onFocusCrt}>Focus CRT →</button>
        </div>
      )}
      {top === 'crt' && (
        <div className="hud-crt-pad hud-touch-only" role="group" aria-label="Touch game controller">
          {cart === 'snake' ? (
            <div className="hud-dpad">
              <button type="button" className="hud-btn hud-dpad-up" onPointerDown={() => crtControlRef.current?.turn(0, -1)} aria-label="Move up">▲</button>
              <button type="button" className="hud-btn hud-dpad-left" onPointerDown={() => crtControlRef.current?.turn(-1, 0)} aria-label="Move left">◀</button>
              <button type="button" className="hud-btn hud-dpad-right" onPointerDown={() => crtControlRef.current?.turn(1, 0)} aria-label="Move right">▶</button>
              <button type="button" className="hud-btn hud-dpad-down" onPointerDown={() => crtControlRef.current?.turn(0, 1)} aria-label="Move down">▼</button>
            </div>
          ) : cart === 'bricks' ? (
            <div className="hud-paddle-keys">
              <button
                type="button"
                className="hud-btn"
                onPointerDown={() => crtControlRef.current?.setPaddle(true, false)}
                onPointerUp={() => crtControlRef.current?.setPaddle(false, false)}
                onPointerCancel={() => crtControlRef.current?.setPaddle(false, false)}
                onPointerLeave={() => crtControlRef.current?.setPaddle(false, false)}
                aria-label="Move left"
              >
                ◀ Left
              </button>
              <button
                type="button"
                className="hud-btn"
                onPointerDown={() => crtControlRef.current?.setPaddle(false, true)}
                onPointerUp={() => crtControlRef.current?.setPaddle(false, false)}
                onPointerCancel={() => crtControlRef.current?.setPaddle(false, false)}
                onPointerLeave={() => crtControlRef.current?.setPaddle(false, false)}
                aria-label="Move right"
              >
                Right ▶
              </button>
            </div>
          ) : null}
          <div className="hud-pad-actions">
            {cart && (
              <button type="button" className="hud-btn hud-btn-primary" onClick={() => crtControlRef.current?.pressStart()} aria-label="Start or pause game">
                Start / Pause
              </button>
            )}
            {!cart && CARTS.map((item) => (
              <button key={item.id} type="button" className="hud-btn" onClick={() => onInsertCart(item.id)}>
                Load {item.title}
              </button>
            ))}
          </div>
        </div>
      )}
      {top === 'rack' && (
        <div className="hud-disk-tray hud-touch-only" role="group" aria-label="Featured project disks">
          {projects.slice(0, RACK_SIZE).map((project) => (
            <button
              key={project.slug}
              type="button"
              className={`hud-btn${browserSlug === project.slug ? ' is-active' : ''}`}
              onClick={() => onInsertDisk(project.slug)}
            >
              {project.title}
            </button>
          ))}
        </div>
      )}
      {top === 'radio' && radio && (
        <div className="hud-touch-bar hud-touch-only" role="group" aria-label="Radio controls">
          <button type="button" className="hud-btn" onClick={() => radio.tune(-1)} aria-label="Previous station">◀◀</button>
          <button type="button" className="hud-btn hud-btn-primary" onClick={radio.togglePlay} aria-label={radio.paused ? 'Play radio' : 'Pause radio'}>
            {radio.paused ? '▶ Play' : '❚❚ Pause'}
          </button>
          <button type="button" className="hud-btn" onClick={() => radio.tune(1)} aria-label="Next station">▶▶</button>
          {radio.track && <span className="hud-radio-track">{radio.track.name}</span>}
        </div>
      )}
      {top === 'mac' && (
        <div className="hud-touch-bar hud-touch-only" role="group" aria-label="Quick Mac apps">
          {[
            ['projects', 'Projects'],
            ['career', 'Career'],
            ['mail', 'Mail'],
            ['terminal', 'Terminal'],
            ['resume', 'Resume'],
          ].map(([id, label]) => (
            <button key={id} type="button" className="hud-btn" onClick={() => onOpenApp(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export default function DeskStage({ mode, beat, projects: allProjects, profile, resumeUrl, onEnterExplore, onExitExplore, onOpenClassic, onLogOff }) {
  const projects = useMemo(() => allProjects.filter((project) => isFeatured(project.slug)), [allProjects])
  const [stack, dispatch] = useReducer(focusReducer, ['desk'])
  const [hovered, setHoveredState] = useState(null)
  const [lampOn, setLampOn] = useState(true)
  const [muted, setMuted] = useState(sound.isMuted())
  const [browserSlug, setBrowserSlug] = useState(null)
  const [flying, setFlying] = useState(null)
  const [cart, setCart] = useState(null)
  const [macRequest, setMacRequest] = useState(null)
  const [indexOpen, setIndexOpen] = useState(() => typeof window === 'undefined' || window.innerWidth > 760)
  const radio = useSpotifyRadio()
  const [intro, setIntro] = useState(false)
  const hoveredRef = useRef(null)
  const clearToken = useRef(0)
  const flyingRef = useRef(null)
  const escapeRef = useRef(() => false)
  const crtControlRef = useRef(null)
  const requestSeqRef = useRef(0)
  const timers = useRef([])
  const top = stack.at(-1)
  const spotId = mode === 'explore' ? top : (BEAT_SPOT[beat] ?? 'desk')

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
  }, [])

  const later = useCallback((fn, ms) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((item) => item !== id)
      fn()
    }, ms)
    timers.current.push(id)
  }, [])
  useEffect(() => clearTimers, [clearTimers])
  useEffect(() => sound.subscribe(setMuted), [])

  useEffect(() => {
    if (mode !== 'explore') {
      clearTimers()
      flyingRef.current = null
      setFlying(null)
      hoveredRef.current = null
      setHoveredState(null)
      return undefined
    }
    dispatch({ type: 'reset' })
    setIntro(true)
    const timer = window.setTimeout(() => setIntro(false), 4200)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.clearTimeout(timer); document.body.style.overflow = previousOverflow }
  }, [mode, clearTimers])

  // Props can vanish or be disabled under the pointer when the camera moves (e.g. a disk entering the drive).
  useEffect(() => {
    hoveredRef.current = null
    setHoveredState(null)
    if (top !== 'desk') setIndexOpen(false)
  }, [top])

  const back = useCallback(() => {
    if (stack.length > 1) { sound.back(); dispatch({ type: 'back' }) } else onExitExplore?.()
  }, [stack.length, onExitExplore])

  useEffect(() => {
    if (mode !== 'explore') return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (escapeRef.current()) return
      back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, back])

  const insertDisk = useCallback((slug) => {
    if (flyingRef.current) return
    dispatch({ type: 'focus', id: 'mac' })
    setBrowserSlug(null)
    const onRack = projects.slice(0, RACK_SIZE).some((project) => project.slug === slug)
    if (!onRack) { sound.floppy(); later(() => setBrowserSlug(slug), 900); return }
    const flight = { slug, start: performance.now() / 1000 }
    flyingRef.current = flight
    setFlying(flight)
    later(() => sound.floppy(), 760)
    later(() => { flyingRef.current = null; setFlying(null); setBrowserSlug(slug) }, 1750)
  }, [projects, later])

  const insertCart = useCallback((id) => {
    sound.blip(520)
    setCart(id)
    later(() => dispatch({ type: 'focus', id: 'crt' }), 700)
  }, [later])

  const openApp = useCallback((id) => {
    dispatch({ type: 'focus', id: 'mac' })
    requestSeqRef.current += 1
    setMacRequest({ id, n: requestSeqRef.current })
  }, [])

  const goTo = useCallback((entry) => {
    sound.click()
    if (entry.app) openApp(entry.app)
    else dispatch({ type: 'focus', id: entry.spot })
  }, [openApp])

  const desk = {
    mode,
    spot: spotId,
    top: mode === 'explore' ? top : null,
    hovered,
    setHovered(next) {
      clearToken.current += 1
      if (hoveredRef.current?.id === next.id) return
      hoveredRef.current = next
      sound.hover()
      setHoveredState(next)
    },
    clearHovered(id) {
      const token = ++clearToken.current
      queueMicrotask(() => {
        if (token !== clearToken.current || hoveredRef.current?.id !== id) return
        hoveredRef.current = null
        setHoveredState(null)
      })
    },
    focus: (id) => dispatch({ type: 'focus', id }),
    back,
    lampOn,
    toggleLamp: () => { sound.lamp(); setLampOn((value) => !value) },
    muted,
    toggleMute: () => sound.setMuted(!sound.isMuted()),
    projects,
    profile,
    resumeUrl,
    browserSlug,
    eject: () => setBrowserSlug(null),
    flying,
    insertDisk,
    cart,
    insertCart,
    macRequest,
    openApp,
    radio,
    escapeRef,
    crtControlRef,
  }

  return (
    <div
      className={`stage stage-${mode}${hovered ? ' is-pointing' : ''}`}
      onClick={mode === 'site' ? onEnterExplore : undefined}
      role={mode === 'site' ? 'button' : undefined}
      tabIndex={mode === 'site' ? 0 : undefined}
      aria-label={mode === 'site' ? 'Take the desk for a spin' : undefined}
      onKeyDown={mode === 'site' ? (event) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), onEnterExplore()) : undefined}
    >
      <Canvas
        shadows
        dpr={[1, 1.75]}
        frameloop={mode === 'explore' ? 'always' : 'demand'}
        camera={{ fov: 40, near: 0.02, far: 20, position: SPOTS.desk.position }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => { hoveredRef.current = null; setHoveredState(null) }}
      >
        <DeskContext.Provider value={desk}>
          <Scene spotId={spotId} mode={mode} />
        </DeskContext.Provider>
      </Canvas>

      {mode === 'site' && <p className="stage-site-hint"><span aria-hidden="true" />The desk · click to take it for a spin</p>}

      <div className="radio-player-host" aria-hidden="true"><div ref={radio.hostRef} /></div>

      {mode === 'explore' && (
        <div className="hud">
          <div className="hud-top">
            {onExitExplore && <button type="button" className="hud-btn" onClick={onExitExplore}>← Back to site</button>}
            <ol className="hud-crumbs" aria-label="Where you are">
              {stack.map((id) => <li key={id}>{SPOTS[id].label}</li>)}
            </ol>
            <div className="hud-right">
              {onOpenClassic && (
                <button type="button" className="hud-btn hud-view-switch" onClick={() => { sound.back(); onOpenClassic() }} aria-label="Switch to legacy view">
                  ← Legacy view
                </button>
              )}
              <button type="button" className="hud-btn" onClick={back} disabled={stack.length < 2}>Back<span className="hud-btn-kbd"> · Esc</span></button>
              <button type="button" className="hud-btn" aria-pressed={!muted} onClick={desk.toggleMute}>{muted ? 'Sound off' : 'Sound on'}</button>
              <button type="button" className="hud-btn" aria-pressed={lampOn} onClick={desk.toggleLamp}>{lampOn ? 'Lamp on' : 'Lamp off'}</button>
              {onLogOff && <button type="button" className="hud-btn" onClick={() => { sound.back(); onLogOff() }}>Log off</button>}
            </div>
          </div>
          <nav className={`hud-index${indexOpen ? ' is-open' : ''}`} aria-label="Desk index">
            <button type="button" className="hud-index-head" aria-expanded={indexOpen} onClick={() => { sound.blip(); setIndexOpen((open) => !open) }}>
              <strong>{about.name}</strong>
              <span>{about.role} · {about.location}</span>
              <i aria-hidden="true">{indexOpen ? '–' : '+'}</i>
            </button>
            {indexOpen && (
              <>
                <ul>
                  {INDEX.map((entry) => (
                    <li key={entry.label}>
                      <button type="button" onClick={() => goTo(entry)}>{entry.label}<span>{entry.hint}</span></button>
                    </li>
                  ))}
                  <li><a href={resumeUrl} download>Resume (PDF)<span>download</span></a></li>
                  {onOpenClassic && <li><button type="button" onClick={() => { sound.back(); onOpenClassic() }}>Legacy view<span>classic page</span></button></li>}
                </ul>
                <p className="hud-index-foot">Or just click things on the desk.</p>
              </>
            )}
          </nav>
          {intro && <p className="hud-intro">Hover anything, click to fly in, Esc to step back.</p>}
          {top === 'radio' && radio.preview && (
            <button type="button" className="hud-btn hud-spotify" onClick={radio.signIn}>Playing 30-second previews · Log in to Spotify for full songs ↗</button>
          )}
          <TouchHud
            top={top}
            cart={cart}
            projects={projects}
            browserSlug={browserSlug}
            radio={radio}
            onInsertCart={insertCart}
            onFocusCrt={() => dispatch({ type: 'focus', id: 'crt' })}
            onInsertDisk={insertDisk}
            onOpenApp={openApp}
            crtControlRef={crtControlRef}
          />
          <p className={`hud-caption${top !== 'desk' ? ' is-touch-hidden' : ''}`}><span aria-hidden="true" />{hovered ? `Hover: ${hovered.name}` : CAPTIONS[top]}</p>
          <p className="hud-hint">{HINTS[top]}</p>
        </div>
      )}
    </div>
  )
}
