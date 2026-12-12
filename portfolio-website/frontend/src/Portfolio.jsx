import { useCallback, lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CodeXml,
  Copy,
  Download,
  Eye,
  EyeOff,
  Mail,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { apiBaseUrl, createContact, getContributions, getGithubRepos, getPlatformStatus, getProfile, getProject, getProjects, hasConfiguredApi, hasContactEndpoint, loadStaticGithubRepos, loadStaticProfile } from './api.js'
import { about, buildCaseStudy, career, education, enterpriseCaseStudies, internship, proofPoints } from './data/portfolioContent.js'
import { DESK_ATMOSPHERE_PRESETS, parsePortfolioDeepLink, ROLE_SPOTLIGHTS } from './data/deepLinks.js'
import { ArchitectureMap } from './components/ArchitectureMap.jsx'
import { GuestbookSection } from './components/GuestbookSection.jsx'
import InteractiveResume from './components/InteractiveResume.jsx'
import LegacyAtmosphereBackdrop from './components/LegacyAtmosphereBackdrop.jsx'
import { MetaOpsDrawer } from './components/MetaOpsDrawer.jsx'
import { TraceStepper } from './components/TraceStepper.jsx'
import CommandPalette from './CommandPalette.jsx'
import CredentialsAndLab from './CredentialsAndLab.jsx'
import DeliveryStory from './DeliveryStory.jsx'
import RepositoryStats from './RepositoryStats.jsx'
import SpotifyPlayer from './SpotifyPlayer.jsx'
import XpLogin from './XpLogin.jsx'
import { getEnvironmentProfile, getIstClockParts, TIME_MODES, WEATHER_MODES } from './explore/secrets.js'
import { sound } from './explore/sound.js'
import { DeskBoundary, DeskLoader } from './explore/DeskBoundary.jsx'
import { copySceneLink } from './explore/scenePrefs.js'
import { getVisibleProjects, readCleanMode, writeCleanMode } from './legacyViewPrefs.js'
import './Portfolio.css'
import './retro.css'

// Explore mode (three.js) is only downloaded when a WebGL-capable browser shows the desk.
const DeskStage = lazy(() => import('./explore/DeskStage.jsx'))
const LegacyDeskScene = lazy(() => import('./DeskScene.jsx'))

function supportsWebGL() {
  if (typeof window === 'undefined' || /jsdom/i.test(window.navigator.userAgent)) return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches))
  useEffect(() => {
    const media = window.matchMedia?.(query)
    if (!media) return undefined
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

const categories = ['All', 'API', 'Automation', 'Data', 'DevOps', 'Platform', 'Product']
const navigation = [
  { label: 'Work', id: 'work' },
  { label: 'Approach', id: 'approach' },
  { label: 'GitHub', id: 'github' },
  { label: 'Experience', id: 'experience' },
  { label: 'Credentials', id: 'credentials' },
  { label: 'Music', id: 'spotify' },
  { label: 'Contact', id: 'contact' },
]
const profileReadmeUrl = 'https://github.com/Shubhankart101/Shubhankart101#readme'
const staticPortfolioUrl = 'https://shubhankart101.github.io/Shubhankart101/'
const fallbackProfile = {
  email: 'shubhankar.thapliyal@gmail.com',
  linkedin: 'https://www.linkedin.com/in/shubhankarthapliyal',
  github: 'https://github.com/Shubhankart101',
  years_experience: 8,
  deployment_improvement: 35,
  incident_resolution_improvement: 25,
  genai_scripting_reduction: 60,
  credentials_count: 17,
  public_repositories: 55,
  source_repositories: 42,
  contributions_last_year: 460,
}
const resumeUrl = hasConfiguredApi ? `${apiBaseUrl}/resume/` : `${import.meta.env.BASE_URL}RESUME.pdf`

// Long repository names (e.g. BoundedGraphRunner) get line-break opportunities at camelCase boundaries.
function breakableTitle(title) {
  return title.split(/(?<=[a-z0-9])(?=[A-Z])/).flatMap((part, index) => (index ? [<wbr key={index} />, part] : [part]))
}

function ProjectDialog({ slug, onClose, onCopyClone }) {
  const [project, setProject] = useState(null)
  const [error, setError] = useState('')
  const [copiedClone, setCopiedClone] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getProject(slug, { signal: controller.signal })
      .then(setProject)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
    return () => controller.abort()
  }, [slug])

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const study = useMemo(() => buildCaseStudy(project), [project])

  return (
    <div className="dialog-scrim" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="project-dialog mac-window" data-title={`${slug.toLowerCase()}.info`} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <button className="icon-button dialog-close" type="button" onClick={onClose} aria-label="Close project details"><X size={20} /></button>
        {project ? <>
          <p className="eyebrow">{project.category} / SELECTED WORK</p>
          <h2 id="dialog-title">{project.title}</h2>
          <p className="dialog-summary">{project.summary}</p>
          <p className="dialog-description">{project.description}</p>
          <ul className="stack-list" aria-label="Technologies">{project.stack.map((item) => <li key={item}>{item}</li>)}</ul>
          {project.highlights?.length > 0 && (
            <section className="project-highlights" aria-labelledby="dialog-highlights">
              <h3 id="dialog-highlights">From the README</h3>
              <ul>{project.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          )}
          {study && (
            <dl className="case-study" aria-label="Case study highlights">
              <div><dt>Problem</dt><dd>{study.problem}</dd></div>
              <div><dt>Architecture</dt><dd>{study.architecture}</dd></div>
              <div><dt>Outcome</dt><dd>{study.outcome}</dd></div>
            </dl>
          )}
          <TraceStepper key={project.slug} project={project} />
          <div className="dialog-actions">
            <a className="button button-dark" href={project.repo_url} target="_blank" rel="noreferrer">View repository <ArrowUpRight size={17} /></a>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                onCopyClone?.(`git clone ${project.repo_url}.git`)
                setCopiedClone(true)
              }}
            >
              <Copy size={15} /> {copiedClone ? 'Clone command copied' : 'Copy git clone'}
            </button>
          </div>
        </> : error ? <div className="dialog-error"><p role="alert" className="form-error">{error}</p><a className="text-link" href={staticPortfolioUrl} target="_blank" rel="noreferrer">Open static GitHub Pages backup <ArrowUpRight size={15} /></a><a className="text-link" href={profileReadmeUrl} target="_blank" rel="noreferrer">Open profile README backup <ArrowUpRight size={15} /></a></div> : <p className="dialog-loading" aria-live="polite">Loading project details...</p>}
      </section>
    </div>
  )
}

