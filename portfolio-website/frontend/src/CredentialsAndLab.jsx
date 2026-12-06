import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ShieldCheck, Terminal, Wrench } from 'lucide-react'

export const certifications = [
  { tier: 'Expert / Architect', name: 'Microsoft Certified: DevOps Engineer Expert', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Expert / Architect', name: 'Microsoft Certified: Azure Solutions Architect Expert', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Expert / Architect', name: 'Microsoft Certified: Agentic AI Business Solutions Architect', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Associate', name: 'Microsoft Certified: Azure Administrator Associate', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Associate', name: 'Microsoft Certified: Azure AI Apps & Agents Developer', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Associate', name: 'Microsoft Certified: MLOps Engineer Associate', valid: 'Valid through 2028', cat: 'expert' },
  { tier: 'Copilot & IaC', name: 'GitHub Copilot Certification', valid: 'Valid Aug 2028', cat: 'copilot' },
  { tier: 'Copilot & IaC', name: 'HashiCorp Certified: Terraform Associate (003)', valid: 'Valid through 2028', cat: 'copilot' },
  { tier: 'Fundamentals', name: 'Microsoft Certified: Azure, Data, AI, Power Platform & SCI (5)', valid: 'Verified Credentials', cat: 'fund' },
  { tier: 'Foundational', name: 'Python For Everybody · GSM & Telecommunications / Communications (3)', valid: 'Core Foundations', cat: 'fund' },
]

export const skillChips = [
  'Azure', 'AWS', 'Terraform', 'Ansible', 'Docker', 'Kubernetes',
  'Python', 'LangGraph', 'MCP', 'Django', 'FastAPI', '.NET',
  'Bash', 'PowerShell', 'GitLab CI/CD',
]

export const runbooks = [
  {
    id: 'drift',
    label: 'Terraform Drift Recovery',
    steps: [
      'Inspect delta cleanly using refresh-only plan before touching production state.',
      'Reconcile manual portal edits via import blocks or state mv without recreating infra.',
      'Automate scheduled drift checks and RBAC guardrails in CI.',
    ],
    cmd: 'terraform plan -refresh-only -out=drift.tfplan',
  },
  {
    id: 'oom',
    label: 'AKS Exit Code 137 (OOMKill)',
    steps: [
      'Verify container termination reason (OOMKilled) via pod describe rather than CPU metrics.',
      'Decouple startup and readiness probes from liveness probes during warmups.',
      'Tune worker memory bounds and configure HPA triggers cleanly.',
    ],
    cmd: 'kubectl get events --sort-by=.lastTimestamp -A | grep OOMKilling',
  },
  {
    id: 'rag',
    label: 'Agentic RAG & MCP Timeout',
    steps: [
      'Enforce bounded recursion budgets and tool execution timeouts inside LangGraph.',
      'Separate isolated thread memory from per-query retrieved Top-K evidence.',
      'Gate prompt and retrieval accuracy regressions inside CI.',
    ],
    cmd: 'gh repo clone Shubhankart101/production-rag-qa',
  },
]

export default function CredentialsAndLab({ onSelectSkill, onNotify }) {
  const [activeMode, setActiveMode] = useState('certs')
  const [certFilter, setCertFilter] = useState('all')
  const [activeRunbook, setActiveRunbook] = useState('drift')
  const [copiedCmd, setCopiedCmd] = useState('')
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
          <ShieldCheck size={14} /> Verified Certifications (16)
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
              { id: 'all', label: 'All Credentials (16)' },
              { id: 'expert', label: 'Microsoft Expert & Associate' },
              { id: 'copilot', label: 'GitHub Copilot & Terraform' },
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
                onClick={() => setActiveRunbook(rb.id)}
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
          </article>
        </div>
      )}
    </section>
  )
}
