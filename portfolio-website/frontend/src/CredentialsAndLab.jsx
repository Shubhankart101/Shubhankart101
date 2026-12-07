import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ShieldCheck, Terminal, Wrench } from 'lucide-react'
import { certifications, runbooks, skillChips } from './data/portfolioContent.js'
import { getIncidentScenario, runIncidentCommand } from './explore/incidents.js'

export default function CredentialsAndLab({ onSelectSkill, onOpenProject, onNotify }) {
  const [activeMode, setActiveMode] = useState('certs')
  const [certFilter, setCertFilter] = useState('all')
  const [activeRunbook, setActiveRunbook] = useState('drift')
  const [copiedCmd, setCopiedCmd] = useState('')
  const [drillStage, setDrillStage] = useState('idle')
  const copyTimerRef = useRef(null)

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), [])

  const visibleCerts = certFilter === 'all'
    ? certifications
    : certifications.filter((item) => item.cat === certFilter)

  const selectedRunbook = runbooks.find((item) => item.id === activeRunbook) || runbooks[0]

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

  return (
    <section className="credentials-section section-wrap" id="credentials" aria-labelledby="credentials-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">05 · Credentials</p>
          <h2 id="credentials-title">Verified stack &amp; ops lab<span className="accent-period">.</span></h2>
        </div>
        <p className="section-aside">
          Browse verified 2028 credentials, cross-filter projects by skill chip, or copy diagnostic commands from live incident runbooks.
        </p>
      </div>

      <div className="workbench-bar" role="group" aria-label="Interactive workbench views">
        <button
          type="button"
          className={`category-button${activeMode === 'certs' ? ' is-active' : ''}`}
          aria-pressed={activeMode === 'certs'}
          onClick={() => setActiveMode('certs')}
        >
          <ShieldCheck size={14} /> Verified Certifications (17)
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
              { id: 'all', label: 'All Credentials (17)' },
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
              <strong>Wipro Pioneer Cohort · Microsoft Certified FDE · 5-Yr MCT</strong>
              <span>17 Verified Credentials · Valid Through 2028 · Healthcare &amp; FS Reference Blueprints</span>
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
                  setDrillStage('idle')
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
                <strong>Interactive Outage Simulator</strong>
                <div className="trace-controls">
                  {drillStage === 'idle' && (
                    <button type="button" className="workbench-pill" onClick={() => setDrillStage('alert')}>
                      Simulate 3AM Outage
                    </button>
                  )}
                  {drillStage === 'alert' && (
                    <button type="button" className="workbench-pill" onClick={() => setDrillStage('diagnosed')}>
                      Inspect Logs / Diff
                    </button>
                  )}
                  {(drillStage === 'alert' || drillStage === 'diagnosed') && (
                    <button type="button" className="workbench-pill is-active" onClick={() => setDrillStage('resolved')}>
                      Apply Remediation
                    </button>
                  )}
                  {drillStage === 'resolved' && (
                    <button type="button" className="workbench-pill" onClick={() => setDrillStage('idle')}>
                      Reset Drill
                    </button>
                  )}
                </div>
              </div>
              {drillStage !== 'idle' && (() => {
                const scenarioId = selectedRunbook.id === 'drift'
                  ? 'tf-drift'
                  : selectedRunbook.id === 'rag'
                    ? 'rag-loop'
                    : 'aks-oom'
                const scenario = getIncidentScenario(scenarioId)
                const inspectCmd = scenarioId === 'tf-drift'
                  ? 'terraform plan'
                  : scenarioId === 'rag-loop'
                    ? 'inspect'
                    : 'kubectl describe'
                const lines = drillStage === 'diagnosed'
                  ? runIncidentCommand(inspectCmd, scenarioId)?.lines
                  : drillStage === 'resolved'
                    ? [scenario.resolvedMessage]
                    : [scenario.title, scenario.symptom]
                return (
                  <pre className="runbook-drill-log" role="status">
                    <code>{(lines || []).join('\n')}</code>
                  </pre>
                )
              })()}
            </div>
          </article>
        </div>
      )}
    </section>
  )
}
