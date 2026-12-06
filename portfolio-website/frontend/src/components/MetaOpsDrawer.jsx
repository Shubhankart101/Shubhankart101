import { useEffect, useState } from 'react'
import { Activity, ExternalLink, X } from 'lucide-react'
import { getWorkflowHealth } from '../api'
import { getRuntimeSnapshot, PLATFORM_PIPELINES, TERRAFORM_RESOURCES } from '../data/telemetry'

export function MetaOpsDrawer({ open, onClose }) {
  const [runs, setRuns] = useState([])
  const runtime = open ? getRuntimeSnapshot() : null

  useEffect(() => {
    if (!open) return undefined
    const controller = new AbortController()
    getWorkflowHealth?.({ signal: controller.signal })
      ?.then((list) => {
        if (Array.isArray(list)) setRuns(list)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !runtime) return null

  return (
    <div className="dialog-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="project-dialog mac-window meta-ops-dialog" data-title="platform-ops.sys" role="dialog" aria-modal="true" aria-labelledby="meta-ops-title">
        <button className="icon-button dialog-close" type="button" onClick={onClose} aria-label="Close telemetry panel"><X size={20} /></button>
        <p className="eyebrow"><Activity size={13} style={{ verticalAlign: 'middle' }} /> SELF-OBSERVABILITY · UNDER THE HOOD</p>
        <h2 id="meta-ops-title">How This Portfolio Runs in Production</h2>
        <p className="dialog-summary">Live Terraform infrastructure, CI/CD workflow health, and browser runtime metrics for this exact session.</p>

        <div className="meta-ops-grid">
          <div className="meta-ops-card">
            <h3>Terraform Stack (infra/main.tf)</h3>
            <ul>
              {TERRAFORM_RESOURCES.map((res) => (
                <li key={`${res.type}.${res.name}`}>
                  <code>{res.type}</code>
                  <span>{res.purpose}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="meta-ops-card">
            <h3>Client Runtime Telemetry</h3>
            <dl className="meta-ops-kv">
              <div><dt>Viewport</dt><dd>{runtime.viewport}</dd></div>
              <div><dt>WebGL</dt><dd>{runtime.webglRenderer}</dd></div>
              <div><dt>DOM Load</dt><dd>{runtime.domMs ? `${runtime.domMs} ms` : 'cached / test'}</dd></div>
              <div><dt>Nav Total</dt><dd>{runtime.navMs ? `${runtime.navMs} ms` : 'instant'}</dd></div>
            </dl>
          </div>
        </div>

        <div className="meta-ops-card" style={{ marginTop: '14px' }}>
          <h3>Automated GitHub Actions Pipelines</h3>
          <ul className="meta-ops-runs">
            {(runs.length > 0 ? runs : PLATFORM_PIPELINES).map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.name || item.label}</strong>
                  <span>{item.summary || item.headBranch || item.file}</span>
                </div>
                <span className={`meta-run-badge ${item.conclusion === 'failure' ? 'is-fail' : 'is-ok'}`}>
                  {item.conclusion || item.status || 'configured'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="dialog-actions" style={{ marginTop: '16px' }}>
          <a className="button button-secondary" href="https://github.com/Shubhankart101/Shubhankart101/tree/main/infra" target="_blank" rel="noreferrer">
            Inspect Terraform IaC <ExternalLink size={14} />
          </a>
        </div>
      </section>
    </div>
  )
}
