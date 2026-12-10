import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DeskContext, stepCameraRig } from './deskHooks.js'
import { BEAT_SPOT, focusReducer, SPOTS } from './focus.js'
import { CARTS } from './games.js'
import { GameCorner } from './GameCorner.jsx'
import { FloppyRack, Keyboard, Macintosh, Mouse, RACK_SIZE } from './Macintosh.jsx'
import { Rolodex } from './Rolodex.jsx'
import { Radio } from './Radio.jsx'
import { DeskHands } from './DeskHands.jsx'
import { useSpotifyRadio } from './useSpotifyRadio.js'
import { useSovietRadio } from './useSovietRadio.js'
import { Cube, DeskCalendarAndClock, Headphones, Lamp, Lights, Mainframe, Mug, Phone, PHONE_RING_EVENT, Room, Shelf } from './Room.jsx'
import { getIncidentScenario, getNextIncidentScenarioId, INCIDENT_SCENARIOS } from './incidents.js'
import { GOLDEN_DISK_PROJECT, hasAllSecrets, readUnlockedSecrets, resolveTimePeriod, TIME_MODES, unlockSecret, WEATHER_MODES } from './secrets.js'
import { sound } from './sound.js'
import { getSaverDelay } from './screensaverModes.js'
import { copySceneLink, detectQualityTier, getSkylineFxEnabled, setSkylineFxEnabled, setSkylineLowFx, useCity, useReducedMotion, useSkylineFx } from './scenePrefs.js'
import { about } from './content.js'
import { isFeatured } from './featured.js'
import './explore.css'

const SovietScreensaver = lazy(() => import('./SovietScreensaver.jsx').then((m) => ({ default: m.SovietScreensaver })))

const KEYBOARD_SPOTS = {
  0: 'desk',
  1: 'mac',
  2: 'rack',
  3: 'games',
  4: 'crt',
  5: 'rolodex',
  6: 'radio',
  7: 'shelf',
  8: 'mainframe',
  9: 'wallclock',
}

// Everything on the old page has a home on the desk; the index makes each one discoverable.
const INDEX = [
  { label: 'About me', hint: 'Nameplate', app: 'about' },
  { label: 'Projects', hint: 'Floppy rack', spot: 'rack' },
  { label: 'All projects', hint: 'Mac', app: 'projects' },
  { label: 'Approach', hint: 'DevOps poster', app: 'approach' },
  { label: 'Mainframe', hint: 'Outage simulator', spot: 'mainframe' },
  { label: 'GitHub stats', hint: 'Mac', app: 'github' },
  { label: 'Career', hint: 'Mac', app: 'career' },
  { label: 'Credentials', hint: 'Shelf binders', app: 'credentials' },
  { label: 'Music', hint: 'Radio on the TV', spot: 'radio' },
  { label: 'Contact', hint: 'Rolodex', spot: 'rolodex' },
  { label: 'Wall Watch & IST', hint: 'Station dial & calendar', spot: 'wallclock' },
  { label: 'Calendar & IST', hint: 'Desk flip cal & watch', spot: 'calendar' },
  { label: 'Write to me', hint: 'Black IP phone (right)', app: 'mail' },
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
  'mainframe-moscow': 'ЕС ЭВМ ЕС-1045 · Soviet Ryad-series mainframe · simulate live-site outages',
  'radio-moscow': 'Радио «Маяк» · Soviet songs only, western music is banned',
  mainframe: 'ES-1840 Mainframe · simulate live-site outages',
  calendar: 'Today in IST (Asia/Kolkata) · auto-flips at 00:00 IST',
  wallclock: 'Station dial watch, digital IST readout & wall calendar',
}

const HINTS = {
  desk: 'Hover to look · 1–9 jump spots · M mute · L lamp · I Soviet screensaver · Esc backs out',
  mac: 'Click an icon to select, again to open · drag title bars · double-click a title bar to roll it up',
  rack: 'Hover a disk to lift it · click to load it into the Mac',
  games: 'Click a cartridge to put it in · click the CRT to play',
  crt: 'Arrows / WASD to move · Space start/action · P pause · Esc leaves',
  rolodex: 'Click the tabs to flip cards',
  shelf: 'The rocket wiggles, the planet jumps, the robot is a doorway',
  radio: 'Press ▶ on the radio to listen · ◀◀ ▶▶ change station · it keeps playing while you explore',
  'radio-moscow': 'Press ▶ to listen · ◀◀ ▶▶ change song · set the volume below · it keeps playing while you explore',
  mainframe: 'Click the front CRT screen to open the 10-scenario simulator or inject an outage below',
  calendar: 'Live Indian Standard Time (+05:30) desk flip calendar, brass analog watch, and digital strip',
  wallclock: 'Live IST ticking station watch, digital readout, and wall calendar (press Esc to step back)',
}

