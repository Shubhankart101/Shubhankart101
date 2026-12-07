import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Copy, Download, Sparkles } from 'lucide-react'
import {
  about,
  career,
  certifications,
  enterpriseCaseStudies,
  skillChips,
} from '../data/portfolioContent.js'

const LENSES = [
  { id: 'all', label: 'Full Profile', blurb: 'Complete Azure DevOps, Technical Lead & Forward Deployed Engineering record.' },
  { id: 'fde', label: 'Microsoft FDE', blurb: 'Wipro Pioneer Cohort · Customer-facing Azure Cloud + Agentic AI architectures (Healthcare & BFSI).' },
  { id: 'devops', label: 'Azure & IaC Lead', blurb: '35% faster Terraform/Ansible provisioning, 24+ app audits, 24x7 MS VSO & U.S. Bank delivery.' },
  { id: 'ai', label: 'Agentic AI & MCP', blurb: 'LangGraph bounded supervisors, CI groundedness eval gates, and local FastMCP tooling.' },
]

function buildAtsPlainText(lensId, metrics) {
  const lens = LENSES.find((item) => item.id === lensId) || LENSES[0]
  return [
    `${about.name.toUpperCase()} — ${about.role}`,
    `${about.location} | ${about.email} | ${about.linkedin} | ${about.github}`,
    `FOCUS (${lens.label}): ${lens.blurb}`,
    '',
    'IMPACT HIGHLIGHTS:',
    `- ${metrics.years}+ years across Cloud/IaC (35% faster provisioning), L3 Incident Resolution (25% faster MTTR), and GenAI Ansible automation (60% less scripting).`,
    `- ${metrics.repos} public GitHub repositories (${metrics.orig} original) and ${metrics.contribs}+ contributions/yr.`,
    `- Completed Microsoft Certified Forward Deployed Engineering Program (Wipro Pioneer Cohort) & GitHub Copilot (GH-300) · ${metrics.certs} verified credentials.`,
    '',
    'EXPERIENCE:',
    ...career.map((item) => `- ${item.period || item.year} | ${item.role} @ ${item.org}: ${item.detail}`),
    '',
    `KEY CERTIFICATIONS (${metrics.certs} VERIFIED):`,
    ...certifications.map((cert) => `- ${cert.name} (${cert.valid})`),
  ].join('\n')
}

