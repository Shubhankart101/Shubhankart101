import { useEffect, useState } from 'react'
import { getIstClockParts } from './explore/secrets.js'
import MacTerminal from './explore/MacTerminal.jsx'

const diskColors = ['#c8402f', '#e8a33d', '#3a6ea5', '#4f9d5d', '#8e6cc0', '#e9e3d1', '#2a2a2a']

const shortcuts = [
  { id: 'work', label: 'Work', icon: 'folder' },
  { id: 'experience', label: 'Career', icon: 'doc' },
  { id: 'contact', label: 'Rolodex', icon: 'card' },
]

const captions = {
  home: 'Desk · click an icon on the Mac',
  work: 'Work → pick a floppy from the rack',
  approach: 'Approach → the pipeline runs on the Mac',
  github: 'GitHub → the live repository index',
  experience: 'Experience → career.log',
  credentials: 'Credentials → certificates on file',
  spotify: 'Music → on repeat while shipping',
  contact: 'Contact → the Rolodex card',
}

function PixelIcon({ kind }) {
  const common = { width: 16, height: 16, viewBox: '0 0 16 16', shapeRendering: 'crispEdges', 'aria-hidden': true, className: 'pixel-icon' }
  if (kind === 'folder') return <svg {...common}><path d="M1.5 4.5h5l1 1h7v8h-13z" fill="#fff" stroke="#000" /><path d="M1.5 6.5h13" stroke="#000" /></svg>
  if (kind === 'doc') return <svg {...common}><path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#000" /><path d="M9.5 1.5v3h3M5 8.5h6M5 10.5h6M5 12.5h4" stroke="#000" /></svg>
  if (kind === 'card') return <svg {...common}><path d="M1.5 4.5h13v8h-13z" fill="#fff" stroke="#000" /><path d="M5.5 2.5h5v2M3 7.5h6M3 9.5h8" stroke="#000" /></svg>
  if (kind === 'terminal') return <svg {...common}><path d="M1.5 2.5h13v11h-13z" fill="#111" stroke="#000" /><path d="M4 6l2 2-2 2M8 10.5h3" stroke="#6fe65f" fill="none" /></svg>
  return <svg {...common}><path d="M2.5 2.5h10l1 1v10h-11z" fill="#fff" stroke="#000" /><path d="M5 2.5h6v4h-6z" fill="#111" /><path d="M4.5 9.5h7v4h-7z" fill="#e9e3d1" stroke="#000" /></svg>
}

function ScreenWindow({ title, children }) {
  return (
    <div className="screen-window" data-title={title}>
      <div className="screen-body">{children}</div>
    </div>
  )
}

