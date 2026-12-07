import { useEffect, useMemo, useState } from 'react'
import {
  createContact,
  getGithubRepos,
  getSpotifyData,
  hasConfiguredApi,
  hasContactEndpoint,
  loadStaticGithubRepos,
} from '../api.js'
import { filterRepositories, summarizeRepositories } from '../repositoryStats.js'
import { certifications, runbooks, skillChips, stages } from './content.js'
import { isFeatured } from './featured.js'
import { IconButton } from './s7kit.jsx'
import { sound } from './sound.js'
import { useLoad } from './useLoad.js'

const githubFallback = 'https://github.com/Shubhankart101?tab=repositories'

export function ProjectsApp({ projects, selected, onSelect, onOpenProject }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const categories = useMemo(() => ['All', ...new Set(projects.map((project) => project.category))], [projects])
  const visible = projects.filter((project) => {
    const text = `${project.title} ${project.summary} ${project.stack.join(' ')}`.toLowerCase()
    return text.includes(query.trim().toLowerCase()) && (category === 'All' || project.category === category)
  })
  return (
    <div className="s7-app">
      <div className="s7-toolbar">
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find…" aria-label="Find projects" />
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Project category">
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <span className="s7-muted">{visible.length} items</span>
      </div>
      <div className="s7-grid">
        {visible.map((project) => (
          <IconButton key={project.slug} id={project.slug} label={project.title} kind="disk" selected={selected === project.slug} onSelect={onSelect} onOpen={(slug) => onOpenProject?.(slug)} />
        ))}
        {!visible.length && <p className="s7-muted">{projects.length ? 'No disks match.' : 'Loading disks…'}</p>}
      </div>
    </div>
  )
}

export function ApproachApp() {
  const [index, setIndex] = useState(0)
  const stage = stages[index]
  const step = (delta) => { sound.blip(700 + delta * 80); setIndex((current) => (current + delta + stages.length) % stages.length) }
  return (
    <div className="s7-approach">
      <ol className="s7-stages" role="tablist" aria-label="Delivery stages">
        {stages.map((item, itemIndex) => (
          <li key={item.label}>
            <button type="button" role="tab" aria-selected={itemIndex === index} className={itemIndex === index ? 'is-active' : ''} onClick={() => { sound.blip(); setIndex(itemIndex) }}>
              {String(itemIndex + 1).padStart(2, '0')} {item.label}
            </button>
          </li>
        ))}
      </ol>
      <div className="s7-stage" role="tabpanel">
        <p className="s7-muted">STAGE {index + 1} OF {stages.length}</p>
        <strong>{stage.title}</strong>
        <p>{stage.detail}</p>
        <p className="s7-actions">
          <button type="button" className="s7-button" onClick={() => step(-1)}>← Prev</button>
          <button type="button" className="s7-button" onClick={() => step(1)}>Next →</button>
        </p>
      </div>
    </div>
  )
}

