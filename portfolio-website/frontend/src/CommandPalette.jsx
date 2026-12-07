import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Search, X } from 'lucide-react'
import { answerPortfolioQuestion } from './data/concierge.js'
import { DESK_ATMOSPHERE_PRESETS } from './data/deepLinks.js'

export default function CommandPalette({
  open,
  onClose,
  projects,
  onOpenProject,
  onCopyEmail,
  onOpenNewView,
  onLaunchDeskPreset,
  onOpenMetaOps,
  onSelectSpotlight,
  onPreviewResume,
  resumeUrl,
}) {
  const [query, setQuery] = useState('')

  const handleClose = useCallback(() => {
    setQuery('')
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') handleClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, handleClose])

  if (!open) return null

  const jumpToSection = (sectionId) => {
    handleClose()
    document.getElementById(sectionId)?.scrollIntoView?.({ behavior: 'smooth' })
  }

  const normalized = query.trim().toLowerCase()
  const conciergeReply = query.trim().length >= 2 ? answerPortfolioQuestion(query, projects) : null
  const items = [
    { id: 'sec-studio', type: 'Section', title: '3D Desk Simulation & Atmosphere Studio', action: () => jumpToSection('studio') },
    { id: 'sec-work', type: 'Section', title: 'Selected Work & Projects', action: () => jumpToSection('work') },
    { id: 'sec-arch', type: 'Section', title: 'Interactive Architecture Map', action: () => jumpToSection('architecture') },
    { id: 'sec-approach', type: 'Section', title: 'Field Delivery Loop (Interactive Stages)', action: () => jumpToSection('approach') },
    { id: 'sec-experience', type: 'Section', title: 'Experience & Enterprise Case Studies', action: () => jumpToSection('experience') },
    { id: 'sec-creds', type: 'Section', title: 'Verified Certifications, Skills & Runbooks', action: () => jumpToSection('credentials') },
    { id: 'sec-github', type: 'Section', title: 'GitHub Public Repository Stats', action: () => jumpToSection('github') },
    { id: 'sec-spotify', type: 'Section', title: 'Interactive Spotify Player Deck', action: () => jumpToSection('spotify') },
    { id: 'sec-guestbook', type: 'Section', title: 'Retro Desk Guestbook', action: () => jumpToSection('guestbook') },
    { id: 'act-email', type: 'Action', title: 'Copy Email (shubhankar.thapliyal@gmail.com)', action: () => { onCopyEmail?.(); handleClose() } },
    ...(onPreviewResume ? [{ id: 'act-resume-preview', type: 'Action', title: 'Preview Inline Resume / CV', action: () => { handleClose(); onPreviewResume() } }] : []),
    { id: 'act-resume', type: 'Action', title: 'Download Updated Resume PDF', action: () => { window.open(resumeUrl, '_blank', 'noreferrer'); handleClose() } },
    ...(onOpenNewView ? [{ id: 'act-new-view', type: 'View', title: 'Switch to New 3D Desk View', action: () => { handleClose(); onOpenNewView() } }] : []),
    ...DESK_ATMOSPHERE_PRESETS.map((preset) => ({
      id: `preset-${preset.id}`,
      type: '3D Preset',
      title: `3D Desk: ${preset.title} (${preset.shortLabel})`,
      action: () => {
        handleClose()
        if (onLaunchDeskPreset) onLaunchDeskPreset(preset)
        else window.location.assign(preset.query)
      },
    })),
    ...(onOpenMetaOps ? [{ id: 'act-metaops', type: 'Telemetry', title: 'Under the Hood · Platform Telemetry & IaC', action: () => { handleClose(); onOpenMetaOps() } }] : []),
    ...(onSelectSpotlight ? [
      { id: 'role-fde', type: 'Spotlight', title: 'Role View: Forward Deployment Engineer', action: () => { handleClose(); onSelectSpotlight('fde') } },
      { id: 'role-devops', type: 'Spotlight', title: 'Role View: Azure DevOps & Platform', action: () => { handleClose(); onSelectSpotlight('devops') } },
      { id: 'role-ai', type: 'Spotlight', title: 'Role View: Agentic AI & MCP', action: () => { handleClose(); onSelectSpotlight('ai') } },
    ] : []),
    ...projects.map((project) => ({
      id: `proj-${project.slug}`,
      type: `Project · ${project.category}`,
      title: `Inspect ${project.title}`,
      action: () => {
        handleClose()
        onOpenProject?.(project.slug)
      },
    })),
  ].filter((entry) => `${entry.type} ${entry.title}`.toLowerCase().includes(normalized))

  return (
    <div className="dialog-scrim" onMouseDown={(event) => event.target === event.currentTarget && handleClose()}>
      <section className="project-dialog mac-window" data-title="quick-jump.app" role="dialog" aria-modal="true" aria-labelledby="cmd-palette-title">
        <button className="icon-button dialog-close" type="button" onClick={handleClose} aria-label="Close quick jump"><X size={20} /></button>
        <p className="eyebrow">QUICK JUMP · CTRL+K</p>
        <h2 id="cmd-palette-title">Jump to any section, project, or action</h2>
        <label className="search-control cmd-search-box">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Filter quick jump commands</span>
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ask a question (e.g. LangGraph, Azure, experience) or jump..."
            aria-label="Filter quick jump commands"
          />
        </label>
        {conciergeReply && (
          <div className="cmd-concierge" aria-live="polite">
            <span className="cmd-result-type">Ask My Work · Concierge</span>
            <p className="cmd-concierge-text">{conciergeReply.answer}</p>
            {conciergeReply.matches?.length > 0 && (
              <div className="cmd-concierge-matches">
                {conciergeReply.matches.map((match) => (
                  <button
                    key={match.slug}
                    type="button"
                    className="workbench-pill"
                    onClick={() => {
                      handleClose()
                      onOpenProject?.(match.slug)
                    }}
                  >
                    {match.title} <ArrowUpRight size={12} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <ul className="cmd-results">
          {items.length > 0 ? items.map((entry) => (
            <li key={entry.id}>
              <button type="button" className="cmd-result-btn" onClick={entry.action}>
                <span>{entry.title}</span>
                <span className="cmd-result-type">{entry.type} <ArrowUpRight size={13} /></span>
              </button>
            </li>
          )) : <li className="project-message">No matching items found.</li>}
        </ul>
      </section>
    </div>
  )
}
