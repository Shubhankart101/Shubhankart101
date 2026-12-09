import { useEffect, useRef, useState } from 'react'
import { BOOT_PLAYLIST, LOGIN_TRACK, nextBootTrack, playPlaylistTrack, sound } from './explore/sound.js'
import { LoadingSteps, MemoryTest } from './BootSequence.jsx'
import './XpLogin.css'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const KERNEL_STEPS = [
  'Initialising ES-1840 memory controller',
  'Probing SVGA adapter 1024K',
  'Mounting tape ES-1840',
  'Starting Soviet Windows kernel',
  'Loading display and font drivers',
  'Linking Azure telemetry',
  'Starting network services',
  'Preparing log-on screen',
]
const LOGON_STEPS = [
  'Authenticating Guest (no password required)',
  'Loading personal settings',
  'Mapping network drives',
  'Restoring desktop and open windows',
  'Starting background services',
  'Opening your desk',
]
const LOGOFF_STEPS = [
  'Closing open windows',
  'Saving desktop layout',
  'Writing personal settings to tape',
  'Disconnecting network drives',
  'Releasing session',
]

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

const EQ_BARS = [
  { id: 0, h: 0.48, d: 0 },
  { id: 1, h: 0.82, d: 0.14 },
  { id: 2, h: 0.64, d: 0.28 },
  { id: 3, h: 0.96, d: 0.08 },
  { id: 4, h: 0.56, d: 0.35 },
  { id: 5, h: 0.88, d: 0.19 },
  { id: 6, h: 0.72, d: 0.42 },
  { id: 7, h: 0.98, d: 0.11 },
  { id: 8, h: 0.62, d: 0.27 },
  { id: 9, h: 0.85, d: 0.39 },
  { id: 10, h: 0.52, d: 0.16 },
  { id: 11, h: 0.76, d: 0.31 },
]