function readInitialEnv() {
  const fallback = sound.getEnvironment?.() || { timeMode: 'auto', weatherMode: 'auto', weather: 'clear' }
  if (typeof window === 'undefined') {
    return { timeMode: fallback.timeMode || 'auto', weatherMode: fallback.weatherMode || 'auto', weather: fallback.weather || 'clear' }
  }
  try {
    const params = new URLSearchParams(window.location.search)
    const rawTime = params.get('time')?.toLowerCase()
    const rawWeather = params.get('weather')?.toLowerCase()
    const timeMode = rawTime && TIME_MODES.includes(rawTime) ? rawTime : (fallback.timeMode || 'auto')
    const weatherMode = rawWeather && WEATHER_MODES.includes(rawWeather) ? rawWeather : (fallback.weatherMode || 'auto')
    return { timeMode, weatherMode, weather: weatherMode === 'auto' ? (fallback.liveWeather || fallback.weather || 'clear') : weatherMode }
  } catch {
    return { timeMode: fallback.timeMode || 'auto', weatherMode: fallback.weatherMode || 'auto', weather: fallback.weather || 'clear' }
  }
}

function CameraRig({ spotId, mode, calm, lowFx }) {
  const { camera, size, invalidate, pointer } = useThree()
  const goalPosition = useMemo(() => new THREE.Vector3(), [])
  const goalTarget = useMemo(() => new THREE.Vector3(), [])
  const target = useRef(new THREE.Vector3(...SPOTS.desk.target))
  const stableAspect = useRef(null)

  useEffect(() => { invalidate() }, [spotId, size.width, size.height, invalidate])

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const rawAspect = size.width / Math.max(1, size.height)
    const typingInDesk = size.width <= 768 && typeof document !== 'undefined' && document.activeElement?.matches?.('input, textarea, select')
    if (!typingInDesk || stableAspect.current === null) stableAspect.current = rawAspect
    const aspect = stableAspect.current
    if (stepCameraRig(camera, target.current, goalPosition, goalTarget, spotId, mode, aspect, pointer, delta, clock.elapsedTime, calm, lowFx)) {
      invalidate()
    }
  })
  return null
}

// Drops to the low-quality tier after two consecutive slow windows (< ~26 fps) once startup has settled.
// Hidden tabs are ignored because the browser throttles them and would look slow.
function PerfGuard({ onSlow }) {
  const sample = useRef({ frames: 0, start: 0, slowWindows: 0, warmUntil: 0, done: false })
  useFrame(({ clock }) => {
    const current = sample.current
    if (current.done) return
    const now = clock.elapsedTime
    if (document.hidden) {
      current.frames = 0
      current.slowWindows = 0
      current.warmUntil = 0
      return
    }
    if (current.warmUntil === 0) current.warmUntil = now + 2.5
    if (now < current.warmUntil) return
    if (current.frames === 0) current.start = now
    current.frames += 1
    const elapsed = now - current.start
    if (elapsed < 3) return
    current.slowWindows = current.frames / elapsed < 26 ? current.slowWindows + 1 : 0
    current.frames = 0
    if (current.slowWindows >= 2) {
      current.done = true
      onSlow()
    }
  })
  return null
}

