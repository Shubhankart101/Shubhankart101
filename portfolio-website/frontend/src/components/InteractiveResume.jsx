import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Copy, Download, Sparkles } from 'lucide-react'
import {
  about,
  career,
  certifications,
  education,
  enterpriseCaseStudies,
  internship,
  skillChips,
} from '../data/portfolioContent.js'

const LENSES = [
  { id: 'all', label: 'Full Profile', blurb: 'Technical Lead & Microsoft Certified FDE · 8+ yrs across Azure, AWS, CI/CD, Terraform & Ansible.' },
  { id: 'fde', label: 'Microsoft FDE', blurb: 'Wipro First Cohort (Microsoft Certified FDE Program) · Cloud-agnostic Azure/AWS & AI solutions.' },
  { id: 'devops', label: 'Azure & IaC Lead', blurb: '35% faster Terraform deploys, 24+ ASI app assessments, 24x7 MS VSO & US Bank delivery.' },
  { id: 'ai', label: 'GenAI & Automation', blurb: 'US Bank GenAI Ansible Playbook Generator (Python, LangGraph, Node.js, GitLab CI/CD).' },
]

// oxlint-disable-next-line react/only-export-components
export function buildAtsPlainText(lensId, metrics) {
  const lens = LENSES.find((item) => item.id === lensId) || LENSES[0]
  return [
    about.name.toUpperCase(),
    `${about.role}`,
    `${about.location} | ${about.phone} | ${about.email} | ${about.linkedin} | ${about.github}`,
    `Focus (${lens.label}): ${lens.blurb}`,
    '',
    'PROFESSIONAL SUMMARY',
    about.bio,
    '',
    'KEY ACHIEVEMENTS',
    `- ${metrics.years}+ years across Azure & AWS: 35% faster deployments, 25% faster L3 resolution, 60% less scripting in the US Bank GenAI Generator.`,
    `- ${metrics.repos} public GitHub repositories (${metrics.orig} original) and ${metrics.contribs}+ contributions per year.`,
    `- Microsoft Certified Forward Deployed Engineer (Wipro) and GitHub Copilot (GH-300) with ${metrics.certs} verified credentials.`,
    '',
    'TECHNICAL SKILLS',
    `Skills: ${skillChips.join(', ')}`,
    '',
    'PROFESSIONAL EXPERIENCE',
    ...career.map((item) => `${item.role} - ${item.org} | ${item.period || item.year}\n  ${item.detail}`),
    '',
    'PROJECTS',
    ...enterpriseCaseStudies.map((cs) => `${cs.title} | ${cs.duration}\n  ${cs.summary}`),
    '',
    `CERTIFICATIONS (${metrics.certs} VERIFIED)`,
    ...certifications.map((cert) => `- ${cert.name} (${cert.valid})`),
    '',
    'EDUCATION & INTERNSHIP',
    `${internship.title} | ${internship.duration}: ${internship.summary}`,
    ...education.map((e) => `${e.degree} - ${e.school} | ${e.year} · ${e.score}`),
    '',
    'ADDITIONAL INFORMATION',
    `Languages: ${about.languages.join(', ')}`,
    `Hobbies: ${about.hobbies.join(', ')}`,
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
    { id: 'ats', label: 'ATS Preview' },
  ]

  const filteredCases = lens === 'all'
    ? enterpriseCaseStudies
    : enterpriseCaseStudies.filter((cs) => {
      if (lens === 'fde') return cs.id === 'usbank-gen' || cs.id === 'msvso' || cs.id === 'aberdeen' || cs.id === 'azdo-java-py'
      if (lens === 'devops') return cs.id !== 'bfsi-data'
      return cs.id === 'usbank-gen' || cs.id === 'bfsi-data' || cs.id === 'azdo-java-py'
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
            <div><dt>IaC Deploys</dt><dd>35% faster</dd></div>
            <div><dt>GenAI Scripting</dt><dd>60% less</dd></div>
            <div><dt>L3 Resolution</dt><dd>25% lower</dd></div>
            <div><dt>Certs &amp; Repos</dt><dd>{metrics.certs} · {metrics.repos} ({metrics.orig})</dd></div>
          </div>
          <div>
            <h3>Profile Summary &amp; Education</h3>
            <ul>
              <li><strong>Summary:</strong> {about.bio}</li>
              <li><strong>Internship:</strong> {internship.title} ({internship.duration}) — {internship.summary}</li>
              <li><strong>Education:</strong> {education.map((e) => `${e.degree} (${e.school}, ${e.year} · ${e.score})`).join(' · ')}</li>
              <li><strong>Languages &amp; Hobbies:</strong> {about.languages.join(', ')} · {about.hobbies.join(', ')}</li>
            </ul>
          </div>
          <div>
            <h3>Key Skills</h3>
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

      {tab === 'ats' && (
        <div className="resume-sheet" role="tabpanel">
          <p className={compact ? 's7-mini-note' : 'resume-lens-note'}>Plain-text view exactly as an applicant tracking system reads it - matches the 2-page PDF headings.</p>
          <pre className="resume-ats-pre" aria-label="ATS plain text preview">{buildAtsPlainText(lens, metrics)}</pre>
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
