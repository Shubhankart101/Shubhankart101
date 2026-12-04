import { useState } from 'react'
import { sound } from './sound.js'

export default function RolodexCard({ profile = {}, resumeUrl, projectCount = 0 }) {
  const cards = [
    { id: 'email', tab: 'Email', label: 'EMAIL', note: 'The fastest way to reach me', value: profile.email, href: `mailto:${profile.email}`, action: 'Write' },
    { id: 'linkedin', tab: 'LinkedIn', label: 'LINKEDIN', note: 'Work history and recommendations', value: 'in/shubhankarthapliyal', href: profile.linkedin, action: 'Connect' },
    { id: 'github', tab: 'GitHub', label: 'GITHUB', note: `${projectCount || 'Dozens of'} featured repositories`, value: 'Shubhankart101', href: profile.github, action: 'Follow' },
    { id: 'resume', tab: 'Resume', label: 'RESUME', note: 'ATS-friendly, three pages', value: 'RESUME.pdf', href: resumeUrl, action: 'Download', download: true },
  ]
  const [index, setIndex] = useState(0)
  const card = cards[index]

  return (
    <div className="rolo">
      <div className="rolo-tabs" role="tablist" aria-label="Rolodex cards">
        {cards.map((item, itemIndex) => (
          <button key={item.id} type="button" role="tab" aria-selected={itemIndex === index} className={itemIndex === index ? 'is-active' : ''} onClick={() => { sound.blip(600 + itemIndex * 90); setIndex(itemIndex) }}>
            {item.tab}
          </button>
        ))}
      </div>
      <div className="rolo-card" key={card.id} role="tabpanel">
        <div className="rolo-head"><strong>THAPLIYAL, Shubhankar</strong><span>{index + 1} / {cards.length}</span></div>
        <p className="rolo-label">{card.label}</p>
        <p className="rolo-note">{card.note}</p>
        <p className="rolo-value">{card.value}</p>
        <a className="rolo-action" href={card.href} target={card.download ? undefined : '_blank'} rel="noreferrer" download={card.download || undefined}>{card.action} ↗</a>
      </div>
    </div>
  )
}
