import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { TraceStepper } from '../components/TraceStepper.jsx'
import InteractiveResume from '../components/InteractiveResume.jsx'
import { ApproachApp, CredentialsApp, GitHubApp, MailApp, MusicApp, ProjectsApp } from './apps.jsx'
import { about, buildCaseStudy, career } from './content.js'
import MacTerminal from './MacTerminal.jsx'
import { IconButton } from './s7kit.jsx'
import { sound } from './sound.js'
import { getSaverDelay, getScreensaverPref, SAVER_DELAYS, SCREENSAVERS, setSaverDelay, setScreensaverPref } from './screensaverModes.js'

// Heavier desk accessories load on first open so the initial desk render stays light.
const lazyNamed = (name) => lazy(() => import('./s7Extras.jsx').then((m) => ({ default: m[name] })))
const ActivityMonitorApp = lazyNamed('ActivityMonitorApp')
const ArchitectureApp = lazyNamed('ArchitectureApp')
const AudioMixerApp = lazyNamed('AudioMixerApp')
const CalculatorApp = lazyNamed('CalculatorApp')
const GuestbookApp = lazyNamed('GuestbookApp')
const MainframeApp = lazyNamed('MainframeApp')
const PaintApp = lazyNamed('PaintApp')
const TelemetryApp = lazyNamed('TelemetryApp')
const SovietScreensaver = lazy(() => import('./SovietScreensaver.jsx').then((m) => ({ default: m.SovietScreensaver })))

export const SCREEN_W = 640
export const SCREEN_H = 480

const desktopIcons = [
  { id: 'about', label: 'About Me', icon: 'doc' },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'approach', label: 'Approach', icon: 'loop' },
  { id: 'github', label: 'GitHub', icon: 'chart' },
  { id: 'career', label: 'Career', icon: 'folder' },
  { id: 'credentials', label: 'Credentials', icon: 'cert' },
  { id: 'music', label: 'Music', icon: 'music' },
  { id: 'mail', label: 'Mail', icon: 'mail' },
  { id: 'map', label: 'Arch Map', icon: 'map' },
  { id: 'guestbook', label: 'Guestbook', icon: 'doc' },
  { id: 'resume', label: 'Resume', icon: 'doc' },
  { id: 'terminal', label: 'MacTerminal', icon: 'terminal' },
  { id: 'saver', label: 'Screen Saver', icon: 'saver' },
]

const windowDefaults = {
  about: { title: 'About Me', w: 380, h: 260 },
  career: { title: 'Career', w: 330, h: 170 },
  projects: { title: 'Projects', w: 500, h: 340 },
  approach: { title: 'Approach', w: 470, h: 300 },
  github: { title: 'GitHub', w: 520, h: 360 },
  music: { title: 'Music', w: 430, h: 330 },
  mail: { title: 'Mail', w: 400, h: 330 },
  map: { title: 'Architecture Map', w: 510, h: 355 },
  guestbook: { title: 'Desk Guestbook', w: 420, h: 320 },
  paint: { title: 'Pixel Paint', w: 310, h: 320 },
  calc: { title: 'Calculator', w: 220, h: 260 },
  monitor: { title: 'Activity Monitor', w: 380, h: 350 },
  telemetry: { title: 'Platform Telemetry', w: 450, h: 330 },
  mainframe: { title: 'Mainframe ES-1840', w: 525, h: 365 },
  audio: { title: 'Office Audio Mixer', w: 420, h: 335 },
  resume: { title: 'Interactive Resume', w: 510, h: 355 },
  credentials: { title: 'Credentials', w: 480, h: 330 },
  terminal: { title: 'MacTerminal', w: 470, h: 290 },
  trash: { title: 'Trash', w: 290, h: 190 },
  aboutmac: { title: 'About This Macintosh', w: 330, h: 165 },
  browser: { title: 'Project', w: 560, h: 380 },
  saver: { title: 'Screen Saver', w: 430, h: 330 },
}