function ResumeDialog({ profile, resumeUrl, onClose, onCopyEmail, onOpenProject, onNotify }) {
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return (
    <div className="dialog-scrim" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="project-dialog resume-dialog mac-window" data-title="cv-interactive.pdf" role="dialog" aria-modal="true" aria-labelledby="resume-dialog-title">
        <button className="icon-button dialog-close" type="button" onClick={onClose} aria-label="Close resume preview"><X size={20} /></button>
        <p className="eyebrow">INTERACTIVE CURRICULUM VITAE · ATS VERIFIED</p>
        <h2 id="resume-dialog-title">{about.name}</h2>
        <p className="dialog-summary">{about.role} · {about.location}</p>
        <InteractiveResume
          profile={profile}
          resumeUrl={resumeUrl}
          onCopyEmail={onCopyEmail}
          onNotify={onNotify}
          onOpenProject={(slug) => {
            onClose()
            onOpenProject?.(slug)
          }}
        />
      </section>
    </div>
  )
}

export default function Portfolio() {
  const [deepLink] = useState(() => (
    typeof window !== 'undefined'
      ? parsePortfolioDeepLink(window.location.search)
      : { spotlight: null, app: null, project: null, time: null, weather: null, classic: false }
  ))
  const [spotlight, setSpotlight] = useState(() => deepLink.spotlight)
  const [deskPresetApp, setDeskPresetApp] = useState(() => deepLink.app)
  const [selectedPresetId, setSelectedPresetId] = useState(() => {
    const matched = DESK_ATMOSPHERE_PRESETS.find(
      (item) => item.time === deepLink.time && item.weather === deepLink.weather,
    )
    return matched?.id || DESK_ATMOSPHERE_PRESETS[0].id
  })
  const [activeCaseId, setActiveCaseId] = useState(() => enterpriseCaseStudies[0].id)
  const [profile, setProfile] = useState(fallbackProfile)
  const [projects, setProjects] = useState([])
  const [showAllProjects, setShowAllProjects] = useState(false)
  const [cleanMode, setCleanMode] = useState(readCleanMode)
  const [query, setQuery] = useState(() => deepLink.spotlight?.searchQuery || '')
  const [category, setCategory] = useState('All')
  const [activeSection, setActiveSection] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projectsError, setProjectsError] = useState('')
  const [activeProject, setActiveProject] = useState(() => deepLink.project || null)
  const [metaOpsOpen, setMetaOpsOpen] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [contactStatus, setContactStatus] = useState('idle')
  const [contactError, setContactError] = useState('')
  const [contactMailto, setContactMailto] = useState('')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [terminalOpen, setTerminalOpen] = useState(false)
  const [deskProjects, setDeskProjects] = useState([])
  const [liveEnv, setLiveEnv] = useState(() => sound.getEnvironment?.() || { timeMode: 'auto', timePeriod: 'day', weatherMode: 'auto', weather: 'clear', weatherMeta: {} })
  const [ambienceMode, setAmbienceMode] = useState(() => sound.getAmbienceMode?.() || 'off')
  const [audioMuted, setAudioMuted] = useState(() => Boolean(sound.isMuted?.()))
  const [ambienceVolume, setAmbienceVolume] = useState(() => sound.getAmbienceVolume?.() ?? 0.78)
  const [platformStatus, setPlatformStatus] = useState({ status: 'ONLINE', sha: 'main', updatedAt: '' })
  const [exploring, setExploring] = useState(false)
  const [loggedIn, setLoggedIn] = useState(() => {
    try { return typeof window !== 'undefined' && window.sessionStorage?.getItem('desk-session-active') === '1' } catch { return false }
  })
  const [loginExitMode, setLoginExitMode] = useState('boot')
  const [istNow, setIstNow] = useState(() => getIstClockParts(new Date()))
  useEffect(() => {
    const t = window.setInterval(() => {
      const next = getIstClockParts(new Date())
      setIstNow((prev) => (prev.timeShort === next.timeShort && prev.dayKey === next.dayKey ? prev : next))
    }, 15000)
    return () => window.clearInterval(t)
  }, [])
  const [classicMode, setClassicMode] = useState(() => (
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('classic')
  ))
  const webgl = useMemo(() => supportsWebGL(), [])
  const deskOnly = webgl && !classicMode
  const wideDesk = useMediaQuery('(min-width: 1101px)')
  const deferredQuery = useDeferredValue(query)
  const canSubmitContact = hasContactEndpoint ?? hasConfiguredApi

  const activePreset = DESK_ATMOSPHERE_PRESETS.find((item) => item.id === selectedPresetId) || DESK_ATMOSPHERE_PRESETS[0]
  const resolvedPeriod = liveEnv.timePeriod || 'day'
  const resolvedWeather = liveEnv.weather || 'clear'
  const envProfile = useMemo(() => getEnvironmentProfile(resolvedPeriod, resolvedWeather), [resolvedPeriod, resolvedWeather])
  const activeCase = enterpriseCaseStudies.find((item) => item.id === activeCaseId) || enterpriseCaseStudies[0]
  const visibleProjects = getVisibleProjects(projects, showAllProjects)

  useEffect(() => {
    document.documentElement.dataset.cleanMode = String(cleanMode)
    writeCleanMode(cleanMode)
    return () => { delete document.documentElement.dataset.cleanMode }
  }, [cleanMode])

  function switchView(toClassic, preset = null) {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (toClassic) {
        url.searchParams.set('classic', '1')
      } else {
        url.searchParams.delete('classic')
      }
      const currentEnv = sound.getEnvironment?.()
      const nextTime = preset?.time || currentEnv?.timeMode
      const nextWeather = preset?.weather || currentEnv?.weatherMode
      if (nextTime) url.searchParams.set('time', nextTime)
      if (nextWeather) url.searchParams.set('weather', nextWeather)
      if (preset) {
        if (preset.app) url.searchParams.set('app', preset.app)
        else url.searchParams.delete('app')
      }
      window.history.pushState({}, '', url)
      window.scrollTo?.({ top: 0, behavior: 'auto' })
    }
    if (!toClassic && preset) {
      setDeskPresetApp(preset.app || null)
    }
    setClassicMode(toClassic)
    setExploring(false)
    setLoginExitMode('boot')
    if (!toClassic) {
      sound.unlock?.()
      let ambienceOptedOut = false
      try { ambienceOptedOut = window.sessionStorage?.getItem('desk-ambience-off') === '1' } catch { /* ignore */ }
      if (!ambienceOptedOut && !sound.isMuted() && sound.getAmbienceMode() === 'off') sound.setAmbienceMode('office')
    }
    if (!toClassic) {
      try { window.sessionStorage?.setItem('desk-session-active', '1') } catch { /* ignore */ }
      setLoggedIn(true)
    }
  }

  function launchDeskPreset(event, preset) {
    setSelectedPresetId(preset.id)
    if (webgl) {
      event?.preventDefault?.()
      switchView(false, preset)
    }
  }

  useEffect(() => {
    const syncFromUrl = () => {
      setClassicMode(new URLSearchParams(window.location.search).has('classic'))
      setExploring(false)
      setLoginExitMode('boot')
    }
    window.addEventListener('popstate', syncFromUrl)
    return () => window.removeEventListener('popstate', syncFromUrl)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getPlatformStatus?.({ signal: controller.signal })
      ?.then((info) => {
        if (info?.status) setPlatformStatus(info)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const unsubEnv = sound.subscribeEnvironment?.((nextEnv) => setLiveEnv(nextEnv))
    const unsubMute = sound.subscribe?.((val) => setAudioMuted(Boolean(val)))
    const unsubAmb = sound.subscribeAmbience?.(() => {
      setAmbienceMode(sound.getAmbienceMode?.() || 'off')
      setAmbienceVolume(sound.getAmbienceVolume?.() ?? 0.78)
    })
    const initialEnv = {}
    if (TIME_MODES.includes(deepLink.time)) initialEnv.timeMode = deepLink.time
    if (WEATHER_MODES.includes(deepLink.weather)) initialEnv.weather = deepLink.weather
    if (Object.keys(initialEnv).length > 0) sound.setEnvironment?.(initialEnv)
    sound.startLiveWeatherSync?.()
    return () => {
      unsubEnv?.()
      unsubMute?.()
      unsubAmb?.()
    }
  }, [deepLink.time, deepLink.weather])

  const toastTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), [])

  function showToast(message) {
    window.clearTimeout(toastTimerRef.current)
    setToastMessage(message)
    toastTimerRef.current = window.setTimeout(() => setToastMessage(''), 2200)
  }

  const showToastRef = useRef(showToast)
  useEffect(() => { showToastRef.current = showToast })

  function applyProjectFilters(nextQuery, nextCategory) {
    if (nextQuery === query && nextCategory === category) return
    setQuery(nextQuery)
    setCategory(nextCategory)
    setProjectsError('')
    if (nextQuery === deferredQuery && nextCategory === category) {
      setProjectsLoading(false)
      return
    }
    setProjectsLoading(true)
  }

  async function copyToClipboard(text, label) {
    try {
      await navigator.clipboard?.writeText(text)
    } catch {
      // Ignore if clipboard is unavailable in test/restricted context
    }
    showToast(`${label} copied`)
  }

  const switchViewRef = useRef(switchView)
  useEffect(() => { switchViewRef.current = switchView })

  useEffect(() => {
    function cycle(list, active) {
      return list[(Math.max(0, list.indexOf(active)) + 1) % list.length]
    }
    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((prev) => !prev)
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && target.matches('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('[role="dialog"], .desk-3d.is-exploring')) return
      const key = event.key.toLowerCase()
      const env = sound.getEnvironment?.()
      if (key === 't') {
        const next = cycle(TIME_MODES, env?.timeMode)
        sound.setEnvironment?.({ timeMode: next })
        showToastRef.current(`Shift switched to ${next.toUpperCase()}`)
      } else if (key === 'w') {
        const next = cycle(WEATHER_MODES, env?.weatherMode)
        sound.setEnvironment?.({ weather: next })
        showToastRef.current(`Weather switched to ${next.toUpperCase()}`)
      } else if (key === 'm') {
        sound.unlock?.()
        sound.setMuted?.(!sound.isMuted())
        showToastRef.current(sound.isMuted() ? 'Audio muted' : 'Audio unmuted')
      } else if (key === 'c') {
        copySceneLink({ classic: true }).then((result) => showToastRef.current(result.ok ? 'Scene link copied' : 'Could not copy the scene link'))
      } else if (key === 'v' && webgl) {
        switchViewRef.current(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [webgl])

  const handleRepoSummaryChange = useCallback((summary) => {
    if (!summary || !summary.repositories) return
    const baseYears = Math.max(8, getIstClockParts().year - 2018)
    setProfile((prev) => ({
      ...prev,
      years_experience: Math.max(baseYears, Number(prev.years_experience) || baseYears),
      public_repositories: summary.repositories,
      source_repositories: summary.sourceRepositories,
      stars: summary.stars,
    }))
  }, [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const baseYears = Math.max(8, getIstClockParts().year - 2018)

    const loadProfileData = () =>
      getProfile({ signal: controller.signal }).catch((error) => {
        if (error?.name === 'AbortError') throw error
        return loadStaticProfile({ signal: controller.signal, cache: 'no-cache' })
      })

    loadProfileData()
      .then((nextProfile) => {
        if (!cancelled && nextProfile) {
          setProfile((prev) => ({
            ...prev,
            ...nextProfile,
            years_experience: Math.max(baseYears, Number(nextProfile.years_experience) || baseYears),
          }))
        }
      })
      .catch(() => {})

    async function refreshContributionsAnd3DRepos() {
      let contrib = null
      try {
        contrib = await getContributions?.({ signal: controller.signal })
      } catch {
        contrib = null
      }
      if (!cancelled && contrib?.totalContributions) {
        setProfile((prev) => ({
          ...prev,
          years_experience: Math.max(baseYears, Number(prev.years_experience) || baseYears),
          contributions_last_year: Number(contrib.totalContributions),
        }))
      }
      if (!deskOnly) return
      let repos = null
      try {
        repos = await getGithubRepos({ signal: controller.signal })
      } catch (err) {
        if (err?.name === 'AbortError') return
        try {
          repos = await loadStaticGithubRepos({ signal: controller.signal, cache: 'no-cache' })
        } catch {
          repos = null
        }
      }
      if (!cancelled && Array.isArray(repos) && repos.length > 0) {
        const sourceCount = repos.filter((r) => !r.isFork).length
        const starsCount = repos.reduce((sum, r) => sum + (Number(r.stars) || 0), 0)
        setProfile((prev) => ({
          ...prev,
          years_experience: Math.max(baseYears, Number(prev.years_experience) || baseYears),
          public_repositories: repos.length,
          source_repositories: sourceCount,
          stars: starsCount,
        }))
      }
    }

    refreshContributionsAnd3DRepos()
    const timer = window.setInterval(refreshContributionsAnd3DRepos, 300_000)
    const onOnline = () => refreshContributionsAnd3DRepos()
    window.addEventListener('online', onOnline)

    return () => {
      cancelled = true
      controller.abort()
      window.clearInterval(timer)
      window.removeEventListener('online', onOnline)
    }
  }, [deskOnly])

  useEffect(() => {
    const updateProgress = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight
      const currentScroll = document.documentElement.scrollTop || window.scrollY
      const progress = scrollableHeight > 0 ? Math.min(currentScroll / scrollableHeight, 1) : 0
      document.documentElement.style.setProperty('--page-progress', `${progress * 100}%`)
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    return () => {
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  useEffect(() => {
    const updateActiveSection = () => {
      const marker = window.innerHeight * 0.28
      const currentSection = navigation
        .map(({ id }) => document.getElementById(id))
        .filter((section) => section && section.getBoundingClientRect().top <= marker)
        .at(-1)
      setActiveSection(currentSection?.id ?? '')
    }

    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('resize', updateActiveSection)
    return () => {
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('resize', updateActiveSection)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getProjects({ q: deferredQuery, category, signal: controller.signal })
      .then((items) => {
        setProjects(items)
        if (!deferredQuery && category === 'All') setDeskProjects(items)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setProjectsError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setProjectsLoading(false)
      })
    return () => controller.abort()
  }, [deferredQuery, category, reloadKey])

  async function handleContactSubmit(event) {
    event.preventDefault()
    setContactStatus('submitting')
    setContactError('')
    setContactMailto('')
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    try {
      await createContact(values)
      form.reset()
      setContactStatus('sent')
    } catch (error) {
      setContactError(error.message)
      if (error?.mailtoUrl) setContactMailto(error.mailtoUrl)
      setContactStatus('error')
    }
  }

  if (deskOnly) {
    if (!loggedIn) {
      return (
        <XpLogin
          key={loginExitMode}
          loggingOff={loginExitMode === 'logoff'}
          initialPhase={loginExitMode === 'shutdown' ? 'shutdown' : loginExitMode === 'logoff' ? 'logoff' : null}
          onLogin={() => {
            try { window.sessionStorage?.setItem('desk-session-active', '1') } catch { /* ignore */ }
            setLoginExitMode('boot')
            setLoggedIn(true)
            sound.unlock?.()
            if (!sound.isMuted() && sound.getAmbienceMode() === 'off') sound.setAmbienceMode('office')
          }}
          onClassic={() => switchView(true)}
          onPrefetch={() => import('./explore/DeskStage.jsx')}
        />
      )
    }
    // The desk is the whole site: every section lives on a prop or a Mac app.
    return (
      <main className="desk-3d is-exploring" id="main" aria-label="Shubhankar Thapliyal's interactive desk">
        <h1 className="sr-only">Shubhankar Thapliyal — Microsoft Certified Forward Deployed Engineer &amp; Azure DevOps Technical Lead</h1>
        <DeskBoundary onLegacy={() => switchView(true)}>
          <Suspense fallback={<DeskLoader onLegacy={() => switchView(true)} />}>
            <DeskStage
              mode="explore"
              beat="home"
              projects={deskProjects}
              profile={profile}
              resumeUrl={resumeUrl}
              initialApp={deskPresetApp}
              initialProject={deepLink.project}
              onOpenClassic={() => switchView(true)}
              onLogOff={() => {
                try { window.sessionStorage?.removeItem('desk-session-active') } catch { /* ignore */ }
                sound.setAmbience(false)
                setLoginExitMode('logoff')
                setLoggedIn(false)
              }}
              onShutDown={() => {
                try { window.sessionStorage?.removeItem('desk-session-active') } catch { /* ignore */ }
                sound.setAmbience(false)
                setLoginExitMode('shutdown')
                setLoggedIn(false)
              }}
            />
          </Suspense>
        </DeskBoundary>
      </main>
    )
  }

  function selectLegacyAudioMode(nextMode) {
    try {
      if (nextMode === 'off') window.sessionStorage?.setItem('desk-ambience-off', '1')
      else window.sessionStorage?.removeItem('desk-ambience-off')
    } catch { /* ignore */ }
    sound.unlock?.()
    if (nextMode !== 'off' && audioMuted) sound.setMuted?.(false)
    sound.setAmbienceMode?.(nextMode)
    if (nextMode === 'office') sound.triggerOfficeCue?.('typing')
    if (nextMode === 'rain') {
      sound.setEnvironment?.({ weather: resolvedWeather === 'clear' ? 'rain' : resolvedWeather })
    }
  }

  return (
    <div
      className={`site-shell is-period-${resolvedPeriod} is-weather-${resolvedWeather}`}
      id="top"
      data-time-period={resolvedPeriod}
      data-weather={resolvedWeather}
      data-clean-mode={cleanMode}
    >
      <div className="scroll-progress" aria-hidden="true" />
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="evm-strip" aria-hidden="true">
        <span className="evm-star">★</span>
        <span>EVM-1989</span>
        <span>TERMINAL 04</span>
        <span className="evm-strip-ok">SYSTEM OK</span>
        <span className="evm-strip-date">DEC 1989</span>
      </div>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Shubhankar Thapliyal, home">
          <span className="brand-mark">ST</span><span className="brand-name">SHUBHANKAR<br />THAPLIYAL</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ label, id }) => (
            <a key={id} href={`#${id}`} aria-current={activeSection === id ? 'location' : undefined}>{label}</a>
          ))}
        </nav>
        <div className="header-tools">
          <button
            className="cmd-trigger clean-mode-toggle"
            type="button"
            aria-pressed={cleanMode}
            aria-label="Toggle clean mode"
            onClick={() => setCleanMode((current) => !current)}
          >
            {cleanMode ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
            <span className="clean-mode-label">Clean mode</span><span className="clean-mode-compact" aria-hidden="true">Clean</span>
          </button>
          <button
            className="cmd-trigger"
            type="button"
            aria-pressed={ambienceMode !== 'off' && !audioMuted}
            aria-label="Toggle legacy office audio"
            onClick={() => selectLegacyAudioMode(ambienceMode !== 'off' && !audioMuted ? 'off' : (resolvedWeather === 'rain' || resolvedWeather === 'storm' ? 'rain' : 'office'))}
          >
            {ambienceMode !== 'off' && !audioMuted ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{ambienceMode === 'off' || audioMuted ? 'Audio Off' : (ambienceMode === 'rain' ? 'Rain Audio' : 'Office Audio')}</span>
          </button>
          {webgl && <button className="cmd-trigger view-switch-btn" type="button" onClick={() => switchView(false)} aria-label="Switch to new 3D desk view">New view →</button>}
          <button className="cmd-trigger quick-jump-trigger" type="button" onClick={() => setPaletteOpen(true)} aria-label="Open quick jump palette">
            <Search size={14} aria-hidden="true" /><span className="quick-jump-label">Quick Jump</span><span className="cmd-kbd">Ctrl+K</span>
          </button>
          <a className="resume-link" href={resumeUrl} download>Resume <Download size={15} /></a>
        </div>
      </header>

      <main id="main" className="desk-layout">
        <div className="desk-content">
        <section className="hero-band" aria-labelledby="hero-title">
          <LegacyAtmosphereBackdrop timePeriod={resolvedPeriod} weather={resolvedWeather} />
          <div className="hero-copy">
            <p className="hero-status"><span className="status-square" aria-hidden="true" />Microsoft Certified Forward Deployed Engineer · Wipro · New Delhi, India</p>
            <h1 id="hero-title">Shubhankar Thapliyal</h1>
            <p className="hero-summary">Technical Lead and Azure DevOps specialist with 8+ years shipping cloud and Agentic AI platforms across Azure and AWS, built to stay dependable in production.</p>
            <p className="hero-availability">{about.availability}</p>
            <div className="hero-actions">
              {webgl && <button className="button button-dark" type="button" onClick={() => switchView(false)}>Open new 3D desk →</button>}
              <a className={webgl ? 'button button-secondary' : 'button button-dark'} href="#work">See my work</a>
              <button className="button button-secondary" type="button" onClick={() => setResumeOpen(true)}>Interactive CV</button>
              <a className="button button-secondary" href={`mailto:${profile.email}`}>{webgl ? 'Contact me' : "Let's talk"}</a>
              <a className="button button-secondary" href="?mode=quick">Quick view</a>
            </div>
            {spotlight && (
              <div className="spotlight-bar" role="status">
                <div>
                  <strong>{spotlight.headline}</strong>
                  <p>{spotlight.pitch}</p>
                </div>
                <button
                  type="button"
                  className="workbench-pill"
                  onClick={() => {
                    setSpotlight(null)
                    applyProjectFilters('', 'All')
                  }}
                >
                  Clear spotlight
                </button>
              </div>
            )}
            <dl className="hero-stats" aria-label="Career highlights">
              <div><dt>Experience</dt><dd>{profile.years_experience ?? 8}+ yrs</dd></div>
              <div><dt>Deployments</dt><dd>{profile.deployment_improvement ?? 35}% faster</dd></div>
              <div><dt>Incidents</dt><dd>{profile.incident_resolution_improvement ?? 25}% faster MTTR</dd></div>
              <div><dt>GenAI Scripting</dt><dd>{profile.genai_scripting_reduction ?? 60}% less scripting</dd></div>
              <div>
                <dt>GitHub Footprint</dt>
                <dd title={`${profile.source_repositories ?? 42} original · ${profile.contributions_last_year ?? 461}+ contribs/yr`}>
                  {profile.public_repositories ?? 55} repos · {profile.contributions_last_year ?? 461}+ contribs
                </dd>
              </div>
              <div><dt>Credentials</dt><dd>{profile.credentials_count ?? 17} verified (FDE + GH-300)</dd></div>
            </dl>
            <section className="atmosphere-studio mac-window" id="studio" data-title="3d-atmosphere-studio.sys" aria-labelledby="studio-heading">
              <div className="studio-head">
                <div>
                  <p className="eyebrow">
                    LIVE IST CLOCK: {istNow.dateLabel} · {istNow.timeShort} IST · {liveEnv.weatherMeta?.temperatureC !== null && liveEnv.weatherMeta?.temperatureC !== undefined
                      ? `${liveEnv.weatherMeta.locationLabel} (${liveEnv.weatherMeta.temperatureC}°C ${liveEnv.weatherMeta.conditionLabel})`
                      : `${(liveEnv.timePeriod || 'day').toUpperCase()} · ${(liveEnv.weather || 'clear').toUpperCase()}`}
                  </p>
                  <h2 id="studio-heading">3D Desk Simulation &amp; Atmosphere Studio</h2>
                </div>
                <a
                  className="button button-dark"
                  href={activePreset.query}
                  onClick={(event) => launchDeskPreset(event, activePreset)}
                >
                  Launch {activePreset.shortLabel} in 3D <ArrowUpRight size={15} />
                </a>
              </div>
              <div className="studio-controls-grid">
                <div className="studio-control-row" role="group" aria-label="Legacy time of day">
                  <span className="studio-control-label">Time</span>
                  {TIME_MODES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={`workbench-pill${(liveEnv.timeMode || 'auto') === id ? ' is-active' : ''}`}
                      aria-pressed={(liveEnv.timeMode || 'auto') === id}
                      onClick={() => {
                        sound.setEnvironment?.({ timeMode: id })
                        showToast(`Shift switched to ${id.toUpperCase()}`)
                      }}
                    >
                      {id === 'auto' ? 'Auto' : id.charAt(0).toUpperCase() + id.slice(1)}
                    </button>
                  ))}
                </div>
                <div className="studio-control-row" role="group" aria-label="Legacy weather">
                  <span className="studio-control-label">Weather</span>
                  {WEATHER_MODES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={`workbench-pill${(liveEnv.weatherMode || 'auto') === id ? ' is-active' : ''}`}
                      aria-pressed={(liveEnv.weatherMode || 'auto') === id}
                      onClick={() => {
                        sound.setEnvironment?.({ weather: id })
                        showToast(`Weather switched to ${id.toUpperCase()}`)
                      }}
                    >
                      {id === 'auto' ? 'Auto' : id.charAt(0).toUpperCase() + id.slice(1)}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="workbench-pill"
                    onClick={() => {
                      sound.useLocalBrowserWeather?.()
                      showToast('Updating live weather from browser location')
                    }}
                  >
                    Use My City GPS
                  </button>
                </div>
                <div className="studio-control-row" role="group" aria-label="Legacy office audio">
                  <span className="studio-control-label">Audio</span>
                  {[
                    { id: 'office', label: '80s Office Loop' },
                    { id: 'rain', label: 'Night Rain' },
                    { id: 'off', label: 'Audio Off' },
                  ].map((modeOpt) => (
                    <button
                      key={modeOpt.id}
                      type="button"
                      className={`workbench-pill${ambienceMode === modeOpt.id && !(audioMuted && modeOpt.id !== 'off') ? ' is-active' : ''}`}
                      aria-pressed={ambienceMode === modeOpt.id && !(audioMuted && modeOpt.id !== 'off')}
                      onClick={() => selectLegacyAudioMode(modeOpt.id)}
                    >
                      {modeOpt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="workbench-pill"
                    aria-pressed={audioMuted}
                    onClick={() => {
                      sound.unlock?.()
                      sound.setMuted?.(!audioMuted)
                    }}
                  >
                    {audioMuted ? 'Unmute' : 'Mute'}
                  </button>
                  <label className="studio-control-row" style={{ gap: '4px', fontSize: '11px' }}>
                    <span>Vol</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={Math.round(ambienceVolume * 100)}
                      aria-label="Legacy audio volume"
                      className="studio-volume-range"
                      onChange={(e) => {
                        sound.unlock?.()
                        sound.setAmbienceVolume?.(Number(e.target.value) / 100)
                      }}
                    />
                  </label>
                  <button type="button" className="workbench-pill" onClick={() => { sound.unlock?.(); sound.triggerOfficeCue?.('bell') }}>
                    Ring Phone
                  </button>
                </div>
              </div>
              <div className="studio-presets" role="group" aria-label="3D simulation atmosphere presets">
                <button
                  type="button"
                  className={`workbench-pill${liveEnv.weatherMode === 'auto' && liveEnv.timeMode === 'auto' ? ' is-active' : ''}`}
                  aria-pressed={liveEnv.weatherMode === 'auto' && liveEnv.timeMode === 'auto'}
                  onClick={() => {
                    sound.setEnvironment?.({ timeMode: 'auto', weather: 'auto' })
                    showToast('Synced docked 3D desk & backdrop to live real-time weather & clock')
                  }}
                >
                  Live Weather (Auto)
                </button>
                {DESK_ATMOSPHERE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`workbench-pill${activePreset.id === preset.id ? ' is-active' : ''}`}
                    aria-pressed={activePreset.id === preset.id}
                    onClick={() => {
                      setSelectedPresetId(preset.id)
                      sound.setEnvironment?.({ timeMode: preset.time, weather: preset.weather })
                    }}
                  >
                    {preset.title} ({preset.shortLabel})
                  </button>
                ))}
              </div>
              <dl className="studio-telemetry" aria-live="polite" aria-label="Selected 3D simulation state preview">
                <div><dt>Active Shift &amp; Crew</dt><dd>{envProfile.crowd.shiftLabel} · Mixed-Gender Office Floor</dd></div>
                <div><dt>Live Weather &amp; Temp</dt><dd>{resolvedWeather.toUpperCase()}{liveEnv.weatherMeta?.temperatureC !== null && liveEnv.weatherMeta?.temperatureC !== undefined ? ` · ${liveEnv.weatherMeta.temperatureC}°C (${liveEnv.weatherMeta.conditionLabel})` : ''}</dd></div>
                <div><dt>Legacy &amp; 3D Audio</dt><dd>{audioMuted ? 'Muted' : ambienceMode === 'off' ? 'Audio Off (Click 80s Office Loop above)' : `${ambienceMode === 'rain' ? 'Night Rain CC0' : '80s Office CC0'} · ${Math.round(ambienceVolume * 100)}%`}</dd></div>
                <div><dt>Backdrop &amp; Lighting</dt><dd>{resolvedPeriod.toUpperCase()} Sky · {activePreset.mainframe}</dd></div>
              </dl>
              <div className="studio-links" aria-label="Direct 3D scene deep links">
                <span>1-Click 3D Links:</span>
                <button type="button" className="studio-link-pill" onClick={async () => {
                  const result = await copySceneLink({ classic: false })
                  showToast(result.ok ? 'Scene link copied' : 'Could not copy the scene link')
                }}>
                  Copy scene link
                </button>
                {DESK_ATMOSPHERE_PRESETS.map((preset) => (
                  <a
                    key={preset.id}
                    className="studio-link-pill"
                    href={preset.query}
                    onClick={(event) => launchDeskPreset(event, preset)}
                  >
                    {preset.shortLabel} ↗
                  </a>
                ))}
              </div>
              <p className="studio-shortcuts">Shortcuts: <kbd>T</kbd> time · <kbd>W</kbd> weather · <kbd>M</kbd> mute · <kbd>C</kbd> copy link{webgl ? <> · <kbd>V</kbd> 3D view</> : null}</p>
            </section>
            <a className="scroll-cue" href="#work"><ArrowDown size={16} aria-hidden="true" /> Scroll to see the work</a>
          </div>
        </section>

        <section className="work-section section-wrap" id="work" aria-labelledby="work-title">
          <div className="section-heading">
            <div><p className="eyebrow">SECTION 01 / WORK</p><h2 id="work-title">Selected work</h2></div>
            <p className="section-aside">Platforms, automation and delivery tooling. Search the list or narrow it by discipline; every repository link works without the interactive app.</p>
          </div>
          <div className="proof-strip" aria-label="Selected work proof points">
            <span className="proof-label">Proof</span>
            {proofPoints.map((point) => (
              <a
                key={point.caseStudyId}
                href="#case-studies"
                aria-label={`${point.metric}: view ${point.label} case study`}
                onClick={() => setActiveCaseId(point.caseStudyId)}
              >
                <strong>{point.metric}</strong><span>{point.label}</span><ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ))}
          </div>
          <div className="project-controls">
            <label className="search-control"><Search size={18} aria-hidden="true" /><span className="sr-only">Search projects</span>
              <input type="search" aria-label="Search projects" placeholder="Search projects or tools" value={query} onChange={(event) => applyProjectFilters(event.target.value, category)} />
            </label>
            <div className="category-control" role="group" aria-label="Filter projects by category">
              {categories.map((item) => <button type="button" key={item} aria-pressed={category === item} className={category === item ? 'category-button is-active' : 'category-button'} onClick={() => applyProjectFilters(query, item)}>{item}</button>)}
            </div>
          </div>
          {!projectsLoading && !projectsError && (
            <div className="contact-copy-row" style={{ marginBottom: '14px' }}>
              <p className="workbench-note" style={{ margin: 0 }}>Showing {visibleProjects.length} of {projects.length} featured repositories</p>
              {(query || category !== 'All') && (
                <button type="button" className="workbench-pill" onClick={() => applyProjectFilters('', 'All')}>
                  Reset filter
                </button>
              )}
            </div>
          )}
          <div className="project-grid" id="selected-project-grid" aria-live="polite">
            {projectsLoading && <p className="project-message">Loading selected work...</p>}
            {!projectsLoading && projectsError && <div className="project-message project-error" role="alert"><div><p>{projectsError}</p><a className="text-link" href={staticPortfolioUrl} target="_blank" rel="noreferrer">Static GitHub Pages backup <ArrowUpRight size={15} /></a><a className="text-link" href={profileReadmeUrl} target="_blank" rel="noreferrer">GitHub README backup <ArrowUpRight size={15} /></a></div><button className="text-link" type="button" onClick={() => { setProjectsLoading(true); setReloadKey((key) => key + 1) }}>Try again <ArrowUpRight size={15} /></button></div>}
            {!projectsLoading && !projectsError && projects.length === 0 && <p className="project-message">No projects match that search. Try another term or category.</p>}
            {!projectsLoading && !projectsError && visibleProjects.map((project, index) => (
              <article className={`project-item mac-window project-tone-${index % 4}`} data-title={`${project.slug.toLowerCase()}.repo`} key={project.slug}>
                <button className="project-card" type="button" aria-label={`View details for ${project.title}`} onClick={() => setActiveProject(project.slug)}>
                  <span className="project-topline"><span>{project.category}</span><span className="project-number">{String(index + 1).padStart(2, '0')}</span></span>
                  <span className="project-title"><span>{breakableTitle(project.title)}</span><ChevronRight size={18} /></span>
                  <span className="project-summary">{project.summary}</span><span className="project-stack">{project.stack.slice(0, 3).join(' / ')}</span>
                </button>
                <a className="project-repo" href={project.repo_url} target="_blank" rel="noreferrer" aria-label={`Open ${project.title} repository`}><CodeXml size={16} /> Repository <ArrowUpRight size={14} /></a>
              </article>
            ))}
          </div>
          {!projectsLoading && !projectsError && projects.length > 9 && (
            <button
              className="workbench-pill project-list-toggle"
              type="button"
              aria-expanded={showAllProjects}
              aria-controls="selected-project-grid"
              onClick={() => setShowAllProjects((current) => !current)}
            >
              {showAllProjects ? 'Show fewer projects' : `Show all ${projects.length} projects`}
            </button>
          )}
        </section>

        <DeliveryStory />

        <ArchitectureMap
          key={spotlight?.archPillar || 'default'}
          initialPillar={spotlight?.archPillar || null}
          projects={deskProjects.length > 0 ? deskProjects : projects}
          onSelectProject={(slug) => setActiveProject(slug)}
        />

        <RepositoryStats onSummaryChange={handleRepoSummaryChange} />

        <section className="experience-band" id="experience" aria-labelledby="experience-title">
          <div className="section-wrap experience-inner">
            <div className="experience-intro"><p className="eyebrow">SECTION 04 / EXPERIENCE</p><h2 id="experience-title">Built close to<br />the work.</h2>
              <figure className="mac-window about-photo" data-title="shubhankar.pict">
                <img src={`${import.meta.env.BASE_URL}profile-image.jpg`} alt="Portrait of Shubhankar Thapliyal" />
              </figure>
              <p>{about.bio}</p>
              <div className="contact-copy-row">
                <a className="text-link" href={profile.linkedin} target="_blank" rel="noreferrer">Connect on LinkedIn <ArrowUpRight size={16} /></a>
                <button className="workbench-pill" type="button" onClick={() => setResumeOpen(true)}>Preview CV</button>
              </div>
              <div className="mac-window" data-title="credentials-and-education.txt" style={{ '--win-pad': '0.85rem', paddingInline: '1rem', paddingBottom: '0.85rem', marginTop: '1rem', fontSize: '0.88rem', lineHeight: 1.5 }}>
                <p style={{ margin: '0 0 0.6rem' }}>
                  <strong>Internship:</strong> {internship.title} ({internship.duration}){internship.location ? ` — ${internship.location}` : ''}. {internship.summary}
                </p>
                <p style={{ margin: '0 0 0.25rem' }}><strong>Education:</strong></p>
                <ul style={{ margin: '0 0 0.6rem', paddingLeft: '1.1rem', display: 'grid', gap: '0.2rem' }}>
                  {education.map((edu) => (
                    <li key={`${edu.degree}-${edu.year}`}>{edu.degree}, {edu.school} <span style={{ opacity: 0.75 }}>({edu.year} · {edu.score})</span></li>
                  ))}
                </ul>
                <p style={{ margin: 0 }}>
                  <strong>Languages:</strong> {about.languages.join(', ')}<br />
                  <strong>Hobbies:</strong> {about.hobbies.join(', ')}
                </p>
              </div>
            </div>
            <ol className="career-list mac-window" data-title="experience.log" aria-label="Experience, newest first">
              {career.map((item, idx) => (
                <li key={item.year}>
                  <span className="career-date">{item.period || item.year}</span>
                  <div>
                    <h3>{item.role} · {item.org}</h3>
                    <p>{item.detail}</p>
                    {item.metrics?.length > 0 && (
                      <div className="career-metrics">
                        {item.metrics.map((metric) => <span key={metric}>{metric}</span>)}
                      </div>
                    )}
                  </div>
                  <span className="career-arrow">{String(idx + 1).padStart(2, '0')}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="section-wrap case-studies-wrap" id="case-studies">
            <div className="case-studies-panel mac-window" data-title="enterprise-case-studies.log">
              <div className="case-studies-head">
                <div>
                  <p className="eyebrow">ENTERPRISE DELIVERY · FIELD CASE STUDIES</p>
                  <h3>Production Architecture &amp; Forward Deployed Outcomes</h3>
                </div>
                <div className="case-tabs" role="group" aria-label="Enterprise case studies">
                  {enterpriseCaseStudies.map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      className={`workbench-pill${activeCase.id === cs.id ? ' is-active' : ''}`}
                      aria-pressed={activeCase.id === cs.id}
                      onClick={() => setActiveCaseId(cs.id)}
                    >
                      {cs.tabLabel}
                    </button>
                  ))}
                </div>
              </div>
              <div className="case-study-body" role="region" aria-label={activeCase.title} aria-live="polite">
                <span className="arch-badge">{activeCase.duration}</span>
                <h4>{activeCase.title}</h4>
                <p>{activeCase.summary}</p>
                <div className="case-study-footer">
                  <div className="case-study-metrics">
                    {activeCase.metrics.map((metric) => (
                      <span key={metric} className="case-metric-pill">{metric}</span>
                    ))}
                  </div>
                  {activeCase.repos?.length > 0 && (
                    <div className="case-study-repos">
                      {activeCase.repos.map((slug) => (
                        <button
                          key={slug}
                          type="button"
                          className="workbench-pill"
                          onClick={() => setActiveProject(slug)}
                        >
                          Inspect {slug} ↗
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <CredentialsAndLab
          profile={profile}
          onNotify={showToast}
          onOpenProject={(slug) => setActiveProject(slug)}
          onSelectSkill={(skill) => {
            applyProjectFilters(skill, 'All')
            showToast(`Filtered selected work by ${skill}`)
            document.getElementById('work')?.scrollIntoView?.({ behavior: 'smooth' })
          }}
        />

        <SpotifyPlayer />

        <section className="contact-section section-wrap" id="contact" aria-labelledby="contact-title">
          <div className="contact-copy"><p className="eyebrow">SECTION 07 / CONTACT</p><h2 id="contact-title">Let's make it<br /><span>work better.</span></h2>
            <p>For platform engineering, cloud delivery, automation, or a conversation about the work.</p>
            <div className="contact-copy-row">
              <a className="contact-email" href={`mailto:${profile.email}`}><Mail size={18} /> {profile.email}</a>
              <button className="workbench-pill" type="button" onClick={() => copyToClipboard(profile.email, 'Email')}>
                <Copy size={13} /> Copy email
              </button>
            </div>
            <div className="social-links"><a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub"><CodeXml size={19} /></a><a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><BriefcaseBusiness size={19} /></a></div>
          </div>
          {canSubmitContact ? <form className="contact-form mac-window" data-title="message.txt" onSubmit={handleContactSubmit}>
            <div className="form-row"><label>Name<input name="name" autoComplete="name" maxLength="100" required /></label><label>Email<input name="email" type="email" autoComplete="email" maxLength="254" required /></label></div>
            <label>Subject <span className="optional-label">OPTIONAL</span><input name="subject" maxLength="150" /></label>
            <label>What are you working on?<textarea name="message" rows="4" minLength="20" maxLength="5000" required /></label>
            {contactError && (
              <div className="contact-error">
                <p className="form-error" role="alert">{contactError}</p>
                {contactMailto && <a className="button button-secondary" href={contactMailto}>Open prefilled email <ArrowUpRight size={15} /></a>}
                <a className="text-link" href={staticPortfolioUrl} target="_blank" rel="noreferrer">Open static GitHub Pages backup <ArrowUpRight size={15} /></a>
                <a className="text-link" href={profileReadmeUrl} target="_blank" rel="noreferrer">Open profile README backup <ArrowUpRight size={15} /></a>
              </div>
            )}
            {contactStatus === 'sent' && <p className="form-success" role="status"><Check size={17} /> Message received. I'll be in touch.</p>}
            <button className="button button-dark form-submit" type="submit" disabled={contactStatus === 'submitting'}>{contactStatus === 'submitting' ? 'Sending...' : 'Send message'} <ArrowUpRight size={17} /></button>
          </form> : <div className="contact-form contact-static mac-window" data-title="message.txt"><p>Email and LinkedIn remain direct.</p><a className="button button-dark form-submit" href={`mailto:${profile.email}`}>Email me <ArrowUpRight size={17} /></a></div>}
        </section>

        <GuestbookSection />

        <section className="closer-section section-wrap" aria-labelledby="closer-title">
          <h2 id="closer-title">Every prop on this desk works.</h2>
          <p>{webgl ? 'Fly to the Mac, pick a floppy, put a cartridge in and play. Try the Terminal too, with something you would never run in production.' : <>Go on, open the Terminal on the Mac. Try <code>help</code>, or something you would never run in production.</>}</p>
          <button
            className="button button-dark"
            type="button"
            onClick={() => {
              if (webgl) { switchView(false); return }
              setTerminalOpen(true)
              if (window.matchMedia?.('(max-width: 1100px)').matches) document.getElementById('desk')?.scrollIntoView?.({ behavior: 'smooth' })
            }}
          >
            {webgl ? 'Open new 3D desk' : 'Open MacTerminal'} <ArrowUpRight size={17} />
          </button>
          <ul className="built-with" aria-label="Built with">
            {['React 19', 'Vite', 'three.js', 'React Three Fiber', 'Django REST', 'Netlify Functions', 'GitHub API', 'Open-Meteo Weather', 'CC0 Office Audio', 'IBM ES-1840 (10 Drills)', '12-Capital CRT', 'IST Clock & Calendar', 'Spotify Web API', 'Vitest'].map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
        </div>

        {webgl && wideDesk ? (
          <aside className={`desk-3d${exploring ? ' is-exploring' : ''}`} id="desk" aria-label="Interactive desk">
            <DeskBoundary>
              <Suspense fallback={<DeskLoader />}>
                <DeskStage
                  mode={exploring ? 'explore' : 'site'}
                  beat={activeSection}
                  projects={deskProjects}
                  profile={profile}
                  resumeUrl={resumeUrl}
                  onEnterExplore={() => setExploring(true)}
                  onExitExplore={() => setExploring(false)}
                />
              </Suspense>
            </DeskBoundary>
          </aside>
        ) : (
          <Suspense fallback={<DeskLoader />}>
            <LegacyDeskScene
              active={activeSection}
              projects={projects}
              profile={profile}
              resumeUrl={resumeUrl}
              env={liveEnv}
              onOpenProject={(slug) => setActiveProject(slug)}
              terminalOpen={terminalOpen}
              onTerminalChange={setTerminalOpen}
            />
          </Suspense>
        )}
        {webgl && !wideDesk && exploring && (
          <div className="desk-3d is-exploring" aria-label="Interactive desk">
            <DeskBoundary>
              <Suspense fallback={<DeskLoader />}>
                <DeskStage mode="explore" beat="home" projects={deskProjects} profile={profile} resumeUrl={resumeUrl} onExitExplore={() => setExploring(false)} />
              </Suspense>
            </DeskBoundary>
          </div>
        )}
      </main>

      <footer className="site-footer">
        <a className="brand" href="#top"><span className="brand-mark">ST</span><span className="brand-name">SHUBHANKAR<br />THAPLIYAL</span></a>
        <p>Cloud platforms, built to hold up.</p>
        <p className="evm-footer-meta" aria-hidden="true">EVM-1989 · TERMINAL 04 · ★ END OF TRANSMISSION</p>
        <div className="footer-links">
          <button
            type="button"
            className="status-pill"
            aria-label="Live platform deployment status"
            onClick={() => setMetaOpsOpen(true)}
          >
            <i aria-hidden="true" />{platformStatus.status} · {platformStatus.sha}
          </button>
          {webgl && <button className="back-top footer-view-switch" type="button" onClick={() => switchView(false)}>New view <ArrowUpRight size={15} /></button>}
          <a className="back-top" href={staticPortfolioUrl} target="_blank" rel="noreferrer">Static site backup <ArrowUpRight size={15} /></a>
          <a className="back-top" href={profileReadmeUrl} target="_blank" rel="noreferrer">README backup <ArrowUpRight size={15} /></a>
          <a className="back-top" href="#top">Back to top <ArrowUpRight size={15} /></a>
        </div>
      </footer>
      {activeProject && (
        <ProjectDialog
          key={activeProject}
          slug={activeProject}
          onClose={() => setActiveProject(null)}
          onCopyClone={(cmd) => copyToClipboard(cmd, 'Clone command')}
        />
      )}
      {resumeOpen && (
        <ResumeDialog
          profile={profile}
          resumeUrl={resumeUrl}
          onClose={() => setResumeOpen(false)}
          onCopyEmail={(addr) => copyToClipboard(addr, 'Email')}
          onOpenProject={(slug) => setActiveProject(slug)}
          onNotify={showToast}
        />
      )}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        projects={projects}
        onOpenProject={(slug) => setActiveProject(slug)}
        onCopyEmail={() => copyToClipboard(profile.email, 'Email')}
        onOpenNewView={webgl ? () => switchView(false) : undefined}
        onLaunchDeskPreset={(preset) => launchDeskPreset(null, preset)}
        onOpenMetaOps={() => setMetaOpsOpen(true)}
        onSelectSpotlight={(key) => {
          const picked = ROLE_SPOTLIGHTS[key] || null
          setSpotlight(picked)
          if (picked) {
            applyProjectFilters(picked.searchQuery, 'All')
            document.getElementById('work')?.scrollIntoView?.({ behavior: 'smooth' })
          }
        }}
        onPreviewResume={() => setResumeOpen(true)}
        resumeUrl={resumeUrl}
      />
      <MetaOpsDrawer open={metaOpsOpen} onClose={() => setMetaOpsOpen(false)} />
      <div aria-live="polite">{toastMessage && <div className="copy-toast">{toastMessage}</div>}</div>
    </div>
  )
}
