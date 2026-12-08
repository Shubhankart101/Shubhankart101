import './quick.css'
import { about, career, certifications, proofPoints, skillChips } from './data/portfolioContent.js'

const base = import.meta.env.BASE_URL
const ROLES = {
  devops: { label: 'DevOps / Platform', skills: ['Azure DevOps', 'GitHub', 'GitLab', 'Terraform', 'Ansible', 'Docker', 'Kubernetes', 'CI/CD', 'Jenkins'], certs: /DevOps|Terraform|Azure Administrator|Solutions Architect/ },
  ai: { label: 'GenAI / Agentic AI', skills: ['Python', 'LangGraph', 'Node.js', 'Apache Airflow'], certs: /Agentic|AI Apps|Copilot|Machine Learning|Azure AI/ },
  cloud: { label: 'Cloud / SRE', skills: ['Azure', 'AWS', 'Linux', 'Bash', 'PowerShell', 'Kubernetes', 'Terraform'], certs: /Azure|Solutions Architect/ },
}

// Reorders skills and certifications for a target role (?role=devops|ai|cloud); nothing is hidden.
function prioritize(items, matches) {
  return [...items.filter(matches), ...items.filter((item) => !matches(item))]
}

// Fast, text-first page for recruiters and assistive tech: no WebGL, no audio, one scroll.
export default function QuickView() {
  const roleKey = new URLSearchParams(window.location.search).get('role')
  const role = ROLES[roleKey]
  const skills = role ? prioritize(skillChips, (skill) => role.skills.includes(skill)) : skillChips
  const certs = prioritize(certifications.filter((cert) => cert.cat !== 'fund'), (cert) => Boolean(role?.certs.test(cert.name))).slice(0, 8)
  return (
    <main className="quick" id="main">
      <header className="quick-head">
        <h1>{about.name}</h1>
        <p className="quick-role">{about.role}</p>
        <p className="quick-meta">{about.location} · {about.highlights[0].value} experience{role ? ` · Focus: ${role.label}` : ''}</p>
        <p className="quick-available">{about.availability}</p>
        <nav className="quick-cta" aria-label="Contact and downloads">
          <a className="quick-btn quick-btn-primary" href={`mailto:${about.email}`}>Email me</a>
          <a className="quick-btn" href={about.linkedin} rel="noreferrer">LinkedIn</a>
          <a className="quick-btn" href={about.github} rel="noreferrer">GitHub</a>
          <a className="quick-btn" href={`${base}RESUME-1PAGE.pdf`} download>Resume (1 page)</a>
          <a className="quick-btn" href={`${base}RESUME.pdf`} download>Resume (full)</a>
          <a className="quick-btn" href={`${base}RESUME.txt`}>Resume (plain text)</a>
        </nav>
      </header>

      <section aria-labelledby="quick-impact">
        <h2 id="quick-impact">Impact</h2>
        <ul className="quick-impact">
          {proofPoints.map((point) => <li key={point.caseStudyId}><strong>{point.metric}</strong><span>{point.label}</span></li>)}
        </ul>
      </section>

      <section aria-labelledby="quick-exp">
        <h2 id="quick-exp">Experience</h2>
        <ol className="quick-timeline">
          {career.slice(0, 3).map((job) => (
            <li key={job.period}>
              <h3>{job.org} <small>{job.period}</small></h3>
              <p className="quick-job-role">{job.role}</p>
              <p>{job.metrics.join(' · ')}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="quick-skills">
        <h2 id="quick-skills">Skills</h2>
        <ul className="quick-chips">{skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
      </section>

      <section aria-labelledby="quick-certs">
        <h2 id="quick-certs">Key certifications</h2>
        <ul className="quick-certs">{certs.map((cert) => <li key={cert.name}>{cert.name}</li>)}</ul>
      </section>

      <footer className="quick-foot">
        <a href={`${base}`}>Open the interactive 3D desk</a>
        <a href={`${base}?classic=1`}>Open the classic page</a>
      </footer>
    </main>
  )
}