function BeatContent({ beat, projects, profile }) {
  if (beat === 'work') {
    return (
      <ScreenWindow title="Projects">
        <ul className="screen-list">
          {projects.slice(0, 6).map((project) => <li key={project.slug}><PixelIcon kind="disk" />{project.title}</li>)}
          {projects.length === 0 && <li>Loading disks...</li>}
        </ul>
        <p className="screen-hint">Pick a disk from the rack →</p>
      </ScreenWindow>
    )
  }
  if (beat === 'approach') {
    return (
      <ScreenWindow title="pipeline.sh">
        <ul className="screen-log">
          <li>› plan ........ ok</li><li>› build ....... ok</li><li>› test ........ ok</li>
          <li>› release ..... ok</li><li>› deploy ...... ok</li><li className="is-live">› operate ..... live</li>
        </ul>
      </ScreenWindow>
    )
  }
  if (beat === 'github') {
    const repoCount = profile?.public_repositories || 55
    const contribsCount = profile?.contributions_last_year || 461
    return (
      <ScreenWindow title="GitHub">
        <p className="screen-mono">$ gh repo list Shubhankart101</p>
        <div className="screen-bars" aria-hidden="true"><span style={{ '--h': '82%' }} /><span style={{ '--h': '46%' }} /><span style={{ '--h': '64%' }} /><span style={{ '--h': '30%' }} /><span style={{ '--h': '54%' }} /></div>
        <p className="screen-hint">{repoCount} public repos · {contribsCount}+ contribs/yr ↓</p>
      </ScreenWindow>
    )
  }
  if (beat === 'experience') {
    return (
      <ScreenWindow title="career.log">
        <dl className="screen-career">
          <div><dt>2025 – now</dt><dd>Technical Lead · Microsoft FDE @ Wipro</dd></div>
          <div><dt>2021 – 25</dt><dd>DevOps Engineer · AAPC</dd></div>
          <div><dt>2018 – 21</dt><dd>Engineer · Mindtree</dd></div>
        </dl>
      </ScreenWindow>
    )
  }
  if (beat === 'credentials') {
    const credsCount = profile?.credentials_count || 17
    return (
      <ScreenWindow title="Certificates">
        <ul className="screen-list">
          <li><PixelIcon kind="doc" />Microsoft Certified FDE</li>
          <li><PixelIcon kind="doc" />DevOps Engineer Expert</li>
          <li><PixelIcon kind="doc" />GH-300: GitHub Copilot</li>
          <li><PixelIcon kind="doc" />Terraform Associate (003)</li>
        </ul>
        <p className="screen-hint">+ {Math.max(0, credsCount - 4)} more on file · 10 outage labs ↓</p>
      </ScreenWindow>
    )
  }
  if (beat === 'spotify') {
    return (
      <ScreenWindow title="Now Playing">
        <div className="screen-eq" aria-hidden="true">{Array.from({ length: 9 }, (_, index) => <span key={index} style={{ '--d': `${(index % 4) * 0.15}s` }} />)}</div>
        <p className="screen-hint">On repeat while shipping.</p>
      </ScreenWindow>
    )
  }
  if (beat === 'contact') {
    return (
      <ScreenWindow title="Rolodex">
        <div className="screen-rolodex">
          <strong>Shubhankar Thapliyal</strong>
          <span>Azure DevOps · Tech Lead</span>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <span className="screen-rolodex-links"><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a><a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a></span>
        </div>
      </ScreenWindow>
    )
  }
  return (
    <ScreenWindow title="About This Desk">
      <p><strong>Shubhankar Thapliyal</strong></p>
      <p>Microsoft Certified FDE · Technical Lead.</p>
      <p>{profile?.years_experience ?? 8}+ yrs · {profile?.public_repositories ?? 55} repos · {profile?.credentials_count ?? 17} certs</p>
      <p className="screen-hint">10 outage labs · 12-city CRT · IST live clock</p>
    </ScreenWindow>
  )
}

function DeskTerminal({ projects, profile, resumeUrl, onOpenProject, onClose }) {
  function handleAction(action) {
    if (action.type === 'exit') onClose()
    if (action.type === 'openProject') onOpenProject(action.slug)
    if (action.type === 'openResume') window.open(resumeUrl, '_blank', 'noopener')
    if (action.type === 'openWindow') {
      const section = { career: 'experience', projects: 'work' }[action.id]
      if (section) document.getElementById(section)?.scrollIntoView?.({ behavior: 'smooth' })
    }
  }

  return (
    <div className="screen-window screen-terminal" data-title="MacTerminal" onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <button className="terminal-close" type="button" onClick={onClose} aria-label="Close terminal" />
      <MacTerminal projects={projects} profile={profile} onAction={handleAction} />
    </div>
  )
}