export function GitHubApp() {
  const { status, data: initialRepos, error } = useLoad(getGithubRepos)
  const [liveRepos, setLiveRepos] = useState(null)
  const [snapshotFallback, setSnapshotFallback] = useState(null)
  const [scope, setScope] = useState('featured')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('updated')

  useEffect(() => {
    if (status === 'error' && !snapshotFallback && typeof loadStaticGithubRepos === 'function') {
      const controller = new AbortController()
      loadStaticGithubRepos({ signal: controller.signal, cache: 'no-cache' })
        .then((list) => { if (Array.isArray(list) && list.length) setSnapshotFallback(list) })
        .catch(() => {})
      return () => controller.abort()
    }
    return undefined
  }, [status, snapshotFallback])

  useEffect(() => {
    const interval = window.setInterval(() => {
      getGithubRepos().then(setLiveRepos).catch(() => {})
    }, 300_000)
    return () => window.clearInterval(interval)
  }, [])

  const sourceRepos = liveRepos ?? initialRepos ?? snapshotFallback
  if (status === 'loading' && !sourceRepos) return <p className="s7-muted">Dialling api.github.com…</p>
  if (!sourceRepos && status === 'error') return <div className="s7-doc"><p>{error}</p><a className="s7-button" href={githubFallback} target="_blank" rel="noreferrer">Open GitHub ↗</a></div>

  const allSummary = summarizeRepositories(sourceRepos)
  const data = scope === 'all' ? sourceRepos : sourceRepos.filter((repo) => isFeatured(repo.name))
  const summary = summarizeRepositories(data)
  const repos = filterRepositories(data, { query, sort })
  const top = summary.languages.slice(0, 5)
  return (
    <div className="s7-app">
      <dl className="s7-stats">
        {[['Public', allSummary.repositories], ['Featured', summary.repositories], ['Stars', allSummary.stars], ['Languages', allSummary.languages.length]].map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <div className="s7-langs" aria-label="Languages">
        {top.map((language) => (
          <div key={language.name}><span>{language.name}</span><i style={{ width: `${(language.repositories / Math.max(summary.repositories, 1)) * 100}%` }} /><b>{language.repositories}</b></div>
        ))}
      </div>
      <div className="s7-toolbar">
        <button
          type="button"
          className="s7-button"
          onClick={() => setScope((prev) => (prev === 'featured' ? 'all' : 'featured'))}
        >
          {scope === 'featured' ? `All (${allSummary.repositories})` : 'Featured only'}
        </button>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Filter ${scope} repos…`} aria-label="Filter repositories" />
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort repositories">
          <option value="updated">Recently updated</option><option value="stars">Stars</option><option value="name">Name</option>
        </select>
      </div>
      <ul className="s7-list">
        {repos.map((repo) => (
          <li key={repo.name}>
            <a href={repo.url} target="_blank" rel="noreferrer">{repo.name}</a>
            <span className="s7-muted">{repo.language} · ★{repo.stars}{repo.isFork ? ' · fork' : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MusicApp() {
  const { status, data, error } = useLoad(getSpotifyData)
  const [trackId, setTrackId] = useState(null)
  if (status === 'loading') return <p className="s7-muted">Spinning up the record player…</p>
  if (status === 'error') return <p>{error}</p>
  const current = data.nowPlaying?.track ?? data.lastPlayed?.track ?? data.lastPlayed ?? data.topTracks?.[0]
  const tracks = data.topTracks ?? []
  const playing = trackId ?? current?.id
  return (
    <div className="s7-app">
      <p className="s7-muted">{data.nowPlaying?.isPlaying ? 'NOW PLAYING' : 'ON REPEAT'} · {data.rangeLabel}</p>
      {playing ? (
        <iframe
          key={playing}
          title="Spotify player"
          className="s7-spotify"
          src={`https://open.spotify.com/embed/track/${playing}?utm_source=generator&theme=0`}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      ) : !tracks.length && <p className="s7-muted">No tracks loaded right now.</p>}
      <ol className="s7-list s7-tracks">
        {tracks.map((track, index) => (
          <li key={track.id}>
            <button type="button" className={track.id === playing ? 'is-active' : ''} onClick={() => { sound.click(); setTrackId(track.id) }}>
              <span>{String(index + 1).padStart(2, '0')}</span><strong>{track.name}</strong><span className="s7-muted">{track.artists}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function MailApp({ profile }) {
  const [state, setState] = useState({ status: 'idle', error: '', mailtoUrl: '' })
  const canUseApi = hasContactEndpoint ?? hasConfiguredApi
  const openMailtoDraft = (values) => {
    const recipient = profile?.email || 'shubhankar.thapliyal@gmail.com'
    const body = `${values.message}\n\n— ${values.name} (${values.email})`
    const url = `mailto:${recipient}?subject=${encodeURIComponent(values.subject || 'Hello from your desk')}&body=${encodeURIComponent(body)}`
    window.location.href = url
    return url
  }

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    if (!canUseApi) {
      const url = openMailtoDraft(values)
      setState({ status: 'sent', error: '', mailtoUrl: url })
      return
    }
    setState({ status: 'sending', error: '', mailtoUrl: '' })
    try {
      await createContact(values)
      form.reset()
      sound.coin()
      setState({ status: 'sent', error: '', mailtoUrl: '' })
    } catch (error) {
      if (error?.mailtoUrl) {
        window.location.href = error.mailtoUrl
        setState({ status: 'sent', error: '', mailtoUrl: error.mailtoUrl })
        return
      }
      setState({ status: 'error', error: error.message, mailtoUrl: '' })
    }
  }
  return (
    <form className="s7-mail" onSubmit={submit}>
      <label>To:<input readOnly value={profile.email ?? ''} /></label>
      <label>From:<input name="name" required maxLength="100" placeholder="Your name" autoComplete="name" /></label>
      <label>Reply to:<input name="email" type="email" required maxLength="254" placeholder="you@example.com" autoComplete="email" /></label>
      <label>Subject:<input name="subject" maxLength="150" placeholder="What's it about?" /></label>
      <textarea name="message" required minLength="20" maxLength="5000" rows="5" placeholder="What are you working on?" aria-label="Message" />
      <p className="s7-actions">
        <button className="s7-button" type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : 'Send'}</button>
        {state.status === 'sent' && (
          <span role="status">
            ✓ {!canUseApi || state.mailtoUrl ? 'Opened in your mail app.' : 'Message received. I will be in touch.'}
          </span>
        )}
        {state.status === 'error' && <span role="alert" className="s7-error">{state.error}</span>}
      </p>
    </form>
  )
}

export function CredentialsApp() {
  const [tab, setTab] = useState('certs')
  const [runbookId, setRunbookId] = useState(runbooks[0].id)
  const [copied, setCopied] = useState(false)
  const runbook = runbooks.find((item) => item.id === runbookId)
  const tabs = [['certs', `Certificates (${certifications.length})`], ['skills', 'Skills'], ['runbooks', 'Runbooks']]
  return (
    <div className="s7-app">
      <div className="s7-tabs" role="tablist" aria-label="Credentials views">
        {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-active' : ''} onClick={() => { sound.blip(); setTab(id) }}>{label}</button>)}
      </div>
      {tab === 'certs' && (
        <ul className="s7-list" role="tabpanel">
          {certifications.map((cert) => <li key={cert.name}><strong>{cert.name}</strong><span className="s7-muted">{cert.tier} · {cert.valid}</span></li>)}
        </ul>
      )}
      {tab === 'skills' && <p className="s7-chips" role="tabpanel">{skillChips.map((skill) => <span key={skill}>{skill}</span>)}</p>}
      {tab === 'runbooks' && (
        <div className="s7-doc" role="tabpanel">
          <select value={runbookId} onChange={(event) => { setRunbookId(event.target.value); setCopied(false) }} aria-label="Runbook">
            {runbooks.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <ol>{runbook.steps.map((item) => <li key={item}>{item}</li>)}</ol>
          <p className="s7-cmd"><code>{runbook.cmd}</code>
            <button type="button" className="s7-button" onClick={() => { navigator.clipboard?.writeText(runbook.cmd)?.catch?.(() => {}); setCopied(true); sound.blip(1100) }}>{copied ? 'Copied' : 'Copy'}</button>
          </p>
        </div>
      )}
    </div>
  )
}
