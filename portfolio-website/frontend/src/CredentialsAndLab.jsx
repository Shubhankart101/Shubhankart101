import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ShieldCheck, Terminal, Wrench } from 'lucide-react'
import { certifications, runbooks, skillChips } from './data/portfolioContent.js'
import {
  getIncidentActionOutput,
  getIncidentScenario,
  getNextIncidentScenarioId,
  INCIDENT_SCENARIOS,
  runIncidentCommand,
} from './explore/incidents.js'

const RUNBOOK_TO_INCIDENT = {
  drift: 'tf-drift',
  oom: 'aks-oom',
  rag: 'rag-loop',
}

export default function CredentialsAndLab({ profile = {}, onSelectSkill, onOpenProject, onNotify }) {
  const [activeMode, setActiveMode] = useState('certs')
  const [certFilter, setCertFilter] = useState('all')
  const [activeRunbook, setActiveRunbook] = useState('drift')
  const [scenarioId, setScenarioId] = useState('tf-drift')
  const [copiedCmd, setCopiedCmd] = useState('')
  const [drillStage, setDrillStage] = useState('idle')
  const [drillCmd, setDrillCmd] = useState('')
  const [cmdOutput, setCmdOutput] = useState([])
  const [solvedIds, setSolvedIds] = useState([])
  const copyTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const credsCount = Number(profile?.credentials_count) || certifications.length
  const visibleCerts = certFilter === 'all'
    ? certifications
    : certifications.filter((item) => item.cat === certFilter)

  const selectedRunbook = runbooks.find((item) => item.id === activeRunbook) || runbooks[0]
  const activeScenario = getIncidentScenario(scenarioId)

  async function handleCopyCommand(cmd) {
    try {
      await navigator.clipboard?.writeText(cmd)
    } catch {
      // Fallback gracefully when clipboard API is restricted
    }
    window.clearTimeout(copyTimerRef.current)
    setCopiedCmd(cmd)
    onNotify?.('Command copied to clipboard')
    copyTimerRef.current = window.setTimeout(() => setCopiedCmd(''), 2000)
  }

  function markSolved(id) {
    setSolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  function handleRunCmd(e) {
    e.preventDefault()
    const raw = drillCmd.trim()
    if (!raw) return
    const res = runIncidentCommand(raw, activeScenario.id)
    if (res) {
      setCmdOutput(res.lines)
      if (res.resolved) {
        setDrillStage('resolved')
        markSolved(activeScenario.id)
      } else {
        setDrillStage('diagnosed')
      }
    } else {
      setCmdOutput([
        `Unknown triage verb "${raw}". Try: inspect | metrics | drain | explain | runbook | postmortem | resolve`,
      ])
    }
    setDrillCmd('')
  }

  return (
    <section className="credentials-section section-wrap" id="credentials" aria-labelledby="credentials-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">SECTION 05 / CREDENTIALS</p>
          <h2 id="credentials-title">Verified stack &amp; ops lab<span className="accent-period">.</span></h2>
        </div>
        <p className="section-aside">
          Browse verified 2028 credentials, cross-filter projects by skill chip, or troubleshoot 10 live cloud &amp; AI outage scenarios.
        </p>
      </div>

      <div className="workbench-bar" role="group" aria-label="Interactive workbench views">
        <button
          type="button"
          className={`category-button${activeMode === 'certs' ? ' is-active' : ''}`}
          aria-pressed={activeMode === 'certs'}
          onClick={() => setActiveMode('certs')}
        >
          <ShieldCheck size={14} /> Verified Certifications ({credsCount})
        </button>
        <button
          type="button"
          className={`category-button${activeMode === 'skills' ? ' is-active' : ''}`}
          aria-pressed={activeMode === 'skills'}
          onClick={() => setActiveMode('skills')}
        >
          <Wrench size={14} /> Interactive Skill Filter
        </button>
        <button
          type="button"
          className={`category-button${activeMode === 'runbooks' ? ' is-active' : ''}`}
          aria-pressed={activeMode === 'runbooks'}
          onClick={() => setActiveMode('runbooks')}
        >
          <Terminal size={14} /> Cloud &amp; AI Runbooks
        </button>
      </div>

      {activeMode === 'certs' && (
        <div>
          <div className="workbench-subfilters" role="group" aria-label="Certification category filter">
            {[
              { id: 'all', label: `All Credentials (${credsCount})` },
              { id: 'expert', label: 'Microsoft FDE, Expert & Associate' },
              { id: 'copilot', label: 'GitHub Copilot (GH-300) & Terraform' },
              { id: 'fund', label: 'Fundamentals & Core' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`workbench-pill${certFilter === item.id ? ' is-active' : ''}`}
                aria-pressed={certFilter === item.id}
                onClick={() => setCertFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="cert-banner" aria-label="Forward Deployed Engineering and GH-300 summary">
            <div>
              <strong>Wipro First Cohort · Microsoft Certified Forward Deployed Engineer</strong>
              <span>{credsCount} Verified Credentials · GitHub Copilot (GH-300) · Expert &amp; Associate Valid Through 2028</span>
            </div>
            {onOpenProject && (
              <div className="cert-banner-actions">
                <button type="button" className="workbench-pill" onClick={() => onOpenProject('msfde-uc004-healthcare-lab')}>
                  Inspect Healthcare Lab ↗
                </button>
                <button type="button" className="workbench-pill" onClick={() => onOpenProject('msfde-uc007-fs-lab')}>
                  Inspect Financial Services Lab ↗
                </button>
              </div>
            )}
          </div>
          <div className="cert-grid">
            {visibleCerts.map((cert) => (
              <article className="cert-card" key={cert.name}>
                <span className="cert-tier">{cert.tier}</span>
                <strong>{cert.name}</strong>
                <span className="cert-valid">{cert.valid}</span>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeMode === 'skills' && (
        <div>
          <p className="workbench-note">Click any technology chip below to filter projects in Selected Work:</p>
          <div className="skill-chip-grid">
            {skillChips.map((skill) => (
              <button
                key={skill}
                type="button"
                className="workbench-pill"
                onClick={() => onSelectSkill?.(skill)}
              >
                {skill} ↗
              </button>
            ))}
          </div>
        </div>
      )}

      {activeMode === 'runbooks' && (
        <div>
          <div className="workbench-subfilters" role="group" aria-label="Incident runbook scenario">
            {runbooks.map((rb) => (
              <button
                key={rb.id}
                type="button"
                className={`workbench-pill${selectedRunbook.id === rb.id ? ' is-active' : ''}`}
                aria-pressed={selectedRunbook.id === rb.id}
                onClick={() => {
                  setActiveRunbook(rb.id)
                  setScenarioId(RUNBOOK_TO_INCIDENT[rb.id] || 'tf-drift')
                  setDrillStage('idle')
                  setCmdOutput([])
                }}
              >
                {rb.label}
              </button>
            ))}
          </div>
          <article className="runbook-panel mac-window" data-title="runbook.txt">
            <h3>{selectedRunbook.label}</h3>
            <ol className="runbook-steps">
              {selectedRunbook.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="runbook-cmd">
              <code>{selectedRunbook.cmd}</code>
              <button
                type="button"
                className="workbench-pill"
                onClick={() => handleCopyCommand(selectedRunbook.cmd)}
              >
                {copiedCmd === selectedRunbook.cmd ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy command</>}
              </button>
            </div>
            <div className="runbook-drill-box">
              <div className="runbook-drill-head">
                <div>
                  <strong>Interactive Outage Simulator ({INCIDENT_SCENARIOS.length} Scenarios · Solved {solvedIds.length}/{INCIDENT_SCENARIOS.length})</strong>
                  <div className="workbench-note" style={{ margin: '4px 0 0' }}>
                    {activeScenario.title} — {activeScenario.service}
                  </div>
                </div>
                <div className="trace-controls">
                  {drillStage === 'idle' && (
                    <button type="button" className="workbench-pill" onClick={() => { setCmdOutput([]); setDrillStage('alert') }}>
                      Simulate 3AM Outage
                    </button>
                  )}
                  {drillStage === 'alert' && (
                    <button type="button" className="workbench-pill" onClick={() => { setCmdOutput([]); setDrillStage('diagnosed') }}>
                      Inspect Logs / Diff
                    </button>
                  )}
                  {(drillStage === 'alert' || drillStage === 'diagnosed') && (
                    <button
                      type="button"
                      className="workbench-pill"
                      onClick={() => {
                        setCmdOutput(getIncidentActionOutput('drain', activeScenario.id)?.lines || [])
                        setDrillStage('drained')
                      }}
                    >
                      Drain / Isolate
                    </button>
                  )}
                  {(drillStage === 'alert' || drillStage === 'diagnosed' || drillStage === 'drained') && (
                    <button
                      type="button"
                      className="workbench-pill is-active"
                      onClick={() => {
                        setCmdOutput(getIncidentActionOutput('resolve', activeScenario.id)?.lines || [])
                        setDrillStage('resolved')
                        markSolved(activeScenario.id)
                      }}
                    >
                      Apply Remediation
                    </button>
                  )}
                  {drillStage === 'resolved' && (
                    <>
                      <button
                        type="button"
                        className="workbench-pill"
                        onClick={() => {
                          setScenarioId(getNextIncidentScenarioId(activeScenario.id))
                          setDrillStage('alert')
                          setCmdOutput([])
                        }}
                      >
                        Next Incident Drill →
                      </button>
                      <button type="button" className="workbench-pill" onClick={() => { setDrillStage('idle'); setCmdOutput([]) }}>
                        Reset Drill
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="workbench-subfilters" role="group" aria-label="All 10 live outage scenarios" style={{ marginBottom: 4 }}>
                {INCIDENT_SCENARIOS.map((item) => {
                  const isSolved = solvedIds.includes(item.id)
                  const isCurrent = activeScenario.id === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`workbench-pill${isCurrent ? ' is-active' : ''}`}
                      aria-pressed={isCurrent}
                      onClick={() => {
                        setScenarioId(item.id)
                        setDrillStage('alert')
                        setCmdOutput([])
                      }}
                    >
                      {isSolved ? '✓ ' : ''}[{item.severity}] {item.shortLabel}
                    </button>
                  )
                })}
              </div>

              {drillStage !== 'idle' && (() => {
                const lines = cmdOutput.length > 0
                  ? cmdOutput
                  : drillStage === 'diagnosed'
                    ? runIncidentCommand('inspect', activeScenario.id)?.lines
                    : drillStage === 'resolved'
                      ? getIncidentActionOutput('resolve', activeScenario.id)?.lines
                      : [activeScenario.title, activeScenario.symptom, `Telemetry: ${activeScenario.metrics}`, '', 'New here? Press "Explain" to learn what is going on.']
                return (
                  <>
                    <div className="trace-controls" role="group" aria-label="Learn about this incident">
                      {[['explain', 'Explain: Why?'], ['runbook', 'Runbook steps'], ['postmortem', 'Post-mortem']].map(([verb, label]) => (
                        <button
                          key={verb}
                          type="button"
                          className="workbench-pill"
                          onClick={() => setCmdOutput(getIncidentActionOutput(verb, activeScenario.id)?.lines || [])}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <pre className="runbook-drill-log" role="status" tabIndex={0}>
                      <code>{(lines || []).join('\n')}</code>
                    </pre>
                    <form className="runbook-cli-form" onSubmit={handleRunCmd}>
                      <input
                        type="text"
                        value={drillCmd}
                        onChange={(e) => setDrillCmd(e.target.value)}
                        placeholder="Type: inspect | metrics | drain | explain | runbook | resolve"
                        aria-label="Run live triage command"
                      />
                      <button type="submit" className="workbench-pill">Run</button>
                    </form>
                  </>
                )
              })()}
            </div>
          </article>
        </div>
      )}
    </section>
  )
}