export default function DeskScene({ active, projects, profile, resumeUrl, env, onOpenProject, terminalOpen, onTerminalChange }) {
  const beat = captions[active] ? active : 'home'
  const [ist, setIst] = useState(() => getIstClockParts(new Date()))
  const [sips, setSips] = useState(0)
  const [cubeTwists, setCubeTwists] = useState(0)
  const weather = env?.weather || 'clear'
  const period = env?.timePeriod || 'day'
  const temp = env?.weatherMeta?.temperatureC

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = getIstClockParts(new Date())
      setIst((prev) => (prev.timeShort === next.timeShort && prev.dayKey === next.dayKey ? prev : next))
    }, 10000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <aside className={`desk is-weather-${weather} is-period-${period}`} id="desk" aria-label="Interactive desk" data-beat={beat}>
      <div className="desk-room" aria-hidden="true">
        {weather !== 'clear' && <div className={`desk-weather-fx is-${weather}`} />}
        <div className="desk-poster desk-poster-left"><strong>{ist.day} {ist.monthShort}<br />{ist.timeShort} IST</strong><small>{ist.weekdayShort} {ist.year} · Asia/Kolkata</small></div>
        <div className="desk-poster desk-poster-right"><strong>Ship<br />it.</strong><small>{temp !== null && temp !== undefined ? `${temp}°C · ${weather}` : period}</small></div>
        <div className="desk-mat" />
      </div>

      <div className="desk-group">
        <div className="desk-mac">
          <div className="mac-bezel">
            <div className="mac-screen">
              <div className="mac-menubar" aria-hidden="true">
                <span className="mac-apple">◆</span><span>File</span><span>Edit</span><span>View</span><span>Special</span>
                <span className="mac-clock">{ist.timeShort} IST</span>
              </div>
              <nav className="mac-icons" aria-label="Mac desktop">
                {shortcuts.map(({ id, label, icon }) => (
                  <a key={id} className="mac-icon" href={`#${id}`} aria-current={beat === id ? 'true' : undefined}><PixelIcon kind={icon} /><span>{label}</span></a>
                ))}
                <a className="mac-icon" href={resumeUrl} download><PixelIcon kind="doc" /><span>CV.pdf</span></a>
                <button className="mac-icon" type="button" onClick={() => onTerminalChange(!terminalOpen)} aria-pressed={terminalOpen}><PixelIcon kind="terminal" /><span>Terminal</span></button>
              </nav>
              {terminalOpen
                ? <DeskTerminal projects={projects} profile={profile} resumeUrl={resumeUrl} onOpenProject={onOpenProject} onClose={() => onTerminalChange(false)} />
                : <BeatContent key={beat} beat={beat} projects={projects} profile={profile} />}
            </div>
          </div>
          <div className="mac-chin" aria-hidden="true"><span className="mac-badge">ST Classic</span><span className="mac-slot" /></div>
        </div>
        <div className="desk-keyboard" aria-hidden="true" />

        <div className={`floppy-rack${beat === 'work' ? ' is-beat' : ''}`} role="group" aria-label="Project disks">
          {projects.slice(0, 7).map((project, index) => (
            <button
              key={project.slug}
              type="button"
              className="floppy"
              style={{ '--disk': diskColors[index % diskColors.length] }}
              onClick={() => onOpenProject(project.slug)}
              aria-label={`Insert ${project.title} disk`}
            >
              <span className="floppy-bubble" aria-hidden="true">{project.title}</span>
            </button>
          ))}
          <span className="floppy-rack-front" aria-hidden="true" />
        </div>

        <button
          type="button"
          className="desk-mug"
          aria-label="Take a coffee sip"
          onClick={() => setSips((c) => c + 1)}
        >
          <span>/dev/<br />{sips ? `${sips}x` : 'coffee'}</span>
        </button>
        <button
          type="button"
          className="desk-cube"
          aria-label="Twist Rubik's cube"
          style={{ transform: `rotate(${-9 + cubeTwists * 90}deg)` }}
          onClick={() => setCubeTwists((c) => c + 1)}
        />
      </div>

      <p className="desk-caption"><span aria-hidden="true" />{captions[beat]} · {weather}{temp !== null && temp !== undefined ? ` ${temp}°C` : ''}</p>
    </aside>
  )
}