function Star({ size = 64 }) {
  return (
    <svg className="sw-star" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="sw-star-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5a4a" />
          <stop offset="1" stopColor="#b3120f" />
        </linearGradient>
      </defs>
      <polygon
        points="32,3 39.5,24 61.5,24 43.5,37 50.5,59 32,45.5 13.5,59 20.5,37 2.5,24 24.5,24"
        fill="url(#sw-star-fill)"
        stroke="#ffd34d"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function HammerSickle() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id="sw-pic-bg" cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#e2312a" />
          <stop offset="1" stopColor="#8e0c0a" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" fill="url(#sw-pic-bg)" />
      <g fill="#ffd34d">
        <path d="M30.5 9.5a14 14 0 0 1-8.7 25.7l-8.6 7.3-2.4-2.4 7.4-8.5A10.8 10.8 0 0 0 28.3 12z" />
        <path d="M11 13.5l6.7-4.4 3 3-1.6 2.4 14.1 14.1-2.6 2.6-14-14.2-2.5 1.6z" />
      </g>
    </svg>
  )
}

function AcousticEqualizer({ active, muted, label, compact = false, onToggleMute }) {
  const running = active && !muted
  return (
    <button
      type="button"
      className={`sw-eq${running ? ' is-playing' : ''}${muted ? ' is-muted' : ''}${compact ? ' is-compact' : ''}`}
      onClick={(event) => {
        event.stopPropagation()
        onToggleMute?.()
      }}
      aria-pressed={!muted}
      aria-label={muted ? 'Unmute system audio' : 'Mute system audio'}
      title={muted ? 'Audio muted — click to unmute' : 'Audio active — click to mute'}
    >
      <span className="sw-tape-reels" aria-hidden="true">
        <i className="sw-reel" />
        <i className="sw-reel" />
      </span>
      <span className="sw-eq-meta" aria-hidden="true">
        <span className="sw-eq-label">{muted ? 'AUDIO MUTED' : label}</span>
      </span>
      <span className="sw-eq-bars" aria-hidden="true">
        {EQ_BARS.map((bar) => (
          <i
            key={bar.id}
            style={{
              '--eq-h': bar.h,
              '--eq-delay': `${bar.d}s`,
            }}
          />
        ))}
      </span>
    </button>
  )
}

export default function XpLogin({ onLogin, onPrefetch, onClassic, loggingOff = false, initialPhase = null }) {
  const [phase, setPhase] = useState(initialPhase || (loggingOff ? 'logoff' : 'off'))
  const [warmupKey, setWarmupKey] = useState(0)
  const [muted, setMuted] = useState(() => Boolean(sound.isMuted?.()))
  const phaseRef = useRef(phase)
  const timers = useRef([])
  const stopMusic = useRef(() => {})
  const [track, setTrack] = useState(BOOT_PLAYLIST[0])
  const clock = useClock()

  const updatePhase = (next) => {
    setPhase((prev) => {
      const resolved = typeof next === 'function' ? next(prev) : next
      phaseRef.current = resolved
      return resolved
    })
  }

  const later = (fn, ms) => timers.current.push(window.setTimeout(fn, reducedMotion() ? Math.min(ms, 300) : ms))

  useEffect(() => {
    onPrefetch?.()
    const unsubscribe = sound.subscribe?.((nextMuted) => setMuted(Boolean(nextMuted)))
    // Logging off: the next boot song plays over "Logging off…", then the Guest log-on screen returns.
    if (phaseRef.current === 'logoff') {
      const logoffTune = nextBootTrack()
      setTrack(logoffTune)
      stopMusic.current = playPlaylistTrack(logoffTune, () => updatePhase((current) => (current === 'logoff' ? 'login' : current)))
    }
    const list = timers.current
    return () => {
      unsubscribe?.()
      list.forEach((timer) => window.clearTimeout(timer))
      timers.current = []
      stopMusic.current()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function toggleAudioMute() {
    const next = !muted
    sound.setMuted?.(next)
    setMuted(next)
    if (!next) {
      sound.unlock?.()
      sound.blip?.(780)
    }
  }

  function skipLogoff() {
    stopMusic.current(0.6)
    updatePhase('login')
  }

  // Browsers only allow sound after a click, so the PC starts with its power button.
  // The boot screen lasts exactly as long as the boot tune, which rotates through the playlist.
  function startBoot() {
    const bootTune = nextBootTrack()
    setTrack(bootTune)
    updatePhase('boot')
    stopMusic.current = playPlaylistTrack(bootTune, () => updatePhase((current) => (current === 'boot' ? 'login' : current)))
  }

  function powerOn() {
    if (phase !== 'off') return
    sound.unlock?.()
    if (!reducedMotion()) setWarmupKey((n) => n + 1)
    startBoot()
  }

  function skipBoot() {
    sound.unlock?.()
    stopMusic.current(0.4)
    updatePhase('login')
  }

  // The welcome screen holds until the anthem has played through, then the desk opens.
  function enterDesk() {
    if (phaseRef.current !== 'welcome') return
    updatePhase('leaving')
    later(() => onLogin(), 700)
  }

  function logIn() {
    if (phase !== 'login') return
    sound.unlock?.()
    stopMusic.current(0.3)
    updatePhase('welcome')
    setTrack(LOGIN_TRACK)
    stopMusic.current = playPlaylistTrack(LOGIN_TRACK, enterDesk)
  }

  function skipAnthem() {
    sound.unlock?.()
    stopMusic.current(0.6)
    enterDesk()
  }

  function powerBackOn() {
    sound.unlock?.()
    stopMusic.current?.()
    if (!reducedMotion()) setWarmupKey((n) => n + 1)
    startBoot()
  }

  const powered = phase !== 'off' && phase !== 'shutdown'
  const welcome = phase === 'welcome' || phase === 'leaving'
  const loggingOffNow = phase === 'logoff'

  const renderScreen = () => {
    if (phase === 'off') {
      return (
        <div className="sw-power-screen">
          <div className="sw-standby-head" aria-hidden="true">
            <span>ЭВМ-1989 · SVGA CRT</span>
            <span>STANDBY · 220V / 50HZ</span>
          </div>
          <button type="button" className="sw-power-on" onClick={powerOn} autoFocus>
            <span aria-hidden="true">⏻</span>
            Power on
          </button>
          <p>Sound on for the full experience.</p>
          <a
            className="sw-legacy-link"
            href="?classic=1"
            onClick={(event) => {
              if (!onClassic) return
              event.preventDefault()
              onClassic()
            }}
          >
            Or switch to legacy view →
          </a>
        </div>
      )
    }

    if (phase === 'boot') {
      return (
        <div className="xp-boot" role="status" aria-label="Starting up" onClick={skipBoot}>
          <div className="xp-boot-bios" aria-hidden="true">
            <span>AMIBIOS-SU (C) 1989 ЭВМ-1989 · REV 4.02</span>
            <span>CPU: K1810VM86 · SVGA 1024K</span>
            <MemoryTest />
          </div>
          <div className="xp-boot-main">
            <div className="xp-boot-brand">
              <Star size={92} />
              <p><span>Shubhankar</span><b>Soviet Windows</b></p>
            </div>
            <div className="xp-boot-loader">
              <div className="xp-boot-bar" aria-hidden="true">
                <span className="xp-boot-track"><i /><i /><i /><i /></span>
              </div>
              <LoadingSteps steps={KERNEL_STEPS} stepMs={1500} label="Kernel boot diagnostics" />
            </div>
            <div className="xp-boot-eq-wrap">
              <AcousticEqualizer
                active
                muted={muted}
                label={`${track.title} · PCM AUDIO`}
                onToggleMute={toggleAudioMute}
              />
            </div>
          </div>
          <div className="xp-boot-meta">
            <small className="xp-boot-foot">© 1989–2026 Shubhankar Thapliyal · Ministry of Portfolios</small>
            <button type="button" className="xp-boot-skip" onClick={(event) => { event.stopPropagation(); skipBoot() }}>Skip ▸</button>
          </div>
        </div>
      )
    }

    if (phase === 'shutdown') {
      return (
        <button type="button" className="xp-off" onClick={powerBackOn}>
          <span className="sw-crt-collapse" aria-hidden="true">
            <span className="sw-crt-collapse-raster" />
            <span className="sw-crt-collapse-dot" />
          </span>
          <span className="xp-off-copy">
            <span>It is now safe to turn off your computer, comrade.</span>
            <small>(Click to turn it back on.)</small>
          </span>
        </button>
      )
    }

    return (
      <div className={`xp-login${welcome || loggingOffNow ? ' is-welcome' : ''}${phase === 'leaving' ? ' is-leaving' : ''}`}>
        <div className="xp-login-sheen" aria-hidden="true" />
        <header className="xp-top">
          <span className="xp-top-badge" aria-hidden="true">ЭВМ-1989 · WORKSTATION OS</span>
          <p className="sw-clock" aria-hidden="true">
            {clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            <small>{clock.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</small>
          </p>
          <div className="xp-top-eq">
            <AcousticEqualizer
              active={welcome || loggingOffNow}
              muted={muted}
              compact
              label={welcome || loggingOffNow ? track.title : 'TAPE DECK READY'}
              onToggleMute={toggleAudioMute}
            />
          </div>
        </header>
        <main className="xp-middle">
          {loggingOffNow ? (
            <div className="xp-welcome sw-logoff" role="status" aria-label="Logging off">
              <Star size={56} />
              <p lang="ru">до свидания</p>
              <small>logging off, comrade · saving your settings…</small>
              <div className="xp-boot-bar" aria-hidden="true">
                <span className="xp-boot-track"><i /><i /><i /><i /></span>
              </div>
              <LoadingSteps steps={LOGOFF_STEPS} stepMs={1500} label="Logging off" />
              <AcousticEqualizer
                active
                muted={muted}
                label={`${track.title} · SAVING TAPE`}
                onToggleMute={toggleAudioMute}
              />
              <button type="button" className="sw-skip" onClick={skipLogoff}>Skip ▸</button>
            </div>
          ) : welcome ? (
            <div className="xp-welcome" role="status">
              <p lang="ru">добро пожаловать</p>
              <small>welcome, comrade · loading your personal settings…</small>
              <div className="xp-boot-bar" aria-hidden="true">
                <span className="xp-boot-track"><i /><i /><i /><i /></span>
              </div>
              <LoadingSteps steps={LOGON_STEPS} stepMs={1700} label="Welcome" />
              <AcousticEqualizer
                active={phase === 'welcome'}
                muted={muted}
                label={`${track.title} · TAPE DECK B`}
                onToggleMute={toggleAudioMute}
              />
              {phase === 'welcome' && <button type="button" className="sw-skip" onClick={skipAnthem}>Skip to the desk ▸</button>}
            </div>
          ) : (
            <>
              <section className="xp-left">
                <Star size={80} />
                <h1><span>Shubhankar</span> Soviet Windows</h1>
                <p>To begin, click your user name</p>
              </section>
              <div className="xp-divider" aria-hidden="true" />
              <section className="xp-right" aria-label="Users">
                <div className="xp-starfield-shimmer" aria-hidden="true" />
                <button type="button" className="xp-user" onClick={logIn} autoFocus>
                  <span className="xp-user-pic"><HammerSickle /></span>
                  <span className="xp-user-name">Guest<small lang="ru">Товарищ · Microsoft FDE Guest Desk</small></span>
                </button>
                <p className="sw-password">Password: (none required) · Caps Lock off</p>
              </section>
            </>
          )}
        </main>
        <footer className="xp-bottom">
          {!welcome && !loggingOffNow && (
            <>
              <button type="button" className="xp-power" onClick={() => { stopMusic.current(); updatePhase('shutdown') }}><i aria-hidden="true">⏻</i>Turn off computer</button>
              <p>After you log on, click anything on the desk.<br />Prefer plain text? <a href="?classic=1" onClick={(event) => { if (!onClassic) return; event.preventDefault(); stopMusic.current(0.2); onClassic() }}>Open legacy view</a>.</p>
            </>
          )}
        </footer>
      </div>
    )
  }

  return (
    <div className="sw-crt-shell">
      <div className="sw-crt-frame">
        <div className={`sw-crt-glass${powered ? ' is-powered' : ' is-standby'}`}>
          <div className="sw-crt-viewport">{renderScreen()}</div>
          {warmupKey > 0 && <div key={warmupKey} className="sw-crt-warmup" aria-hidden="true" />}
          <div className="sw-crt-grill" aria-hidden="true" />
          <div className="sw-crt-vignette" aria-hidden="true" />
        </div>
      </div>
      <div className="sw-crt-chin" aria-hidden="true">
        <div className="sw-crt-vents">
          <i /><i /><i /><i /><i /><i />
        </div>
        <div className="sw-crt-badge">ЭВМ-1989 / SVGA</div>
        <div className="sw-crt-controls">
          <span className="sw-crt-dial" />
          <span className={`sw-crt-led${powered ? ' is-on' : ' is-standby'}${phase === 'boot' || welcome || loggingOffNow ? ' is-active' : ''}`}>
            <i className="sw-crt-led-dot" />
            <span>{powered ? 'ON' : 'STBY'}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
