import { useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { buildArchitectureGraph } from '../data/concierge'

export function ArchitectureMap({ projects = [], initialPillar = null, onSelectProject }) {
  const graph = useMemo(() => buildArchitectureGraph(projects), [projects])
  const [activeId, setActiveId] = useState(() => initialPillar || graph[0]?.id || 'iac')
  const selected = graph.find((node) => node.id === activeId) || graph[0]

  return (
    <section className="section-wrap arch-section" id="architecture" aria-labelledby="arch-heading">
      <div className="arch-head">
        <div>
          <p className="eyebrow">02B · System Topology</p>
          <h2 id="arch-heading">Interactive Architecture Map</h2>
        </div>
        <p className="arch-lead">Click any infrastructure or AI capability pillar to trace the shipped repositories behind it.</p>
      </div>

      <div className="arch-topology">
        <div className="arch-pillars" role="group" aria-label="Architecture capabilities">
          {graph.map((node, index) => {
            const isSelected = selected?.id === node.id
            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={isSelected}
                className={`arch-pillar-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setActiveId(node.id)}
              >
                <span className="arch-step">0{index + 1}</span>
                <strong>{node.label}</strong>
                <small>{node.tagline}</small>
                <span className="arch-count">{node.repos.length} repos mapped →</span>
              </button>
            )
          })}
        </div>

        <div className="mac-window arch-detail" data-title={`${selected?.id || 'topology'}.map`} role="region" aria-label={selected?.label || 'Architecture details'}>
          {selected && (
            <>
              <div className="arch-detail-head">
                <div>
                  <span className="arch-badge">{selected.label}</span>
                  <h3>{selected.tagline}</h3>
                </div>
                <span className="arch-wire-tag">{selected.repos.length} connected systems</span>
              </div>

              <div className="arch-repos-grid">
                {selected.repos.map((repo) => (
                  <button
                    key={repo.slug}
                    type="button"
                    className="arch-repo-node"
                    onClick={() => onSelectProject?.(repo.slug)}
                  >
                    <div className="arch-repo-top">
                      <strong>{repo.title}</strong>
                      <span>{repo.category} <ArrowUpRight size={13} /></span>
                    </div>
                    <p>{repo.summary}</p>
                    <div className="arch-chips">
                      {(repo.stack || []).slice(0, 3).map((tech) => (
                        <span key={tech} className="arch-chip">{tech}</span>
                      ))}
                    </div>
                  </button>
                ))}
                {selected.repos.length === 0 && (
                  <p className="arch-lead">No repositories matched this pillar yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
