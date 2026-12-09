import { useEffect, useRef, useState } from 'react'
import { addGuestbookEntry, getGuestbook, getWorkflowHealth } from '../api'
import { buildArchitectureGraph } from '../data/concierge'
import { getRuntimeSnapshot, PLATFORM_PIPELINES, TERRAFORM_RESOURCES } from '../data/telemetry'
import { getIncidentActionOutput, getIncidentScenario, INCIDENT_SCENARIOS } from './incidents'
import { DESK_SECRETS, getEnvironmentProfile, TIME_MODES, WEATHER_MODES } from './secrets'
import { sound } from './sound'

const PAINT_PALETTE = ['#111111', '#ffffff', '#1d9b93', '#e2632b', '#ffd500', '#3b82f6', '#c8402f', '#5fb8b8']

export function PaintApp() {
  const [pixels, setPixels] = useState(() => Array(256).fill('#ffffff'))
  const [brush, setBrush] = useState('#111111')
  const [drawing, setDrawing] = useState(false)
  const [notice, setNotice] = useState('Click or drag to sketch 16Ã—16 icons.')

  const paintCell = (index) => {
    setPixels((prev) => {
      if (prev[index] === brush) return prev
      const next = [...prev]
      next[index] = brush
      return next
    })
  }

  const handleExport = () => {
    if (typeof document === 'undefined') return
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      pixels.forEach((color, idx) => {
        const x = (idx % 16) * 8
        const y = Math.floor(idx / 16) * 8
        ctx.fillStyle = color
        ctx.fillRect(x, y, 8, 8)
      })
      const link = document.createElement('a')
      link.download = 'pixel-sketch.png'
      link.href = canvas.toDataURL('image/png')
      link.click?.()
    }
    sound.blip(720)
    setNotice('Exported 128Ã—128 PNG sketch.')
  }

  return (
    <div className="s7-paint">
      <div className="s7-paint-bar">
        <div className="s7-swatches" role="group" aria-label="Pixel Paint colors">
          {PAINT_PALETTE.map((color) => (
            <button
              key={color}
              type="button"
              className={`s7-swatch ${brush === color ? 'is-on' : ''}`}
              style={{ background: color }}
              aria-label={`Color ${color}`}
              aria-pressed={brush === color}
              onClick={() => setBrush(color)}
            />
          ))}
        </div>
        <div className="s7-paint-actions">
          <button type="button" className="s7-btn" onClick={() => setPixels(Array(256).fill('#ffffff'))}>Clear</button>
          <button type="button" className="s7-btn" onClick={handleExport}>Export PNG</button>
        </div>
      </div>

      <div
        className="s7-canvas-grid"
        role="grid"
        aria-label="16 by 16 pixel canvas"
        onMouseLeave={() => setDrawing(false)}
        onMouseUp={() => setDrawing(false)}
      >
        {pixels.map((color, idx) => (
          <button
            key={idx}
            type="button"
            className="s7-pixel"
            style={{ background: color }}
            aria-label={`Pixel ${idx % 16}, ${Math.floor(idx / 16)}`}
            onMouseDown={() => {
              setDrawing(true)
              paintCell(idx)
            }}
            onMouseEnter={() => {
              if (drawing) paintCell(idx)
            }}
            onClick={() => paintCell(idx)}
          />
        ))}
      </div>
      <div className="s7-mini-note">{notice}</div>
    </div>
  )
}

function computeCalc(a, b, op) {
  if (op === '+') return a + b
  if (op === '-') return a - b
  if (op === '*') return a * b
  if (op === '/') return b === 0 ? 'ERR' : a / b
  return b
}