export default function InteractiveResume({
  profile = {},
  resumeUrl,
  compact = false,
  onOpenProject,
  onCopyEmail,
  onNotify,
}) {
  const [lens, setLens] = useState('all')
  const [tab, setTab] = useState('overview')
  const [expandedRole, setExpandedRole] = useState(career[0]?.year || '2025')
  const [copiedAts, setCopiedAts] = useState(false)
  const copyTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const activeLens = LENSES.find((item) => item.id === lens) || LENSES[0]
  const email = profile?.email || about.email
  const metrics = {
    years: Number(profile?.years_experience) || 8,
    repos: Number(profile?.public_repositories) || 55,
    orig: Number(profile?.source_repositories) || 42,
    contribs: Number(profile?.contributions_last_year) || 460,
    certs: Number(profile?.credentials_count) || 17,
  }
  const tabs = [
    { id: 'overview', label: 'Impact & Summary' },
    { id: 'experience', label: `Experience (${metrics.years}+ yrs)` },
    { id: 'cases', label: `Case Studies (${enterpriseCaseStudies.length})` },
    { id: 'credentials', label: `Credentials (${metrics.certs})` },
  ]

  const filteredCases = lens === 'all'
    ? enterpriseCaseStudies
    : enterpriseCaseStudies.filter((cs) => {
      if (lens === 'fde') return cs.id === 'msfde-labs' || cs.id === 'usbank-gen' || cs.id === 'msvso'
      if (lens === 'devops') return cs.id !== 'msfde-labs' || cs.id === 'usbank-roles' || cs.id === 'aberdeen'
      return cs.id === 'msfde-labs' || cs.id === 'usbank-gen'
    })

  const filteredCerts = lens === 'ai'
    ? certifications.filter((c) => /AI|Copilot|FDE|MLOps|Python/i.test(c.name))
    : lens === 'devops'
      ? certifications.filter((c) => /DevOps|Architect|Administrator|Terraform|FDE|Copilot/i.test(c.name))
      : certifications

  const handleCopyAts = async () => {
    const text = buildAtsPlainText(lens, metrics)
    try {
      await navigator.clipboard?.writeText(text)
    } catch {
      // Clipboard may be restricted in sandbox/tests
    }
    window.clearTimeout(copyTimer.current)
    setCopiedAts(true)
    onNotify?.('ATS resume summary copied to clipboard')
    copyTimer.current = window.setTimeout(() => setCopiedAts(false), 2000)
  }

  return (
    <div className={compact ? 's7-resume' : 'interactive-resume'}>
      <div className={compact ? 's7-resume-bar' : 'resume-lenses'} role="group" aria-label="Tailor resume by role lens">
        {LENSES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={compact ? `s7-btn ${lens === item.id ? 'is-active' : ''}` : `workbench-pill${lens === item.id ? ' is-active' : ''}`}
            aria-pressed={lens === item.id}
            onClick={() => setLens(item.id)}
          >
            <Sparkles size={11} aria-hidden="true" /> {item.label}
          </button>
        ))}
      </div>

      <p className={compact ? 's7-mini-note' : 'resume-lens-note'} role="status">{activeLens.blurb}</p>

      <div className={compact ? 's7-tabs' : 'workbench-subfilters'} role="tablist" aria-label="Resume sections">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={compact ? (tab === item.id ? 'is-active' : '') : `workbench-pill${tab === item.id ? ' is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="resume-sheet" role="tabpanel">
          <div className={compact ? 's7-stats' : 'resume-kpis'}>
            <div><dt>Experience</dt><dd>{metrics.years}+ yrs</dd></div>
            <div><dt>Public Repos</dt><dd>{metrics.repos} ({metrics.orig})</dd></div>
            <div><dt>Contribs</dt><dd>{metrics.contribs}+</dd></div>
            <div><dt>Deploys</dt><dd>+35% · -60% AI</dd></div>
          </div>
          <div>
            <h3>Core Delivery Pillars</h3>
            <ul>
              <li><strong>Forward Deployed Engineering:</strong> {about.bio}</li>
              <li><strong>Key Blueprints:</strong> Microsoft FDE Healthcare &amp; Financial Services Labs, U.S. Bank GenAI Ansible Generator, Aberdeen 24+ App Health Audits, Microsoft VSO 24x7 Ops.</li>
            </ul>
          </div>
          <div>
            <h3>Primary Technical Stack</h3>
            <div className={compact ? 's7-chips' : 'arch-chips'}>
              {skillChips.map((chip) => <span key={chip} className={compact ? '' : 'arch-chip'}>{chip}</span>)}
            </div>
          </div>
        </div>
      )}

      {tab === 'experience' && (
        <div className="resume-sheet" role="tabpanel">
          <ul className="resume-timeline-list">
            {career.map((item) => {
              const isOpen = expandedRole === item.year
              return (
                <li key={item.year} className={`resume-role-card${isOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="resume-role-toggle"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedRole(isOpen ? null : item.year)}
                  >
                    <span>
                      <strong>{item.period || item.year} · {item.role} ({item.org})</strong>
                    </span>
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {isOpen && (
                    <div className="resume-role-detail">
                      <p>{item.detail}</p>
                      {item.metrics?.length > 0 && (
                        <div className={compact ? 's7-chips' : 'arch-chips'}>
                          {item.metrics.map((metric) => <span key={metric} className={compact ? '' : 'arch-chip'}>{metric}</span>)}
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {tab === 'cases' && (
        <div className="resume-sheet" role="tabpanel">
          <ul>
            {filteredCases.map((cs) => (
              <li key={cs.id}>
                <div><strong>{cs.title}</strong> <span className="optional-label">{cs.duration}</span></div>
                <p>{cs.summary}</p>
                {cs.repos?.length > 0 && onOpenProject && (
                  <div className="resume-case-actions">
                    {cs.repos.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        className={compact ? 's7-btn' : 'workbench-pill'}
                        onClick={() => onOpenProject(slug)}
                      >
                        Inspect {slug} →
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'credentials' && (
        <div className="resume-sheet" role="tabpanel">
          <ul>
            {filteredCerts.map((cert) => (
              <li key={cert.name}>
                <strong>{cert.name}</strong> <span className="optional-label">{cert.valid}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={compact ? 's7-actions' : 'dialog-actions'}>
        <a className={compact ? 's7-button' : 'button button-dark'} href={resumeUrl} download>
          Download PDF <Download size={15} />
        </a>
        <button className={compact ? 's7-button' : 'button button-secondary'} type="button" onClick={handleCopyAts}>
          {copiedAts ? <><Check size={14} /> Copied ATS Text</> : <><Copy size={14} /> Copy ATS Summary</>}
        </button>
        {onCopyEmail && (
          <button className={compact ? 's7-button' : 'button button-secondary'} type="button" onClick={() => onCopyEmail(email)}>
            <Copy size={14} /> Copy email
          </button>
        )}
      </div>
    </div>
  )
}