function Scene({ spotId, mode, calm, lowFx, onSlow }) {
  return (
    <>
      <color attach="background" args={['#0f0e0d']} />
      <CameraRig spotId={spotId} mode={mode} calm={calm} lowFx={lowFx} />
      {onSlow && <PerfGuard onSlow={onSlow} />}
      <Lights />
      <Room />
      <Lamp />
      <Shelf />
      <Mug />
      <DeskCalendarAndClock />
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
      <Mainframe />
      <DeskHands />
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
          ) : cart === 'bricks' || cart === 'ops' ? (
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

const SHORTCUTS = [
  ['T', 'Cycle time of day'], ['W', 'Cycle weather'], ['M', 'Mute / unmute'], ['L', 'Lamp on / off'],
  ['C', 'Copy a link to this scene'], ['V', 'Switch to the legacy view'], ['I', 'Start the screensaver'],
  ['Esc', 'Go back'], ['?', 'Show or hide this list'],
]

export function ShortcutsDialog({ onClose }) {
  const closeRef = useRef(null)
  useEffect(() => {
    const opener = document.activeElement
    closeRef.current?.focus()
    // Capture phase so Esc closes this dialog instead of also navigating the desk back.
    const onKey = (event) => {
      if (event.key === 'Tab') {
        event.preventDefault()
        closeRef.current?.focus()
        return
      }
      if (event.key !== 'Escape' && event.key !== '?') return
      event.preventDefault()
      event.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      if (opener instanceof HTMLElement && opener !== document.body) opener.focus()
    }
  }, [onClose])
  return (
    <div className="hud-help" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <h2>Keyboard shortcuts</h2>
      <dl>
        {SHORTCUTS.map(([key, label]) => (
          <div key={key}><dt><kbd>{key}</kbd></dt><dd>{label}</dd></div>
        ))}
      </dl>
      <button ref={closeRef} type="button" className="hud-btn" onClick={onClose}>Close</button>
    </div>
  )
}

export default function DeskStage({ mode, beat, projects: allProjects, profile, resumeUrl, initialApp = null, initialProject = null, onEnterExplore, onExitExplore, onOpenClassic, onLogOff, onShutDown }) {
  const [unlockedSecrets, setUnlockedSecrets] = useState(() => readUnlockedSecrets())
  const projects = useMemo(() => {
    const base = allProjects.filter((project) => isFeatured(project.slug))
    if (hasAllSecrets(unlockedSecrets) && !base.some((project) => project.slug === GOLDEN_DISK_PROJECT.slug)) {
      return [...base, GOLDEN_DISK_PROJECT]
    }
    return base
  }, [allProjects, unlockedSecrets])
  const [stack, dispatch] = useReducer(focusReducer, initialApp || initialProject ? ['desk', 'mac'] : ['desk'])
  const [hovered, setHoveredState] = useState(null)
  const [lampOn, setLampOn] = useState(true)
  const [env, setEnv] = useState(() => {
    const init = readInitialEnv()
    const current = sound.getEnvironment?.()
    return {
      timeMode: init.timeMode,
      timePeriod: resolveTimePeriod(init.timeMode),
      weatherMode: init.weatherMode,
      weather: init.weather,
      liveWeather: current?.liveWeather || 'clear',
      weatherMeta: current?.weatherMeta || { conditionLabel: 'Live', locationLabel: 'New Delhi, IN', temperatureC: null },
    }
  })
  const [muted, setMuted] = useState(sound.isMuted())
  const [ambienceOn, setAmbienceOn] = useState(sound.isAmbienceOn())
  const [ambienceMode, setAmbienceMode] = useState(() => sound.getAmbienceMode?.() || 'off')
  const [idleSaver, setIdleSaver] = useState(false)
  const reducedMotion = useReducedMotion()
  const [moreOpen, setMoreOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  useEffect(() => {
    if (!moreOpen || helpOpen) return undefined
    const onKey = (event) => { if (event.key === 'Escape') setMoreOpen(false) }
    const onDown = (event) => { if (!event.target.closest?.('.hud-right')) setMoreOpen(false) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown) }
  }, [moreOpen, helpOpen])
  const [soundHint, setSoundHint] = useState(false)
  useEffect(() => {
    if (mode !== 'explore') return undefined
    try {
      if (window.localStorage.getItem('desk-sound-hint')) return undefined
      window.localStorage.setItem('desk-sound-hint', '1')
    } catch { return undefined }
    setSoundHint(true)
    const timer = window.setTimeout(() => setSoundHint(false), 9000)
    return () => window.clearTimeout(timer)
  }, [mode])
  const [phoneRinging, setPhoneRinging] = useState(false)
  const ringTimerRef = useRef(0)
  const ringPhone = useCallback(() => {
    sound.unlock?.()
    sound.triggerOfficeCue?.('bell')
    window.dispatchEvent(new CustomEvent(PHONE_RING_EVENT))
    setPhoneRinging(true)
    window.clearTimeout(ringTimerRef.current)
    ringTimerRef.current = window.setTimeout(() => setPhoneRinging(false), 2200)
  }, [])
  useEffect(() => () => window.clearTimeout(ringTimerRef.current), [])
  const [quality, setQuality] = useState(detectQualityTier)
  const [announcement, setAnnouncement] = useState('')
  const lowQuality = quality === 'low'
  const skylineFxActive = useSkylineFx()
  const skylineFx = skylineFxActive || (lowQuality && getSkylineFxEnabled())
  useEffect(() => { setSkylineLowFx(lowQuality) }, [lowQuality])
  const toggleSkylineFx = useCallback(() => setSkylineFxEnabled(!getSkylineFxEnabled()), [])
  const [browserSlug, setBrowserSlug] = useState(() => initialProject || null)
  const [flying, setFlying] = useState(null)
  const [cart, setCart] = useState(null)
  const [macRequest, setMacRequest] = useState(() => (initialApp ? { id: initialApp, n: 1 } : null))
  const [incident, setIncident] = useState({ active: false, scenarioId: 'aks-oom', resolvedCount: 0 })
  const [indexOpen, setIndexOpen] = useState(false)
  const { hostRef: radioHostRef, ...spotifyRadio } = useSpotifyRadio()
  const city = useCity()
  const moscow = city === 'moscow'
  const sovietRadio = useSovietRadio(moscow)
  const radioState = moscow ? sovietRadio : spotifyRadio
  // Moving to Moscow silences the Spotify station: only Soviet songs play there.
  const pauseSpotify = moscow && !spotifyRadio.paused ? spotifyRadio.togglePlay : null
  useEffect(() => { pauseSpotify?.() }, [pauseSpotify])
  const switchCity = useCallback((next) => {
    if (next === (moscow ? 'moscow' : 'nyc')) return
    sound.click()
    sound.setCity(next)
    setAnnouncement(next === 'moscow' ? 'Moved to the Moscow ministry office' : 'Moved to the New York office')
  }, [moscow])
  const [intro, setIntro] = useState(() => mode === 'explore')
  const hoveredRef = useRef(null)
  const clearToken = useRef(0)
  const flyingRef = useRef(null)
  const escapeRef = useRef(() => false)
  const crtControlRef = useRef(null)
  const requestSeqRef = useRef(initialApp ? 1 : 0)
  const timers = useRef([])
  const top = stack.at(-1)
  const spotId = mode === 'explore' ? top : (BEAT_SPOT[beat] ?? 'desk')
  const activeHovered = mode === 'explore' && hovered?.spot === top ? hovered : null
  const isIndexOpen = indexOpen && top === 'desk'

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
    const init = readInitialEnv()
    sound.setEnvironment?.({ timeMode: init.timeMode, weather: init.weatherMode })
    sound.startLiveWeatherSync?.()
    return sound.subscribeEnvironment?.((nextEnv) => setEnv(nextEnv))
  }, [])
  useEffect(() => {
    if (env.timeMode !== 'auto') return undefined
    const timer = window.setInterval(() => {
      sound.setEnvironment?.({ timeMode: 'auto' })
    }, 60000)
    return () => window.clearInterval(timer)
  }, [env.timeMode])
  useEffect(() => sound.subscribeAmbience((val) => {
    setAmbienceOn(val)
    setAmbienceMode(sound.getAmbienceMode?.() || (val ? 'office' : 'off'))
  }), [])
  useEffect(() => {
    if (mode !== 'explore') return undefined
    try {
      if (!sound.isMuted() && sound.getAmbienceMode?.() === 'off' && window.sessionStorage?.getItem('desk-ambience-off') !== '1') {
        sound.setAmbienceMode?.('office')
      }
    } catch {
      if (!sound.isMuted() && sound.getAmbienceMode?.() === 'off') sound.setAmbienceMode?.('office')
    }
    return undefined
  }, [mode])

  useEffect(() => {
    if (mode !== 'explore') return undefined
    let timer = 0
    const arm = () => {
      window.clearTimeout(timer)
      const delay = getSaverDelay()
      if (delay) timer = window.setTimeout(() => setIdleSaver(true), delay)
    }
    const activity = () => {
      setIdleSaver(false)
      arm()
    }
    arm()
    window.addEventListener('pointerdown', activity, { passive: true })
    window.addEventListener('keydown', activity)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('keydown', activity)
    }
  }, [mode])

  const resetExploreActivity = useCallback(() => {
    clearTimers()
    flyingRef.current = null
    hoveredRef.current = null
    setFlying(null)
    setHoveredState(null)
  }, [clearTimers])

  useEffect(() => {
    if (mode !== 'explore') return clearTimers
    const timer = window.setTimeout(() => setIntro(false), 4200)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.clearTimeout(timer); document.body.style.overflow = previousOverflow }
  }, [mode, clearTimers])

  // Props can vanish or be disabled under the pointer when the camera moves (e.g. a disk entering the drive).
  useEffect(() => {
    hoveredRef.current = null
  }, [top])

  const enterExplore = useCallback(() => {
    dispatch({ type: 'reset' })
    setIntro(true)
    onEnterExplore?.()
  }, [onEnterExplore])

  const exitExplore = useCallback(() => {
    resetExploreActivity()
    dispatch({ type: 'reset' })
    onExitExplore?.()
  }, [resetExploreActivity, onExitExplore])

  const back = useCallback(() => {
    if (stack.length > 1) { sound.back(); dispatch({ type: 'back' }) } else exitExplore()
  }, [stack.length, exitExplore])

  const handleUnlockSecret = useCallback((id) => {
    setUnlockedSecrets(unlockSecret(id))
  }, [])

  const triggerIncident = useCallback((scenarioId = 'aks-oom') => {
    sound.ring()
    setIncident((prev) => ({ ...prev, active: true, scenarioId: scenarioId || prev.scenarioId }))
  }, [])

  const resolveIncident = useCallback(() => {
    sound.coin()
    setIncident((prev) => ({
      active: false,
      scenarioId: getNextIncidentScenarioId(prev.scenarioId),
      resolvedCount: prev.resolvedCount + 1,
    }))
  }, [])

  const toggleLamp = useCallback(() => {
    sound.lamp()
    setLampOn((value) => !value)
    handleUnlockSecret('lamp')
  }, [handleUnlockSecret])

  const changeTimeMode = useCallback((nextTime) => {
    sound.click?.()
    sound.setEnvironment?.({ timeMode: nextTime })
    setAnnouncement(`Time of day set to ${nextTime}`)
  }, [])

  const changeWeather = useCallback((nextWeather) => {
    sound.click?.()
    sound.setEnvironment?.({ weather: nextWeather })
    setAnnouncement(`Weather set to ${nextWeather}`)
  }, [])

  const cycleEnv = useCallback((kind) => {
    const list = kind === 'time' ? TIME_MODES : WEATHER_MODES
    const current = sound.getEnvironment?.()
    const active = kind === 'time' ? current?.timeMode : current?.weatherMode
    const next = list[(Math.max(0, list.indexOf(active)) + 1) % list.length]
    if (kind === 'time') changeTimeMode(next)
    else changeWeather(next)
  }, [changeTimeMode, changeWeather])

  const copyLink = useCallback(async () => {
    const result = await copySceneLink({ classic: false })
    setAnnouncement(result.ok ? 'Scene link copied to clipboard' : `Copy failed. Link: ${result.link}`)
  }, [])

  const toggleQuality = useCallback(() => {
    setQuality((current) => {
      const next = current === 'low' ? 'high' : 'low'
      setAnnouncement(next === 'low' ? 'Low power graphics enabled' : 'High quality graphics enabled')
      return next
    })
  }, [])

  const handleSlowFrames = useCallback(() => {
    setQuality('low')
    setAnnouncement('Low frame rate detected, switched to low power graphics')
  }, [])

  const toggleMute = useCallback(() => {
    sound.setMuted(!sound.isMuted())
  }, [])

  const toggleAmbience = useCallback(() => {
    const next = sound.isAmbienceOn() ? 'off' : 'office'
    try {
      if (next === 'off') window.sessionStorage?.setItem('desk-ambience-off', '1')
      else window.sessionStorage?.removeItem('desk-ambience-off')
    } catch {
      // Ignore restricted sessionStorage
    }
    sound.unlock?.()
    sound.setAmbienceMode?.(next)
  }, [])

  useEffect(() => {
    if (mode !== 'explore') return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (escapeRef.current()) return
        back()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const targetEl = event.target
      if (
        targetEl instanceof HTMLElement &&
        (targetEl.matches('input, textarea, select, [contenteditable="true"]') || targetEl.closest('.mac-terminal'))
      ) return
      if (top === 'crt') return
      const lower = event.key.toLowerCase()
      if (lower === 'm') {
        event.preventDefault()
        toggleMute()
      } else if (lower === 'l') {
        event.preventDefault()
        toggleLamp()
      } else if (lower === 't') {
        event.preventDefault()
        cycleEnv('time')
      } else if (lower === 'w') {
        event.preventDefault()
        cycleEnv('weather')
      } else if (lower === 'c') {
        event.preventDefault()
        copyLink()
      } else if (lower === 'v' && onOpenClassic) {
        event.preventDefault()
        resetExploreActivity()
        sound.back()
        onOpenClassic()
      } else if (lower === 'i') {
        event.preventDefault()
        setIdleSaver(true)
      } else if (event.key === '?') {
        event.preventDefault()
        setHelpOpen((open) => !open)
      } else if (KEYBOARD_SPOTS[event.key]) {
        event.preventDefault()
        sound.click()
        const targetSpot = KEYBOARD_SPOTS[event.key]
        if (targetSpot === 'desk') dispatch({ type: 'reset' })
        else dispatch({ type: 'focus', id: targetSpot })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, back, top, toggleMute, toggleLamp, cycleEnv, copyLink, onOpenClassic, resetExploreActivity])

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

  const setHovered = useCallback((next) => {
    clearToken.current += 1
    if (!next?.id) {
      hoveredRef.current = null
      setHoveredState(null)
      return
    }
    if (hoveredRef.current?.id === next.id) return
    hoveredRef.current = next
    sound.hover()
    setHoveredState({ ...next, spot: top })
  }, [top])

  const clearHovered = useCallback((id) => {
    const token = ++clearToken.current
    queueMicrotask(() => {
      if (token !== clearToken.current || hoveredRef.current?.id !== id) return
      hoveredRef.current = null
      setHoveredState(null)
    })
  }, [])

  const setEscapeHandler = useCallback((fn) => {
    escapeRef.current = fn
  }, [])

  const setCrtControl = useCallback((ctrl) => {
    crtControlRef.current = ctrl
  }, [])

  const desk = useMemo(() => ({
    mode,
    spot: spotId,
    top: mode === 'explore' ? top : null,
    hovered: activeHovered,
    setHovered,
    clearHovered,
    focus: (id) => dispatch({ type: 'focus', id }),
    back,
    shutDown: onShutDown,
    lampOn,
    toggleLamp,
    timeMode: env.timeMode,
    timePeriod: env.timePeriod,
    weather: env.weather,
    setTimeMode: changeTimeMode,
    setWeather: changeWeather,
    muted,
    toggleMute,
    projects,
    allProjects,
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
    radio: radioState,
    city,
    setEscapeHandler,
    setCrtControl,
    unlockedSecrets,
    unlockSecret: handleUnlockSecret,
    incident,
    triggerIncident,
    resolveIncident,
  }), [
    mode, spotId, top, activeHovered, setHovered, clearHovered, back, onShutDown,
    lampOn, toggleLamp, env.timeMode, env.timePeriod, env.weather, changeTimeMode, changeWeather,
    muted, toggleMute, projects, allProjects, profile, resumeUrl,
    browserSlug, flying, insertDisk, cart, insertCart, macRequest, openApp,
    radioState, city, setEscapeHandler, setCrtControl, unlockedSecrets, handleUnlockSecret,
    incident, triggerIncident, resolveIncident,
  ])

  return (
    <div
      className={`stage stage-${mode}${activeHovered ? ' is-pointing' : ''}`}
      onClick={mode === 'site' ? enterExplore : undefined}
      role={mode === 'site' ? 'button' : undefined}
      tabIndex={mode === 'site' ? 0 : undefined}
      aria-label={mode === 'site' ? 'Take the desk for a spin' : undefined}
      onKeyDown={mode === 'site' ? (event) => (event.key === 'Enter' || event.key === ' ') && (event.preventDefault(), enterExplore()) : undefined}
    >
      <Canvas
        shadows={!lowQuality}
        dpr={lowQuality ? [1, 1] : [1, 1.5]}
        frameloop="always"
        camera={{ fov: 40, near: 0.02, far: 20, position: SPOTS.desk.position }}
        gl={{ antialias: !lowQuality, powerPreference: lowQuality ? 'low-power' : 'high-performance' }}
        onPointerMissed={() => { hoveredRef.current = null; setHoveredState(null) }}
      >
        <DeskContext.Provider value={desk}>
          <Scene spotId={spotId} mode={mode} calm={reducedMotion} lowFx={lowQuality} onSlow={mode === 'explore' && !lowQuality ? handleSlowFrames : null} />
        </DeskContext.Provider>
      </Canvas>
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      {mode === 'explore' && (
        <p className="sr-only">
          Interactive 3D developer desk. Every spot on the desk is also reachable from the Desk index and the toolbar with the keyboard.
          Press the question mark key for shortcuts, or use Switch to legacy view for a plain text version of this portfolio.
        </p>
      )}

      {mode === 'site' && <p className="stage-site-hint"><span aria-hidden="true" />The desk · click to take it for a spin</p>}

      <div className="radio-player-host" aria-hidden="true"><div ref={radioHostRef} /></div>

      {mode === 'explore' && (
        <div className="hud">
          <div className="hud-header">
            <div className="hud-top">
              {onExitExplore && <button type="button" className="hud-btn" onClick={exitExplore}>← Back to site</button>}
              <ol className="hud-crumbs" aria-label="Where you are">
                {stack.map((id) => <li key={id}>{moscow && id === 'mac' ? 'Электроника МС 0511' : SPOTS[id].label}</li>)}
              </ol>
              <div className="hud-right">
                <button type="button" className="hud-btn" onClick={back} disabled={stack.length < 2}>Back<span className="hud-btn-kbd"> · Esc</span></button>
                <button type="button" className="hud-btn hud-more-toggle" aria-expanded={moreOpen} aria-controls="hud-more-group" onClick={() => setMoreOpen((open) => !open)}>
                  {moreOpen ? '✕ Menu' : '☰ Menu'}
                </button>
                <div id="hud-more-group" className={`hud-more${moreOpen ? ' is-open' : ''}`} role="group" aria-label="Controls menu">
                {onOpenClassic && (
                  <button type="button" className="hud-btn hud-view-switch" onClick={() => { resetExploreActivity(); sound.back(); onOpenClassic() }} aria-label="Switch to legacy view">
                    ← Legacy view
                  </button>
                )}
                <button type="button" className="hud-btn" aria-pressed={!muted} onClick={toggleMute}>{muted ? 'Sound off' : 'Sound on'}</button>
                <button type="button" className="hud-btn" aria-pressed={ambienceOn} onClick={() => { setSoundHint(false); toggleAmbience() }}>
                  {ambienceOn ? (ambienceMode === 'rain' ? 'Rain on' : moscow ? 'Ministry office on' : '80s Office on') : moscow ? 'Ministry office off' : '80s Office off'}
                </button>
                <button type="button" className="hud-btn" onClick={() => openApp('audio')} aria-label="Open 80s office audio mixer">Mix</button>
                <button type="button" className="hud-btn" onClick={copyLink} aria-label="Copy link to this scene">Copy link<span className="hud-btn-kbd"> · C</span></button>
                {profile?.email && <a className="hud-btn hud-btn-primary hud-contact" href={`mailto:${profile.email}`}>Contact me</a>}
                  <button type="button" className="hud-btn" aria-pressed={lowQuality} onClick={toggleQuality} aria-label="Low power graphics">{lowQuality ? 'Low FX' : 'High FX'}</button>
                  <button type="button" className="hud-btn" aria-pressed={skylineFx} disabled={lowQuality} onClick={toggleSkylineFx} aria-label="Skyline effects">{skylineFx ? 'Skyline FX on' : 'Skyline FX off'}</button>
                  <button type="button" className="hud-btn" aria-pressed={lampOn} onClick={toggleLamp}>{lampOn ? 'Lamp on' : 'Lamp off'}</button>
                  <button
                    type="button"
                    className={`hud-btn${phoneRinging ? ' is-ringing' : ''}`}
                    onClick={ringPhone}
                    aria-label="Ring the desk phone"
                  >
                    <span className="hud-ring-icon" aria-hidden="true">📞</span> Ring Phone
                  </button>
                  <button type="button" className="hud-btn" aria-haspopup="dialog" onClick={() => setHelpOpen(true)}>Shortcuts<span className="hud-btn-kbd"> · ?</span></button>
                <button type="button" className="hud-btn" onClick={() => openApp('monitor')} aria-label="Desk secrets progress">★ {unlockedSecrets.length}/5</button>
                <button
                  type="button"
                  className={`hud-btn${incident.active ? ' is-alert' : ''}`}
                  onClick={() => {
                    if (!incident.active) triggerIncident()
                    openApp('mainframe')
                  }}
                >
                  {incident.active ? '🔴 Active Outage' : 'Mainframe Drill'}
                </button>
                {onLogOff && <button type="button" className="hud-btn" onClick={() => { resetExploreActivity(); sound.back(); onLogOff() }}>Log off</button>}
                                </div>
              </div>
            </div>
            {soundHint && !ambienceOn && !muted && (
              <p className="hud-sound-tip" role="status">Tip: turn on “80s Office” for the room’s sound. The outdoor beds follow the weather and time of day. Press ? for shortcuts.</p>
            )}
            {helpOpen && <ShortcutsDialog onClose={() => setHelpOpen(false)} />}
            <div className="hud-env" role="region" aria-label="Office time and weather">
              <div className="hud-env-group hud-city-group" role="group" aria-label="City">
                <span className="hud-env-label">City</span>
                {[['nyc', 'New York'], ['moscow', 'Moscow']].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`hud-env-pill${(moscow ? 'moscow' : 'nyc') === id ? ' is-active' : ''}${id === 'moscow' ? ' is-moscow' : ''}`}
                    aria-pressed={(moscow ? 'moscow' : 'nyc') === id}
                    onClick={() => switchCity(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="hud-env-group" role="group" aria-label="Time of day">
                <span className="hud-env-label">Time</span>
                {TIME_MODES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`hud-env-pill${env.timeMode === id ? ' is-active' : ''}`}
                    aria-pressed={env.timeMode === id}
                    onClick={() => changeTimeMode(id)}
                  >
                    {id === 'auto' ? 'Auto' : id.charAt(0).toUpperCase() + id.slice(1)}
                  </button>
                ))}
              </div>
              <div className="hud-env-group" role="group" aria-label="Weather">
                <span className="hud-env-label">
                  {env.weatherMeta?.temperatureC !== null && env.weatherMeta?.temperatureC !== undefined
                    ? `${env.weatherMeta.temperatureC}°C · ${env.weatherMeta.conditionLabel}`
                    : 'Weather'}
                </span>
                {WEATHER_MODES.map((id) => {
                  const pressed = (env.weatherMode || 'auto') === id
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`hud-env-pill${pressed ? ' is-active' : ''}`}
                      aria-pressed={pressed}
                      onClick={() => changeWeather(id)}
                    >
                      {id === 'auto' ? 'Auto' : id.charAt(0).toUpperCase() + id.slice(1)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
          <nav className={`hud-index${isIndexOpen ? ' is-open' : ''}`} aria-label="Desk index">
            <button type="button" className="hud-index-head" aria-expanded={isIndexOpen} onClick={() => { sound.blip(); setIndexOpen((open) => !open) }}>
              <strong>{about.name}</strong>
              <span>{about.role} · {about.location}</span>
              <i aria-hidden="true">{isIndexOpen ? '–' : '+'}</i>
            </button>
            {isIndexOpen && (
              <>
                <ul>
                  {INDEX.map((entry) => (
                    <li key={entry.label}>
                      <button type="button" onClick={() => goTo(entry)}>{entry.label}<span>{entry.hint}</span></button>
                    </li>
                  ))}
                  <li><a href={resumeUrl} download>Resume (PDF)<span>download</span></a></li>
                  <li><button type="button" onClick={() => { sound.click(); setIdleSaver(true) }}>Soviet screensaver<span>idle CRT</span></button></li>
                  {onOpenClassic && <li><button type="button" onClick={() => { resetExploreActivity(); sound.back(); onOpenClassic() }}>Legacy view<span>classic page</span></button></li>}
                </ul>
                <p className="hud-index-foot">Or just click things on the desk.</p>
              </>
            )}
          </nav>
          {intro && <p className="hud-intro">Hover anything, click to fly in, Esc to step back.</p>}
          {top === 'radio' && !moscow && radioState.preview && (
            <button type="button" className="hud-btn hud-spotify" onClick={radioState.signIn}>Playing 30-second previews · Log in to Spotify for full songs ↗</button>
          )}
          {top === 'radio' && moscow && (
            <label className="hud-btn hud-radio-volume">
              <span>Громкость · Volume</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={radioState.volume}
                onChange={(event) => radioState.setVolume(event.target.value)}
                aria-label="Radio volume"
              />
            </label>
          )}
          {top === 'mainframe' && (
            <div className="hud-touch-bar" role="group" aria-label="Mainframe quick scenarios">
              {INCIDENT_SCENARIOS.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`hud-btn${incident.active && incident.scenarioId === item.id ? ' is-alert' : ''}`}
                  onClick={() => triggerIncident(item.id)}
                >
                  [{item.severity}] {item.shortLabel}
                </button>
              ))}
              {incident.active && (
                <button type="button" className="hud-btn" onClick={resolveIncident}>
                  Resolve ({getIncidentScenario(incident.scenarioId).shortLabel})
                </button>
              )}
              <button type="button" className="hud-btn hud-btn-primary" onClick={() => openApp('mainframe')}>Open Mainframe Console →</button>
            </div>
          )}
          <TouchHud
            top={top}
            cart={cart}
            projects={projects}
            browserSlug={browserSlug}
            radio={radioState}
            onInsertCart={insertCart}
            onFocusCrt={() => dispatch({ type: 'focus', id: 'crt' })}
            onInsertDisk={insertDisk}
            onOpenApp={openApp}
            crtControlRef={crtControlRef}
          />
          <p className={`hud-caption${top !== 'desk' ? ' is-touch-hidden' : ''}`}><span aria-hidden="true" />{activeHovered ? `Hover: ${activeHovered.name}` : CAPTIONS[moscow && (top === 'radio' || top === 'mainframe') ? `${top}-moscow` : top]}</p>
          <p className="hud-hint">{HINTS[moscow && top === 'radio' ? 'radio-moscow' : top]}</p>
        </div>
      )}
      {mode === 'explore' && idleSaver && <Suspense fallback={null}><SovietScreensaver fullScreen onWake={() => setIdleSaver(false)} /></Suspense>}
    </div>
  )
}
