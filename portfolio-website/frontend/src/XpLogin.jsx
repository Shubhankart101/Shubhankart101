import { useEffect, useRef, useState } from 'react'
import { playAnthem, playKalinka, sound } from './explore/sound.js'
import './XpLogin.css'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function Star({ size = 64 }) {
  return (
    <svg className="sw-star" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="sw-star-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5a4a" /><stop offset="1" stopColor="#b3120f" /></linearGradient>
      </defs>
      <polygon points="32,3 39.5,24 61.5,24 43.5,37 50.5,59 32,45.5 13.5,59 20.5,37 2.5,24 24.5,24" fill="url(#sw-star-fill)" stroke="#ffd34d" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  )
}

function HammerSickle() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id="sw-pic-bg" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#e2312a" /><stop offset="1" stopColor="#8e0c0a" /></radialGradient>
      </defs>
      <rect width="48" height="48" fill="url(#sw-pic-bg)" />
      <g fill="#ffd34d">
        <path d="M30.5 9.5a14 14 0 0 1-8.7 25.7l-8.6 7.3-2.4-2.4 7.4-8.5A10.8 10.8 0 0 0 28.3 12z" />
        <path d="M11 13.5l6.7-4.4 3 3-1.6 2.4 14.1 14.1-2.6 2.6-14-14.2-2.5 1.6z" />
      </g>
    </svg>
  )
}

export default function XpLogin({ onLogin, onPrefetch, onClassic, loggingOff = false }) {
  const [phase, setPhase] = useState(loggingOff ? 'logoff' : 'off')
  const phaseRef = useRef(phase)
  const timers = useRef([])
  const stopMusic = useRef(() => {})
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
    // Logging off: the anthem plays over "Logging off…", then the Guest log-on screen returns.
    if (phaseRef.current === 'logoff') {
      stopMusic.current = playAnthem(() => updatePhase((current) => (current === 'logoff' ? 'login' : current)))
    }
    const list = timers.current
    return () => {
      list.forEach((timer) => window.clearTimeout(timer))
      timers.current = []
      stopMusic.current()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function skipLogoff() {
    stopMusic.current(0.6)
    updatePhase('login')
  }

  // Browsers only allow sound after a click, so the PC starts with its power button.
  // The boot screen lasts exactly as long as Kalinka.
  function powerOn() {
    if (phase !== 'off') return
    sound.unlock?.()
    updatePhase('boot')
    stopMusic.current = playKalinka(() => updatePhase((current) => (current === 'boot' ? 'login' : current)))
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
    stopMusic.current = playAnthem(enterDesk)
  }

  function skipAnthem() {
    sound.unlock?.()
    stopMusic.current(0.6)
    enterDesk()
  }

  if (phase === 'off') {
    return (
      <div className="sw-power-screen">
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
        <div className="xp-boot-brand">
          <Star size={92} />
          <p><span>Shubhankar</span><b>Soviet Windows</b></p>
        </div>
        <div className="xp-boot-bar" aria-hidden="true"><i /><i /><i /></div>
        <div className="xp-boot-meta">
          <small className="xp-boot-foot">© 1989–2026 Shubhankar Thapliyal · Ministry of Portfolios</small>
          <button type="button" className="xp-boot-skip" onClick={(event) => { event.stopPropagation(); skipBoot() }}>Skip ▸</button>
        </div>
      </div>
    )
  }

  if (phase === 'shutdown') {
    return (
      <button type="button" className="xp-off" onClick={() => updatePhase('login')}>
        It is now safe to turn off your computer, comrade.
        <small>(Click to turn it back on.)</small>
      </button>
    )
  }

  const welcome = phase === 'welcome' || phase === 'leaving'
  const loggingOffNow = phase === 'logoff'
  return (
    <div className={`xp-login${welcome || loggingOffNow ? ' is-welcome' : ''}${phase === 'leaving' ? ' is-leaving' : ''}`}>
      <header className="xp-top" />
      <main className="xp-middle">
        {loggingOffNow ? (
          <div className="xp-welcome sw-logoff" role="status" aria-label="Logging off">
            <Star size={56} />
            <p lang="ru">до свидания</p>
            <small>logging off, comrade · saving your settings…</small>
            <div className="xp-boot-bar" aria-hidden="true"><i /><i /><i /></div>
            <button type="button" className="sw-skip" onClick={skipLogoff}>Skip ▸</button>
          </div>
        ) : welcome ? (
          <div className="xp-welcome" role="status">
            <p lang="ru">добро пожаловать</p>
            <small>welcome, comrade · loading your personal settings…</small>
            <div className="xp-boot-bar" aria-hidden="true"><i /><i /><i /></div>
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
              <button type="button" className="xp-user" onClick={logIn} autoFocus>
                <span className="xp-user-pic"><HammerSickle /></span>
                <span className="xp-user-name">Guest<small lang="ru">Товарищ · take a seat at the desk</small></span>
              </button>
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