// Control panel for the five Soviet screensavers: pick one (or shuffle), set the idle delay, and test it.
function ScreenSaverApp({ onTest }) {
  const [pref, setPref] = useState(getScreensaverPref)
  const [delay, setDelay] = useState(getSaverDelay)
  const choose = (id) => {
    sound.click()
    setScreensaverPref(id)
    setPref(id)
  }
  const options = [...SCREENSAVERS, { id: 'shuffle', name: 'Shuffle all five', blurb: 'A different screensaver each time' }]
  return (
    <div className="s7-saverpanel">
      <div className="s7-saver-preview">
        {pref === 'shuffle'
          ? <p className="s7-saver-shuffle">★ SHUFFLE ★<br /><small>a different saver each time</small></p>
          : <Suspense fallback={null}><SovietScreensaver key={pref} variant={pref} onWake={onTest} /></Suspense>}
      </div>
      <fieldset className="s7-saver-list">
        <legend>Screen saver</legend>
        {options.map((item) => (
          <label key={item.id} title={item.blurb}>
            <input type="radio" name="s7-saver-choice" value={item.id} checked={pref === item.id} onChange={() => choose(item.id)} />
            {item.name}
          </label>
        ))}
      </fieldset>
      <div className="s7-saver-row">
        <label>
          Start after{' '}
          <select value={delay} onChange={(event) => { const ms = Number(event.target.value); setSaverDelay(ms); setDelay(ms) }}>
            {SAVER_DELAYS.map((item) => <option key={item.ms} value={item.ms}>{item.label}</option>)}
          </select>
        </label>
        <button type="button" className="s7-button" onClick={onTest}>Test ▶</button>
      </div>
      <p className="s7-muted">Click or press a key to wake.</p>
    </div>
  )
}

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20000)
    return () => window.clearInterval(timer)
  }, [])
  return now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export default function System7({
  projects = [],
  profile = {},
  resumeUrl,
  browserSlug,
  request,
  secrets = [],
  incident,
  onTriggerIncident,
  onResolveIncident,
  onUnlockSecret,
  onOpenProject,
  onEject,
  onShutDown,
  city = 'nyc',
}) {
  const rootRef = useRef(null)
  const [windows, setWindows] = useState([])
  const [selected, setSelected] = useState(null)
  const [menu, setMenu] = useState(null)
  // The Soviet PC in the Moscow office boots to green phosphor; New York keeps classic teal.
  const [theme, setTheme] = useState(city === 'moscow' ? 'green' : 'teal')
  const [themeCity, setThemeCity] = useState(city)
  if (themeCity !== city) {
    setThemeCity(city)
    setTheme(city === 'moscow' ? 'green' : 'teal')
  }
  const [saver, setSaver] = useState(false)
  const [trashEmptied, setTrashEmptied] = useState(false)
  const [handledSlug, setHandledSlug] = useState(null)
  const [handledRequestKey, setHandledRequestKey] = useState(null)
  const dragCleanupRef = useRef(null)
  const idleTimerRef = useRef(0)
  const clock = useClock()

  useEffect(() => () => dragCleanupRef.current?.(), [])

  useEffect(() => {
    const arm = () => {
      window.clearTimeout(idleTimerRef.current)
      const delay = getSaverDelay()
      if (delay) idleTimerRef.current = window.setTimeout(() => setSaver(true), delay)
    }
    arm()
    window.addEventListener('pointerdown', arm, { passive: true })
    window.addEventListener('keydown', arm, { passive: true })
    return () => {
      window.clearTimeout(idleTimerRef.current)
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
    }
  }, [])

  const resetIdle = () => {
    if (saver) setSaver(false)
    window.clearTimeout(idleTimerRef.current)
    const delay = getSaverDelay()
    if (delay) idleTimerRef.current = window.setTimeout(() => setSaver(true), delay)
  }

  function openWindow(id, extra = {}, { quiet = false } = {}) {
    if (!quiet) sound.click()
    setSaver(false)
    setMenu(null)
    setWindows((current) => {
      const topZ = current.reduce((maxZ, item) => Math.max(maxZ, item.z), 10) + 1
      const existing = current.find((item) => item.id === id)
      if (existing) return current.map((item) => (item.id === id ? { ...item, ...extra, z: topZ, rolled: false } : item))
      const defaults = windowDefaults[id.split(':')[0]] ?? { title: id, w: 320, h: 200 }
      const offset = (current.length % 5) * 18
      const size = { ...defaults, ...extra }
      const x = Math.max(6, Math.min(172 + offset, SCREEN_W - size.w - 6))
      const y = Math.max(24, Math.min(28 + offset, SCREEN_H - size.h - 6))
      return [...current, { id, x, y, zoomed: false, rolled: false, z: topZ, ...defaults, ...extra }]
    })
  }

  function closeWindow(id) {
    sound.back()
    setWindows((current) => current.filter((item) => item.id !== id))
    if (id === 'browser') onEject?.()
  }

  function update(id, patch) {
    setWindows((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  function raise(id) {
    setWindows((current) => {
      const topZ = current.reduce((maxZ, item) => Math.max(maxZ, item.z), 10) + 1
      return current.map((item) => (item.id === id ? { ...item, z: topZ } : item))
    })
  }

  const slugMatch = browserSlug ? projects.find((item) => item.slug === browserSlug) : null
  if (slugMatch && browserSlug !== handledSlug) {
    setHandledSlug(browserSlug)
    openWindow('browser', { title: `Project: ${slugMatch.title}`, slug: browserSlug }, { quiet: true })
  } else if (!browserSlug && handledSlug !== null) {
    setHandledSlug(null)
  }

  const requestKey = request?.id && windowDefaults[request.id] ? `${request.id}:${request.n ?? 0}` : null
  if (requestKey && requestKey !== handledRequestKey) {
    setHandledRequestKey(requestKey)
    if (saver) setSaver(false)
    openWindow(request.id, {}, { quiet: true })
  } else if (!requestKey && handledRequestKey !== null) {
    setHandledRequestKey(null)
  }

  function startDrag(event, win) {
    if (event.button !== 0 || event.isPrimary === false) return
    raise(win.id)
    if (win.zoomed) return
    dragCleanupRef.current?.()
    const root = rootRef.current
    const scale = root ? root.getBoundingClientRect().width / root.offsetWidth || 1 : 1
    const start = { x: event.clientX, y: event.clientY, wx: win.x, wy: win.y }
    const move = (moveEvent) => update(win.id, {
      x: Math.min(SCREEN_W - 40, Math.max(-win.w + 60, start.wx + (moveEvent.clientX - start.x) / scale)),
      y: Math.min(SCREEN_H - 30, Math.max(20, start.wy + (moveEvent.clientY - start.y) / scale)),
    })
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      dragCleanupRef.current = null
    }
    dragCleanupRef.current = up
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  function handleTerminalAction(action) {
    if (action.type === 'exit') closeWindow('terminal')
    if (action.type === 'openProject') onOpenProject?.(action.slug)
    if (action.type === 'openResume') openWindow('resume')
    if (action.type === 'openWindow' && windowDefaults[action.id]) openWindow(action.id)
    if (action.type === 'secret') onUnlockSecret?.(action.id)
    if (action.type === 'startIncident') onTriggerIncident?.(action.id)
    if (action.type === 'resolveIncident') onResolveIncident?.()
    if (action.type === 'screensaver') setSaver(true)
  }

  function renderContent(win) {
    const kind = win.id.split(':')[0]
    if (win.id.startsWith('career:')) {
      const item = career.find((entry) => entry.year === win.id.split(':')[1])
      if (!item) return null
      return (
        <div className="s7-doc">
          <strong>{item.role}</strong>
          <p className="s7-muted">{item.org} · {item.period || item.year}</p>
          <p>{item.detail}</p>
          {item.metrics?.length > 0 && <p className="s7-muted">Highlights: {item.metrics.join(' · ')}</p>}
        </div>
      )
    }
    if (kind === 'about') {
      const linkedinUrl = profile?.linkedin || 'https://www.linkedin.com/in/shubhankarthapliyal/'
      const githubUrl = profile?.github || 'https://github.com/Shubhankart101'
      const years = Number(profile?.years_experience) || 8
      const repos = Number(profile?.public_repositories) || 55
      const certs = Number(profile?.credentials_count) || 17
      const contribs = Number(profile?.contributions_last_year) || 461
      return (
        <div className="s7-about">
          <img src={`${import.meta.env.BASE_URL}profile-image.jpg`} alt="" />
          <div>
            <strong>{about.name}</strong>
            <p className="s7-muted">{about.role} · {years}+ yrs</p>
            <p>{about.bio}</p>
            <p className="s7-muted">{repos} public repos · {contribs}+ contribs/yr · {certs} verified credentials</p>
            <p className="s7-muted">Languages: {about.languages.join(', ')} · Hobbies: {about.hobbies.join(', ')}</p>
            <p><a href={linkedinUrl} target="_blank" rel="noreferrer">LinkedIn ↗</a> · <a href={githubUrl} target="_blank" rel="noreferrer">GitHub ↗</a></p>
          </div>
        </div>
      )
    }
    if (kind === 'career') {
      return (
        <div className="s7-grid">
          {career.map((item) => (
            <IconButton key={item.year} id={`career:${item.year}`} label={`${item.year} ${item.org}`} kind="folder" selected={selected === `career:${item.year}`} onSelect={setSelected} onOpen={(id) => openWindow(id, { title: `${item.year} · ${item.org}`, w: 360, h: 205 })} />
          ))}
        </div>
      )
    }
    if (kind === 'projects') return <ProjectsApp projects={projects} selected={selected} onSelect={setSelected} onOpenProject={onOpenProject} />
    if (kind === 'approach') return <ApproachApp />
    if (kind === 'github') return <GitHubApp />
    if (kind === 'music') return <MusicApp />
    if (kind === 'mail') return <MailApp profile={profile} />
    if (kind === 'resume') {
      return (
        <div className="s7-doc">
          <InteractiveResume
            profile={profile}
            resumeUrl={resumeUrl}
            compact
            onOpenProject={onOpenProject}
          />
        </div>
      )
    }
    if (kind === 'credentials') return <CredentialsApp />
    if (kind === 'map') return <ArchitectureApp projects={projects} onOpenProject={onOpenProject} />
    if (kind === 'guestbook') return <GuestbookApp />
    if (kind === 'paint') return <PaintApp />
    if (kind === 'calc') return <CalculatorApp />
    if (kind === 'telemetry') return <TelemetryApp />
    if (kind === 'audio') return <AudioMixerApp />
    if (kind === 'saver') return <ScreenSaverApp onTest={() => { setMenu(null); setSaver(true) }} />
    if (kind === 'mainframe') {
      return (
        <MainframeApp
          incident={incident}
          onTriggerIncident={onTriggerIncident}
          onResolveIncident={onResolveIncident}
          onOpenTerminal={() => openWindow('terminal')}
        />
      )
    }
    if (kind === 'monitor') {
      return (
        <ActivityMonitorApp
          secrets={secrets}
          incident={incident}
          onTriggerIncident={onTriggerIncident}
          onResolveIncident={onResolveIncident}
        />
      )
    }
    if (kind === 'terminal') {
      return (
        <MacTerminal
          projects={projects}
          profile={profile}
          secrets={secrets}
          incident={incident}
          onAction={handleTerminalAction}
        />
      )
    }
    if (kind === 'trash') {
      return (
        <div className="s7-doc">
          {trashEmptied ? (
            <>
              <p>The Trash is empty.</p>
              <p className="s7-muted">Freed 0.0 KB of legacy Jenkinsfiles &amp; unused NAT gateways.</p>
            </>
          ) : (
            <>
              <p>3 deprecated artifacts waiting:</p>
              <ul>
                <li><code>legacy-jenkinsfile.groovy</code></li>
                <li><code>unused-nat-gateway.tf</code></li>
                <li><code>todo-fix-later.sh</code></li>
              </ul>
              <button type="button" className="s7-button" onClick={() => { sound.back(); setTrashEmptied(true) }}>Empty Trash</button>
            </>
          )}
        </div>
      )
    }
    if (kind === 'aboutmac') return <div className="s7-doc"><strong>{city === 'moscow' ? 'Электроника МС 0511 · ДЕМОС 2.0' : 'System 7.5.3 · DevOps edition'}</strong><p className="s7-muted">Built-in memory: {Number(profile?.years_experience) || 8} years · {Number(profile?.public_repositories) || 55} repos · Secrets: {secrets.length}/5</p><p>Largest unused block: coffee.</p></div>
    if (kind === 'browser') {
      const project = projects.find((item) => item.slug === win.slug)
      if (!project) return null
      const study = buildCaseStudy(project)
      return (
        <div className="s7-browser">
          <div className="s7-location"><span>LOCATION:</span><input readOnly value={project.repo_url} aria-label="Location" /></div>
          <article className="s7-page">
            <h3>{project.title}</h3>
            <p>{project.summary}</p>
            <p className="s7-chips"><span>{project.category}</span>{project.stack.slice(0, 4).map((item) => <span key={item}>{item}</span>)}</p>
            <p className="s7-muted">{project.description}</p>
            {project.highlights?.length > 0 && (
              <section className="s7-highlights" aria-label="Key features">
                <strong>{city === 'moscow' ? 'ОСНОВНОЕ (README)' : 'README.TXT'}</strong>
                <ul>{project.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
              </section>
            )}
            {study && (
              <dl className="s7-case">
                <div><dt>Problem</dt><dd>{study.problem}</dd></div>
                <div><dt>Architecture</dt><dd>{study.architecture}</dd></div>
                <div><dt>Outcome</dt><dd>{study.outcome}</dd></div>
              </dl>
            )}
            <TraceStepper key={project.slug} project={project} compact />
            <p className="s7-actions">
              <a className="s7-button" href={project.repo_url} target="_blank" rel="noreferrer">Open repository ↗</a>
              <button className="s7-button" type="button" onClick={() => closeWindow('browser')}>Eject disk</button>
            </p>
          </article>
        </div>
      )
    }
    return null
  }

  return (
    <div
      className={`s7 s7-theme-${theme}`}
      ref={rootRef}
      style={{ width: SCREEN_W, height: SCREEN_H }}
      onPointerMove={resetIdle}
      onKeyDown={resetIdle}
      onPointerDown={(event) => {
        resetIdle()
        if (!(event.target instanceof Element && event.target.closest('.s7-menu'))) setMenu(null)
        if (event.target === event.currentTarget) setSelected(null)
      }}
    >
      <div className="s7-menubar">
        <div className="s7-menu">
          <button type="button" className={menu === 'apple' ? 'is-open' : ''} onClick={() => setMenu(menu === 'apple' ? null : 'apple')} aria-label="Apple menu">◆</button>
          {menu === 'apple' && (
            <div className="s7-dropdown">
              <button type="button" onClick={() => openWindow('aboutmac')}>About This Macintosh…</button>
              <button type="button" onClick={() => openWindow('saver')}>Control Panels ▸ Screen Saver…</button>
              <button type="button" onClick={() => openWindow('monitor')}>Activity Monitor…</button>
            </div>
          )}
        </div>
        <div className="s7-menu">
          <button type="button" className={menu === 'file' ? 'is-open' : ''} onClick={() => setMenu(menu === 'file' ? null : 'file')}>File</button>
          {menu === 'file' && (
            <div className="s7-dropdown">
              <button type="button" onClick={() => openWindow('terminal')}>New MacTerminal</button>
              <button type="button" onClick={() => openWindow('mainframe')}>Mainframe ES-1840</button>
              <button type="button" onClick={() => openWindow('map')}>Architecture Map</button>
              <button type="button" onClick={() => openWindow('guestbook')}>Desk Guestbook</button>
              <button type="button" onClick={() => openWindow('telemetry')}>Platform Telemetry</button>
              <button type="button" onClick={() => openWindow('audio')}>Office Audio Mixer</button>
              <button type="button" onClick={() => openWindow('paint')}>Pixel Paint</button>
              <button type="button" onClick={() => openWindow('calc')}>Calculator</button>
              <button type="button" onClick={() => { onTriggerIncident?.(); openWindow('terminal') }}>3AM Outage Drill</button>
            </div>
          )}
        </div>
        <div className="s7-menu">
          <button type="button" className={menu === 'edit' ? 'is-open' : ''} onClick={() => setMenu(menu === 'edit' ? null : 'edit')}>Edit</button>
          {menu === 'edit' && (
            <div className="s7-dropdown">
              <button type="button" onClick={() => { setSelected(null); setMenu(null) }}>Clear Selection</button>
              <button type="button" onClick={() => { navigator.clipboard?.writeText?.(window.location.href).catch(() => {}); setMenu(null) }}>Copy Portfolio Link</button>
            </div>
          )}
        </div>
        <div className="s7-menu">
          <button type="button" className={menu === 'view' ? 'is-open' : ''} onClick={() => setMenu(menu === 'view' ? null : 'view')}>View</button>
          {menu === 'view' && (
            <div className="s7-dropdown">
              <button type="button" onClick={() => { setTheme('teal'); setMenu(null) }}>Theme: Classic Teal</button>
              <button type="button" onClick={() => { setTheme('green'); setMenu(null) }}>Theme: Green UNIX</button>
              <button type="button" onClick={() => { setTheme('amber'); setMenu(null) }}>Theme: Amber CRT</button>
              <button type="button" onClick={() => { setMenu(null); setSaver(true) }}>Soviet CRT Screensaver</button>
              <button type="button" onClick={() => openWindow('saver')}>Choose Screen Saver…</button>
            </div>
          )}
        </div>
        <div className="s7-menu">
          <button type="button" className={menu === 'special' ? 'is-open' : ''} onClick={() => setMenu(menu === 'special' ? null : 'special')}>Special</button>
          {menu === 'special' && (
            <div className="s7-dropdown">
              <button type="button" onClick={() => openWindow('trash')}>Empty Trash…</button>
              <button type="button" onClick={() => { setWindows([]); setMenu(null); onEject?.() }}>Restart</button>
              <button type="button" onClick={() => { setMenu(null); onShutDown?.() }}>Shut Down</button>
            </div>
          )}
        </div>
        <div className="s7-menu">
          <button type="button" className={menu === 'help' ? 'is-open' : ''} onClick={() => setMenu(menu === 'help' ? null : 'help')}>Help</button>
          {menu === 'help' && (
            <div className="s7-dropdown">
              <button type="button" onClick={() => openWindow('monitor')}>Desk Secrets ({secrets.length}/5)…</button>
              <button type="button" onClick={() => openWindow('aboutmac')}>System Guide…</button>
            </div>
          )}
        </div>
        <span className="s7-clock">{clock}</span>
      </div>

      <nav className="s7-desktop-icons" aria-label="Desktop">
        {desktopIcons.map((item) => <IconButton key={item.id} id={item.id} label={item.label} kind={item.icon} selected={selected === item.id} onSelect={setSelected} onOpen={openWindow} />)}
      </nav>
      <div className="s7-trash"><IconButton id="trash" label="Trash" kind="trash" selected={selected === 'trash'} onSelect={setSelected} onOpen={openWindow} /></div>

      {windows.map((win) => (
        <section
          key={win.id}
          className={`s7-window${win.rolled ? ' is-rolled' : ''}${win.id === 'terminal' ? ' is-terminal' : ''}`}
          style={win.zoomed ? { left: 4, top: 24, width: SCREEN_W - 8, height: SCREEN_H - 28, zIndex: win.z } : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
          onPointerDown={() => raise(win.id)}
          aria-label={win.title}
        >
          <header className="s7-titlebar" onPointerDown={(event) => startDrag(event, win)} onDoubleClick={() => update(win.id, { rolled: !win.rolled })}>
            <button type="button" className="s7-close" onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()} onClick={() => closeWindow(win.id)} aria-label={`Close ${win.title}`} />
            <span className="s7-title">{win.title}</span>
            <button type="button" className="s7-zoom" onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()} onClick={() => update(win.id, { zoomed: !win.zoomed, rolled: false })} aria-label={`Zoom ${win.title}`} />
          </header>
          {!win.rolled && <div className="s7-body"><Suspense fallback={<p className="s7-muted">Loading…</p>}>{renderContent(win)}</Suspense></div>}
        </section>
      ))}
      {saver && <Suspense fallback={null}><SovietScreensaver onWake={() => resetIdle()} /></Suspense>}
    </div>
  )
}
