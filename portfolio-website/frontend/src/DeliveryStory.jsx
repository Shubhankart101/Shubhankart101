import { useEffect, useState } from 'react'
import {
  Activity,
  Braces,
  CheckCheck,
  ClipboardList,
  CloudUpload,
  Hammer,
  PackageCheck,
  RotateCcw,
} from 'lucide-react'

import { stages as stageContent } from './data/portfolioContent.js'

const stageIcons = {
  Plan: ClipboardList,
  Code: Braces,
  Build: Hammer,
  Test: CheckCheck,
  Release: PackageCheck,
  Deploy: CloudUpload,
  Operate: Activity,
  Improve: RotateCcw,
}

const stages = stageContent.map((item) => ({ ...item, icon: stageIcons[item.label] }))

export default function DeliveryStory() {
  const [activeStage, setActiveStage] = useState(0)
  const [autoPlay, setAutoPlay] = useState(false)
  const selected = stages[activeStage]

  useEffect(() => {
    if (!autoPlay) return undefined
    const timer = window.setInterval(() => {
      setActiveStage((current) => (current + 1) % stages.length)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [autoPlay])

  return (
    <section className="delivery-story" id="approach" aria-labelledby="delivery-title">
      <div className="delivery-shell">
        <div className="delivery-heading">
          <div>
            <p className="eyebrow">SECTION 02 / APPROACH</p>
            <h2 id="delivery-title">Software only counts<br /><span>when it lands.</span></h2>
          </div>
          <p>Good platform work meets the people who depend on it. Select a stage to see how I connect engineering decisions to customer outcomes.</p>
        </div>

        <div className="delivery-panel">
          <div className="delivery-readout mac-window" data-title="stage.txt" role="tabpanel" id="delivery-panel" aria-labelledby={`delivery-tab-${activeStage}`}>
            <p className="delivery-index">FIELD DELIVERY / {String(activeStage + 1).padStart(2, '0')} OF 08</p>
            <h3>{selected.title}</h3>
            <p className="delivery-detail">{selected.detail}</p>
            <span className="delivery-context">ENGINEERING + CUSTOMER + OPERATIONS</span>
            <div className="delivery-step-actions">
              <button type="button" className="delivery-step-btn" onClick={() => setActiveStage((current) => (current - 1 + stages.length) % stages.length)}>← Prev</button>
              <button type="button" className="delivery-step-btn" onClick={() => setActiveStage((current) => (current + 1) % stages.length)}>Next →</button>
              <button type="button" className={`delivery-step-btn${autoPlay ? ' is-active' : ''}`} aria-pressed={autoPlay} onClick={() => setAutoPlay((prev) => !prev)}>
                {autoPlay ? '⏸ Pause Loop' : '▶ Auto-cycle'}
              </button>
            </div>
          </div>

          <div className="delivery-art-label">
            <span className="live-mark" aria-hidden="true" /> CONTINUOUS DELIVERY
            <span>PLATFORM / APPLICATION / FIELD</span>
          </div>

          <div className="delivery-tabs" role="tablist" aria-label="DevOps delivery stages">
            {stages.map((stage, index) => {
              const Icon = stage.icon
              return (
                <button
                  type="button"
                  role="tab"
                  id={`delivery-tab-${index}`}
                  aria-selected={activeStage === index}
                  aria-controls="delivery-panel"
                  aria-label={stage.label}
                  className={activeStage === index ? 'delivery-tab is-active' : 'delivery-tab'}
                  key={stage.label}
                  onClick={() => setActiveStage(index)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{stage.label}</span>
                  <small>{String(index + 1).padStart(2, '0')}</small>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}