export function CalculatorApp() {
  const [display, setDisplay] = useState('0')
  const [acc, setAcc] = useState(null)
  const [op, setOp] = useState(null)
  const [fresh, setFresh] = useState(true)

  const pressDigit = (d) => {
    sound.blip(580)
    if (display === 'ERR') {
      setDisplay(d === '.' ? '0.' : d)
      setAcc(null)
      setOp(null)
      setFresh(false)
      return
    }
    if (fresh) {
      setDisplay(d === '.' ? '0.' : d)
      setFresh(false)
      return
    }
    if (d === '.' && display.includes('.')) return
    setDisplay((prev) => (prev === '0' && d !== '.' ? d : `${prev}${d}`.slice(0, 12)))
  }

  const pressOp = (nextOp) => {
    sound.blip(460)
    const num = Number(display)
    if (Number.isNaN(num)) {
      setDisplay('ERR')
      return
    }
    if (acc !== null && op && !fresh) {
      const result = computeCalc(acc, num, op)
      if (result === 'ERR') {
        setDisplay('ERR')
        setAcc(null)
        setOp(null)
        setFresh(true)
        return
      }
      const rounded = String(Number(result.toFixed(8)))
      setDisplay(rounded)
      setAcc(Number(rounded))
    } else {
      setAcc(num)
    }
    setOp(nextOp)
    setFresh(true)
  }

  const pressEquals = () => {
    if (acc === null || !op) return
    sound.blip(680)
    const result = computeCalc(acc, Number(display), op)
    if (result === 'ERR') {
      setDisplay('ERR')
    } else {
      setDisplay(String(Number(result.toFixed(8))).slice(0, 12))
    }
    setAcc(null)
    setOp(null)
    setFresh(true)
  }

  const clearAll = () => {
    setDisplay('0')
    setAcc(null)
    setOp(null)
    setFresh(true)
  }

  const toggleSign = () => {
    if (display === '0' || display === 'ERR') return
    setDisplay(display.startsWith('-') ? display.slice(1) : `-${display}`)
  }

  const keys = [
    ['C', clearAll], ['Â±', toggleSign], ['/', () => pressOp('/')], ['*', () => pressOp('*')],
    ['7', () => pressDigit('7')], ['8', () => pressDigit('8')], ['9', () => pressDigit('9')], ['-', () => pressOp('-')],
    ['4', () => pressDigit('4')], ['5', () => pressDigit('5')], ['6', () => pressDigit('6')], ['+', () => pressOp('+')],
    ['1', () => pressDigit('1')], ['2', () => pressDigit('2')], ['3', () => pressDigit('3')], ['=', pressEquals],
    ['0', () => pressDigit('0')], ['.', () => pressDigit('.')],
  ]

  return (
    <div className="s7-calc">
      <div className="s7-calc-screen" data-testid="s7-calc-display">{display}</div>
      <div className="s7-calc-grid">
        {keys.map(([label, handler]) => (
          <button
            key={label}
            type="button"
            className={`s7-btn s7-calc-key ${label === '0' ? 'is-wide' : ''} ${label === '=' ? 'is-eq' : ''}`}
            onClick={handler}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

const CLUSTER_PODS = [
  { name: 'aks-ingress-ctrl', cpu: 28, mem: '192Mi', role: 'AZ-EastUS' },
  { name: 'langgraph-eval-wkr', cpu: 46, mem: '420Mi', role: 'AI-Agent' },
  { name: 'fastmcp-trace-hub', cpu: 19, mem: '148Mi', role: 'MCP-Stdio' },
  { name: 'guestbook-func-v2', cpu: 12, mem: '96Mi', role: 'Serverless' },
]

export function ActivityMonitorApp({ secrets = [], incident, onTriggerIncident, onResolveIncident }) {
  const [tick, setTick] = useState(0)
  const [chaos, setChaos] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setTick((t) => (t + 1) % 100), 1600)
    return () => window.clearInterval(timer)
  }, [])

  const unlockedSet = new Set(secrets)
  const elevated = chaos || Boolean(incident?.active)

  return (
    <div className="s7-monitor">
      <div className="s7-monitor-head">
        <span><b>Cluster:</b> prod-aks {incident?.active ? '(DEGRADED)' : '(HEALTHY)'}</span>
        <div className="s7-paint-actions">
          <button type="button" className="s7-btn" onClick={() => setChaos((c) => !c)}>
            {chaos ? 'Recover Pods' : 'Simulate Load'}
          </button>
          <button
            type="button"
            className="s7-btn"
            onClick={() => (incident?.active ? onResolveIncident?.() : onTriggerIncident?.())}
          >
            {incident?.active ? 'Clear Pager' : '3AM Drill'}
          </button>
        </div>
      </div>
      {incident?.active && (
        <div className="s7-error" role="status">
          Active Alert: Line 1 Pager triggered â€” inspect in MacTerminal!
        </div>
      )}
      <ul className="s7-monitor-list">
        {CLUSTER_PODS.map((pod, idx) => {
          const jitter = ((tick + idx * 7) % 9) - 4
          const cpu = Math.min(96, Math.max(8, pod.cpu + (elevated ? 34 : 0) + jitter))
          return (
            <li key={pod.name} className="s7-pod-row">
              <div className="s7-pod-meta">
                <code>{pod.name}</code>
                <span>{cpu}% Â· {pod.mem}</span>
              </div>
              <div className="s7-meter"><i style={{ width: `${cpu}%` }} /></div>
            </li>
          )
        })}
      </ul>

      <div className="s7-secrets-box">
        <div className="s7-secrets-title">
          Desk Secrets Discovered: {unlockedSet.size} / {DESK_SECRETS.length}
        </div>
        <ul className="s7-secrets-list">
          {DESK_SECRETS.map((item) => {
            const done = unlockedSet.has(item.id)
            return (
              <li key={item.id} className={done ? 'is-done' : ''}>
                <span>{done ? '[âœ“]' : '[ ]'} <b>{item.label}</b></span>
                <small>{done ? 'Unlocked!' : item.hint}</small>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

export function ArchitectureApp({ projects = [], onOpenProject }) {
  const graph = buildArchitectureGraph(projects)
  const [selectedId, setSelectedId] = useState(graph[0]?.id || 'cloud-devops')
  const activeNode = graph.find((node) => node.id === selectedId) || graph[0]
  const totalRepos = graph.reduce((sum, node) => sum + node.repos.length, 0)

  return (
    <div className="s7-arch">
      <div className="s7-mini-note">
        <b>README Ecosystem Map ({totalRepos} repos):</b> Same 5 pillars &amp; repos as Legacy &amp; README Mermaid graph.
      </div>
      <div className="s7-arch-tabs" role="tablist" aria-label="Architecture pillars">
        {graph.map((node) => (
          <button
            key={node.id}
            type="button"
            role="tab"
            aria-selected={activeNode?.id === node.id}
            className={`s7-btn ${activeNode?.id === node.id ? 'is-active' : ''}`}
            onClick={() => setSelectedId(node.id)}
          >
            {node.label} ({node.repos.length})
          </button>
        ))}
      </div>
      {activeNode && (
        <div className="s7-arch-body">
          <div className="s7-mini-note"><b>[{activeNode.readmeGroup}] {activeNode.label}:</b> {activeNode.tagline}</div>
          <ul className="s7-list">
            {activeNode.repos.map((repo) => (
              <li key={repo.slug}>
                <button type="button" onClick={() => onOpenProject?.(repo.slug)}>
                  <b className="s7-arch-title">{repo.title}</b>
                  <span className="s7-arch-meta">{repo.category} Â· {(repo.stack || []).slice(0, 2).join(', ')}</span>
                </button>
              </li>
            ))}
            {activeNode.repos.length === 0 && <li className="s7-empty">No repositories mapped yet.</li>}
          </ul>
        </div>
      )}
    </div>
  )
}

export function GuestbookApp() {
  const [entries, setEntries] = useState([])
  const [author, setAuthor] = useState('')
  const [badge, setBadge] = useState('ENGINEER')
  const [note, setNote] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getGuestbook?.({ signal: controller.signal })
      ?.then((list) => setEntries(Array.isArray(list) ? list : []))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('Signing...')
    try {
      const next = await addGuestbookEntry?.({ author, badge, note })
      if (Array.isArray(next)) setEntries(next)
      setNote('')
      sound.blip(640)
      setStatus('Signed the desk guestbook!')
    } catch (err) {
      setStatus(err?.message || 'Check name (1-40) and note (4-180).')
    }
  }

  return (
    <div className="s7-guestbook">
      <form className="s7-gb-form" onSubmit={handleSubmit}>
        <div className="s7-gb-inputs">
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name"
            maxLength={40}
            aria-label="Guestbook name"
          />
          <select value={badge} onChange={(e) => setBadge(e.target.value)} aria-label="Role badge">
            <option value="ENGINEER">ENGINEER</option>
            <option value="RECRUITER">RECRUITER</option>
            <option value="BUILDER">BUILDER</option>
            <option value="VISITOR">VISITOR</option>
          </select>
        </div>
        <div className="s7-gb-inputs">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Leave a note on the Mac guestbook..."
            maxLength={180}
            aria-label="Guestbook note"
          />
          <button type="submit" className="s7-btn">Sign</button>
        </div>
        {status && <div className="s7-mini-note" role="status">{status}</div>}
      </form>
      <ul className="s7-gb-list">
        {entries.map((entry) => (
          <li key={entry.id}>
            <div className="s7-gb-meta"><b>{entry.author}</b> <span>[{entry.badge}]</span></div>
            <p>{entry.note}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TelemetryApp() {
  const [runs, setRuns] = useState([])
  const runtime = getRuntimeSnapshot()

  useEffect(() => {
    const controller = new AbortController()
    getWorkflowHealth?.({ signal: controller.signal })
      ?.then((list) => {
        if (Array.isArray(list)) setRuns(list)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  return (
    <div className="s7-monitor">
      <div className="s7-mini-note">
        <b>Runtime:</b> {runtime.viewport} Â· WebGL: {runtime.webglRenderer}
      </div>
      <div className="s7-secrets-box">
        <div className="s7-secrets-title">Terraform Infrastructure (infra/main.tf)</div>
        <ul className="s7-secrets-list">
          {TERRAFORM_RESOURCES.map((res) => (
            <li key={`${res.type}.${res.name}`}>
              <code>{res.type}</code>
              <small>{res.name}</small>
            </li>
          ))}
        </ul>
      </div>
      <ul className="s7-list">
        {(runs.length > 0 ? runs : PLATFORM_PIPELINES).map((item) => (
          <li key={item.id}>
            <b>{item.name || item.label}</b>
            <span>{item.conclusion || item.status || 'ready'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MainframeApp({ incident, onTriggerIncident, onResolveIncident, onOpenTerminal }) {
  const [selectedId, setSelectedId] = useState(() => incident?.scenarioId || INCIDENT_SCENARIOS[0].id)
  const [solvedIds, setSolvedIds] = useState([])
  const [log, setLog] = useState(() => [
    `MAINFRAME ES-1840 OPERATOR CONSOLE READY (${INCIDENT_SCENARIOS.length} LIVE SCENARIOS).`,
    'Select any production incident below, inspect diagnostics, and apply mitigation.',
  ])

  const scenario = getIncidentScenario(selectedId)
  const logRef = useRef(null)
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [log])
  const isCurrentActive = Boolean(incident?.active) && incident?.scenarioId === scenario.id
  const isSolvedHere = solvedIds.includes(scenario.id)

  const runOp = (opName) => {
    sound.blip(opName === 'resolve' ? 880 : 620)
    const out = getIncidentActionOutput(opName, scenario.id)
    if (!out) return
    setLog((prev) => [...prev, `> ${opName.toUpperCase()} [${scenario.shortLabel}]`, ...out.lines].slice(-90))
    if (out.resolved) {
      setSolvedIds((prev) => (prev.includes(scenario.id) ? prev : [...prev, scenario.id]))
      onResolveIncident?.()
    }
  }

  return (
    <div className="s7-mainframe">
      <div className="s7-mini-note">
        <b>Live Incident Drills:</b> {solvedIds.length}/{INCIDENT_SCENARIOS.length} scenarios resolved this session
      </div>
      <div className="s7-arch-tabs" role="group" aria-label="Livesite incident scenarios">
        {INCIDENT_SCENARIOS.map((item) => {
          const solved = solvedIds.includes(item.id)
          return (
            <button
              key={item.id}
              type="button"
              className={`s7-btn ${selectedId === item.id ? 'is-active' : ''}`}
              aria-pressed={selectedId === item.id}
              onClick={() => {
                sound.click()
                setSelectedId(item.id)
                setLog((prev) => [...prev, `Loaded scenario: ${item.title}`].slice(-90))
              }}
            >
              {solved ? 'âœ“ ' : ''}[{item.severity}] {item.shortLabel}
            </button>
          )
        })}
      </div>

      <div className={`s7-mf-status ${isCurrentActive ? 'is-crit' : ''}`}>
        <div>
          <strong>{scenario.title}</strong>
          <div className="s7-mini-note">{scenario.service} Â· {scenario.symptom}</div>
        </div>
        <div className="s7-paint-actions">
          {!isCurrentActive ? (
            <button
              type="button"
              className="s7-btn"
              onClick={() => {
                onTriggerIncident?.(scenario.id)
                setLog((prev) => [...prev, `ALERT INJECTED: ${scenario.title}`, scenario.hint].slice(-90))
              }}
            >
              Inject Outage
            </button>
          ) : (
            <span className="s7-mf-badge">LIVE ALERT</span>
          )}
          <button type="button" className="s7-btn" onClick={onOpenTerminal}>MacTerminal â†’</button>
        </div>
      </div>

      <div className="s7-mf-actions" role="group" aria-label="Incident operator actions">
        <button type="button" className="s7-btn" onClick={() => runOp('inspect')}>Inspect Logs</button>
        <button type="button" className="s7-btn" onClick={() => runOp('metrics')}>Check Telemetry</button>
        <button type="button" className="s7-btn" onClick={() => runOp('drain')}>Drain / Failover</button>
        <button type="button" className="s7-btn is-active" onClick={() => runOp('resolve')}>
          {isSolvedHere ? 'Re-Verify Patch' : 'Resolve / Rollback'}
        </button>
      </div>
      <div className="s7-mf-actions" role="group" aria-label="Learn about this incident">
        <button type="button" className="s7-btn" onClick={() => runOp('explain')}>Explain: Why?</button>
        <button type="button" className="s7-btn" onClick={() => runOp('runbook')}>Runbook Steps</button>
        <button type="button" className="s7-btn" onClick={() => runOp('postmortem')}>Post-mortem</button>
      </div>

      <pre className="s7-mf-log" aria-live="polite" ref={logRef} tabIndex={0}>
        <code>{log.join('\n')}</code>
      </pre>
    </div>
  )
}

export function AudioMixerApp() {
  const [mode, setMode] = useState(() => sound.getAmbienceMode?.() || 'off')
  const [layers, setLayers] = useState(() => sound.getAmbienceLayers?.() || { hvac: true, mainframe: true, keyboards: true, printer: true })
  const [volume, setVolume] = useState(() => sound.getAmbienceVolume?.() ?? 0.78)
  const [audioState, setAudioState] = useState(() => sound.getAudioState?.() || 'idle')
  const [env, setEnv] = useState(() => sound.getEnvironment?.() || { timeMode: 'auto', timePeriod: 'day', weatherMode: 'auto', weather: 'clear', weatherMeta: {} })

  useEffect(() => sound.subscribeAmbience(() => {
    setMode(sound.getAmbienceMode?.() || 'off')
    setAudioState(sound.getAudioState?.() || 'idle')
  }), [])

  useEffect(() => sound.subscribeEnvironment?.((nextEnv) => {
    setEnv(nextEnv)
  }), [])

  const syncMode = (nextMode) => {
    sound.unlock?.()
    try {
      if (nextMode === 'off') window.sessionStorage?.setItem('desk-ambience-off', '1')
      else window.sessionStorage?.removeItem('desk-ambience-off')
    } catch {
      // Ignore restricted sessionStorage
    }
    sound.setAmbienceMode?.(nextMode)
    setMode(sound.getAmbienceMode?.() || nextMode)
    setAudioState(sound.getAudioState?.() || 'running')
  }

  const toggleLayer = (key) => {
    sound.unlock?.()
    const next = !layers[key]
    sound.setAmbienceLayer?.(key, next)
    setLayers(sound.getAmbienceLayers?.() || { ...layers, [key]: next })
  }

  const setTimeMode = (nextTime) => {
    sound.unlock?.()
    const next = sound.setEnvironment?.({ timeMode: nextTime })
    if (next) setEnv(next)
  }

  const setWeather = (nextWeather) => {
    sound.unlock?.()
    const next = sound.setEnvironment?.({ weather: nextWeather })
    if (next) setEnv(next)
  }

  const profile = getEnvironmentProfile(env.timePeriod, env.weather)
  const meta = env.weatherMeta || {}

  return (
    <div className="s7-monitor">
      <div className="s7-mini-note">
        <b>Real Recorded 80s / 90s Cubicle Audio:</b> Authentic looping field recordings of office keyboards, desk phone rings, hardware fan hum &amp; paper printers.
      </div>
      <div className="s7-mf-status" role="status">
        <span><b>Office Audio Engine:</b> {audioState.toUpperCase()}</span>
        {audioState === 'suspended' && (
          <button type="button" className="s7-btn is-active" onClick={() => syncMode(mode === 'off' ? 'office' : mode)}>
            Resume Sound
          </button>
        )}
      </div>
      <div className="s7-arch-tabs" role="group" aria-label="Office sound preset">
        {[
          ['office', '80s Office Loop'],
          ['rain', 'Night Rain'],
          ['off', 'Audio Off'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`s7-btn ${mode === id ? 'is-active' : ''}`}
            aria-pressed={mode === id}
            onClick={() => syncMode(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="s7-secrets-box">
        <div className="s7-secrets-title">
          Shift &amp; Real-Time Weather ({profile.crowd.shiftLabel}
          {meta.temperatureC !== null && meta.temperatureC !== undefined ? ` Â· ${meta.locationLabel} ${meta.temperatureC}Â°C ${meta.conditionLabel}` : ''})
        </div>
        <div className="s7-mf-actions" role="group" aria-label="Shift time selector">
          {TIME_MODES.map((id) => (
            <button
              key={id}
              type="button"
              className={`s7-btn ${env.timeMode === id ? 'is-active' : ''}`}
              aria-pressed={env.timeMode === id}
              onClick={() => setTimeMode(id)}
            >
              {id === 'auto' ? 'Auto' : id.charAt(0).toUpperCase() + id.slice(1)}
            </button>
          ))}
        </div>
        <div className="s7-mf-actions" style={{ marginTop: 4 }} role="group" aria-label="Weather selector">
          {WEATHER_MODES.map((id) => {
            const pressed = (env.weatherMode || 'auto') === id
            return (
              <button
                key={id}
                type="button"
                className={`s7-btn ${pressed ? 'is-active' : ''}`}
                aria-pressed={pressed}
                onClick={() => setWeather(id)}
              >
                {id === 'auto' ? 'Auto' : id.charAt(0).toUpperCase() + id.slice(1)}
              </button>
            )
          })}
          <button type="button" className="s7-btn" onClick={() => { sound.unlock?.(); sound.useLocalBrowserWeather?.() }}>
            Use My GPS
          </button>
        </div>
      </div>

      <div className="s7-secrets-box">
        <div className="s7-secrets-title">Interactive Cubicle Layers</div>
        <div className="s7-mf-actions">
          {[
            ['hvac', 'Office Ambience Loop'],
            ['mainframe', 'Mainframe Fan Hum'],
            ['keyboards', 'Office Floor Typing'],
            ['printer', 'Printer & Paper Feed'],
            ['traffic', 'Street Traffic (outside)'],
            ['birds', 'Morning Birds'],
            ['crickets', 'Night Crickets'],
            ['wind', 'Winter Wind'],
            ['thunder', 'Storm Thunder'],
            ['clock', 'Wall Clock Tick'],
            ['cooler', 'Water Cooler Bubbles'],
            ['murmur', 'NYC Office Murmur'],
            ['siren', 'Distant NYC Sirens'],
            ['elevator', 'Elevator Chime'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`s7-btn ${layers[key] ? 'is-active' : ''}`}
              aria-pressed={Boolean(layers[key])}
              onClick={() => toggleLayer(key)}
            >
              {layers[key] ? 'âœ“ ' : ''}{label}
            </button>
          ))}
        </div>
      </div>

      <label className="s7-gb-inputs" htmlFor="s7-amb-vol">
        <span>Ambience Volume ({Math.round(volume * 100)}%)</span>
        <input
          id="s7-amb-vol"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          onChange={(e) => {
            sound.unlock?.()
            const v = Number(e.target.value)
            setVolume(v)
            sound.setAmbienceVolume?.(v)
          }}
        />
      </label>

      <div className="s7-paint-actions">
        <button type="button" className="s7-btn" onClick={() => { sound.unlock?.(); sound.triggerOfficeCue?.('typing') }}>Test Keyboard Clatter</button>
        <button type="button" className="s7-btn" onClick={() => { sound.unlock?.(); sound.triggerOfficeCue?.('printer') }}>Test Printer Zip</button>
        <button type="button" className="s7-btn" onClick={() => { sound.unlock?.(); sound.triggerOfficeCue?.('bell') }}>Test Desk Phone</button>
      </div>
    </div>
  )
}
